/**
 * Phase 3 — single-language admin with automatic translation.
 *
 * The admin writes every bilingual text ONCE, in Portuguese or in
 * English (one global "writing language" in the panel, sent with each
 * save). This module completes the save on the server: it diffs the
 * submitted store against the store currently in the database, finds
 * the bilingual pairs whose writing side changed, machine-translates
 * just those strings into the other language, and hands the completed
 * payload to the untouched saveContentStore — so both language sides
 * are always written in the one existing transaction, and the public
 * site (and its language toggle) renders exactly as before.
 *
 * Reliability rules (a save NEVER fails because of translation):
 *  - Translations are cached in translation_cache (SHA-256 of the
 *    source text + language pair); a text seen before is never
 *    re-sent to the provider.
 *  - On provider error / timeout, the source side saves, the other
 *    side keeps its previous stored value (or a copy of the source
 *    when it had none), and the owed text is recorded in
 *    translation_pending — keyed by the source text + direction, so
 *    one row serves every field that owes that same string. Pending
 *    rows retry at the start of the next save and are dropped when a
 *    newer edit supersedes them.
 *  - When NO provider is configured, no pending rows are created at
 *    all: the other side simply keeps its previous value / source
 *    copy, and the skipped strings are only counted in the save
 *    response. A queue that can never drain must not grow.
 *  - If the two tables do not exist yet (migration not run), every
 *    translation step silently skips and saves behave as before.
 *
 * Provider selection is by environment only (raw fetch, no new
 * dependencies): DEEPL_API_KEY → DeepL (PT-BR / EN-US), else
 * GOOGLE_TRANSLATE_API_KEY → Google Cloud Translate v2, else no
 * provider (fallback mode above). The endpoints can be overridden
 * with DEEPL_API_URL / GOOGLE_TRANSLATE_API_URL (used by tests).
 */

import { createHash } from "node:crypto";
import { getDbPool } from "./db";
import type { SiteContent } from "./content";
import {
  deriveServiceSlug,
  type ProcessStep,
  type ServiceItem,
  type ServiceTranslation,
} from "./sections";

export type Lang = "pt" | "en";

const otherLang = (lang: Lang): Lang => (lang === "pt" ? "en" : "pt");

/** Per-save cap on distinct strings sent for translation (protects
 *  the one-time DeepL character budget); overflow goes pending. */
const MAX_TRANSLATE_PER_SAVE = 50;
/** Per-save ceiling on pending rows retried by the drain, and on the
 *  rows scanned while classifying the queue. The drain works in
 *  bounded batches, so a large backlog clears over a few saves
 *  instead of being stranded behind a small read window. */
const DRAIN_MAX_PER_SAVE = 200;
const DRAIN_SCAN_LIMIT = 500;
const PROVIDER_TIMEOUT_MS = 5000;

/* ------------------------------------------------------------------ */
/* Provider                                                            */
/* ------------------------------------------------------------------ */

export interface TranslateProvider {
  name: "deepl" | "google";
  translate(texts: string[], from: Lang, to: Lang): Promise<string[]>;
}

async function fetchJson(
  url: string,
  init: RequestInit,
  timeoutMs = PROVIDER_TIMEOUT_MS
): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    if (!res.ok) {
      throw new Error(`Translation provider HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function unescapeHtml(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function deeplProvider(apiKey: string): TranslateProvider {
  return {
    name: "deepl",
    async translate(texts, from, to) {
      const base =
        process.env.DEEPL_API_URL ||
        (apiKey.endsWith(":fx")
          ? "https://api-free.deepl.com"
          : "https://api.deepl.com");
      const data = await fetchJson(`${base}/v2/translate`, {
        method: "POST",
        headers: {
          Authorization: `DeepL-Auth-Key ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          text: texts,
          source_lang: from.toUpperCase(),
          target_lang: to === "pt" ? "PT-BR" : "EN-US",
        }),
      });
      const out = (data?.translations ?? []).map((t: any) => String(t?.text ?? ""));
      if (out.length !== texts.length) {
        throw new Error("DeepL returned a mismatched result count");
      }
      return out;
    },
  };
}

function googleProvider(apiKey: string): TranslateProvider {
  return {
    name: "google",
    async translate(texts, from, to) {
      const base =
        process.env.GOOGLE_TRANSLATE_API_URL ||
        "https://translation.googleapis.com/language/translate/v2";
      const url = `${base}${base.includes("?") ? "&" : "?"}key=${encodeURIComponent(apiKey)}`;
      const data = await fetchJson(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          q: texts,
          source: from,
          target: to === "pt" ? "pt-BR" : "en",
          format: "text",
        }),
      });
      const out = (data?.data?.translations ?? []).map((t: any) =>
        unescapeHtml(String(t?.translatedText ?? ""))
      );
      if (out.length !== texts.length) {
        throw new Error("Google Translate returned a mismatched result count");
      }
      return out;
    },
  };
}

/** The env-selected provider, or null when no key is configured. */
export function getTranslateProvider(): TranslateProvider | null {
  const deeplKey = process.env.DEEPL_API_KEY?.trim();
  if (deeplKey) return deeplProvider(deeplKey);
  const googleKey = process.env.GOOGLE_TRANSLATE_API_KEY?.trim();
  if (googleKey) return googleProvider(googleKey);
  return null;
}

/* ------------------------------------------------------------------ */
/* Protection: brand terms, *italic* markers, {tokens} and URLs are  */
/* swapped for placeholder tokens before a text is sent out, and      */
/* restored afterwards. A result that lost a token counts as failed.  */
/* ------------------------------------------------------------------ */

const PROTECTED_TERMS = [
  "One Way Nepal",
  "One Way",
  "WhatsApp",
  "Next.js",
  "Chitra",
  "SEO",
  "CMS",
];

interface ProtectedText {
  text: string;
  restore: (translated: string) => string | null;
}

function protectText(source: string): ProtectedText {
  const spans: string[] = [];
  let text = source;
  const swap = (pattern: RegExp) => {
    text = text.replace(pattern, (match) => {
      const idx = spans.length;
      spans.push(match);
      return `__OWP${idx}__`;
    });
  };
  swap(/https?:\/\/[^\s<>"')\]]+/g);
  swap(/\{[^{}\n]+\}/g);
  swap(/\*[^*\n]+\*/g);
  for (const term of PROTECTED_TERMS) {
    swap(new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g"));
  }
  return {
    text,
    restore(translated: string) {
      let out = translated;
      for (let i = 0; i < spans.length; i++) {
        const token = new RegExp(`__OWP${i}__`, "i");
        if (!token.test(out)) return null;
        out = out.replace(token, () => spans[i]);
      }
      return out;
    },
  };
}

/* ------------------------------------------------------------------ */
/* Cache + pending tables. Every helper tolerates the tables (or the  */
/* whole database) being absent: translation then silently skips.     */
/* ------------------------------------------------------------------ */

let tablesMissing = false;

async function tQuery(sql: string, params: unknown[]): Promise<any> {
  if (tablesMissing) throw new Error("translation tables unavailable");
  const pool = getDbPool();
  if (!pool) throw new Error("database not configured");
  try {
    const [rows] = await pool.query(sql, params);
    return rows;
  } catch (error: any) {
    if (error?.code === "ER_NO_SUCH_TABLE") {
      tablesMissing = true;
      console.warn(
        "[translate] translation_cache / translation_pending not found — run autotranslate-migration-2026-12-09.sql; translation is skipped until then."
      );
    }
    throw error;
  }
}

export function hashSourceText(text: string): string {
  return createHash("sha256").update(text.trim(), "utf8").digest("hex");
}

async function cacheGet(
  text: string,
  from: Lang,
  to: Lang
): Promise<string | null> {
  try {
    const rows = await tQuery(
      "SELECT translated FROM translation_cache WHERE source_hash = ? AND source_lang = ? AND target_lang = ? AND source_text = ?",
      [hashSourceText(text), from, to, text.trim()]
    );
    const row = (rows as any[])[0];
    return row ? String(row.translated) : null;
  } catch {
    return null;
  }
}

async function cachePut(
  text: string,
  from: Lang,
  to: Lang,
  translated: string,
  provider: string
): Promise<void> {
  try {
    await tQuery(
      `INSERT INTO translation_cache (source_hash, source_lang, target_lang, source_text, translated, provider)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE translated = VALUES(translated), provider = VALUES(provider)`,
      [hashSourceText(text), from, to, text.trim(), translated, provider]
    );
  } catch {
    // A failed cache write must never fail a save.
  }
}

interface PendingRow {
  pair_id: string;
  source_text: string;
  source_lang: Lang;
  target_lang: Lang;
  attempts: number;
}

async function pendingList(limit = DRAIN_SCAN_LIMIT): Promise<PendingRow[]> {
  const lim = Math.max(1, Math.min(1000, Math.floor(limit) || 100));
  try {
    const rows = await tQuery(
      `SELECT pair_id, source_text, source_lang, target_lang, attempts FROM translation_pending ORDER BY created_at ASC LIMIT ${lim}`,
      []
    );
    return (rows as any[]).map((r) => ({
      pair_id: String(r.pair_id),
      source_text: String(r.source_text),
      source_lang: r.source_lang === "en" ? "en" : "pt",
      target_lang: r.target_lang === "en" ? "en" : "pt",
      attempts: Number(r.attempts) || 0,
    }));
  } catch {
    return [];
  }
}

/** Pending rows are keyed by the owed TEXT + direction, not by the
 *  field that owes it: the same string needed by many fields is one
 *  row, one provider translation, applied to every waiting field.
 *  The pair_id primary key (migration) makes the upsert itself the
 *  dedupe — no schema change is needed. Legacy rows written before
 *  this change carry a registry pair_id instead and are still
 *  honoured by the drain. */
function textPendingId(sourceText: string, from: Lang, to: Lang): string {
  return `text:${hashSourceText(sourceText)}:${from}>${to}`;
}

async function pendingUpsertText(
  sourceText: string,
  from: Lang,
  to: Lang,
  error: string
): Promise<void> {
  try {
    await tQuery(
      `INSERT INTO translation_pending (pair_id, source_text, source_lang, target_lang, attempts, last_error)
       VALUES (?, ?, ?, ?, 1, ?)
       ON DUPLICATE KEY UPDATE source_text = VALUES(source_text),
         attempts = attempts + 1, last_error = VALUES(last_error)`,
      [textPendingId(sourceText, from, to), sourceText.trim(), from, to, error.slice(0, 300)]
    );
  } catch {
    // Missing tables: the pending record is simply not kept.
  }
}

async function pendingDelete(pairId: string): Promise<void> {
  try {
    await tQuery("DELETE FROM translation_pending WHERE pair_id = ?", [pairId]);
  } catch {
    // ignore
  }
}

async function pendingBump(pairId: string, error: string): Promise<void> {
  try {
    await tQuery(
      "UPDATE translation_pending SET attempts = attempts + 1, last_error = ? WHERE pair_id = ?",
      [error.slice(0, 300), pairId]
    );
  } catch {
    // ignore
  }
}

/* The migration may not have run yet on a fresh deploy: while the
 * tables are missing, translation is skipped entirely and saves work
 * exactly as they did before this feature existed. Probed per save
 * (admin saves are rare) with a short memo, so running the migration
 * takes effect without auditing every helper call. */
let tablesProbe: { ok: boolean; at: number } | null = null;

async function translationTablesAvailable(): Promise<boolean> {
  if (tablesProbe && Date.now() - tablesProbe.at < 30_000) {
    return tablesProbe.ok;
  }
  let ok = true;
  try {
    const pool = await getDbPool();
    await pool.query("SELECT 1 FROM translation_cache LIMIT 1");
    await pool.query("SELECT 1 FROM translation_pending LIMIT 1");
  } catch {
    ok = false;
  }
  tablesProbe = { ok, at: Date.now() };
  return ok;
}

/** How many DISTINCT strings are still owed (source hash +
 *  direction) — the honest count the admin pill shows. Rows written
 *  by older code may repeat a string across several field pairs;
 *  those count once. Never throws. */
export async function countTranslationPending(): Promise<number> {
  try {
    const rows = await tQuery(
      "SELECT source_text, source_lang, target_lang FROM translation_pending LIMIT 5000",
      []
    );
    const seen = new Set<string>();
    for (const r of rows as any[]) {
      const from = r.source_lang === "en" ? "en" : "pt";
      const to = r.target_lang === "en" ? "en" : "pt";
      seen.add(`${hashSourceText(String(r.source_text ?? ""))}|${from}|${to}`);
    }
    return seen.size;
  } catch {
    return 0;
  }
}

/* ------------------------------------------------------------------ */
/* Batch translation: cache-first, one provider call per direction.   */
/* Returns one entry per input text; null = could not be translated.  */
/* Duplicate texts (same trimmed string + direction) are translated   */
/* ONCE and the result fanned out to every occurrence — a string      */
/* owed by many fields must never be paid for many times.             */
/* ------------------------------------------------------------------ */

async function translateBatch(
  items: { text: string; from: Lang; to: Lang }[]
): Promise<(string | null)[]> {
  if (items.length === 0) return [];
  const uniqIndex = new Map<string, number>();
  const uniq: { text: string; from: Lang; to: Lang }[] = [];
  const itemUniq = new Array<number>(items.length);
  items.forEach((item, i) => {
    const key = `${hashSourceText(item.text)}|${item.from}|${item.to}`;
    let u = uniqIndex.get(key);
    if (u === undefined) {
      u = uniq.length;
      uniqIndex.set(key, u);
      uniq.push(item);
    }
    itemUniq[i] = u;
  });
  if (uniq.length === items.length) return translateUnique(items);
  const uniqResults = await translateUnique(uniq);
  return items.map((_, i) => uniqResults[itemUniq[i]]);
}

async function translateUnique(
  items: { text: string; from: Lang; to: Lang }[]
): Promise<(string | null)[]> {
  const results: (string | null)[] = new Array(items.length).fill(null);
  if (items.length === 0) return results;

  // Cache first.
  const misses: number[] = [];
  for (let i = 0; i < items.length; i++) {
    const hit = await cacheGet(items[i].text, items[i].from, items[i].to);
    if (hit !== null) results[i] = hit;
    else misses.push(i);
  }
  if (misses.length === 0) return results;

  const provider = getTranslateProvider();
  if (!provider) return results;

  // One batched call per direction.
  const groups = new Map<string, number[]>();
  for (const i of misses) {
    const key = `${items[i].from}>${items[i].to}`;
    const list = groups.get(key) ?? [];
    list.push(i);
    groups.set(key, list);
  }
  for (const idxs of groups.values()) {
    const { from, to } = items[idxs[0]];
    try {
      const protectedTexts = idxs.map((i) => protectText(items[i].text));
      const raw = await provider.translate(
        protectedTexts.map((p) => p.text),
        from,
        to
      );
      for (let k = 0; k < idxs.length; k++) {
        const restored = protectedTexts[k].restore(raw[k] ?? "");
        if (restored !== null) {
          results[idxs[k]] = restored;
          await cachePut(items[idxs[k]].text, from, to, restored, provider.name);
        }
      }
    } catch (error) {
      console.error(
        `[translate] provider call failed (${from}→${to}):`,
        error instanceof Error ? error.message : error
      );
    }
  }
  return results;
}

/* ------------------------------------------------------------------ */
/* Pair registry + diff engine                                        */
/*                                                                    */
/* Every bilingual pair is diffed between the previously stored       */
/* store and the submitted payload. In the single-field admin the     */
/* payload's non-writing side is only an echo of what was loaded, so  */
/* the other side is server-owned: when the writing side did not      */
/* change, the stored other side is restored verbatim; when it did    */
/* change, the other side is filled from the translation (or, on      */
/* failure, from the previous value / a copy of the source).          */
/* ------------------------------------------------------------------ */

const hasLetters = (text: string) => /\p{L}/u.test(text);

/** Comparison-only normalization: line endings unified, edges
 *  trimmed. A difference that vanishes under this normalization is
 *  not a content change and must never queue a translation. The
 *  stored text itself is NEVER rewritten — this only decides
 *  whether the pair counts as changed. */
const normalizeForCompare = (text: string): string =>
  text.replace(/\r\n?/g, "\n").trim();

/** Builds a reindex-shield map for a positional family: normalized
 *  source text → the other-language value that same text already
 *  has somewhere in the previously stored family. A string that
 *  merely moved index adopts its existing translation instead of
 *  queueing a new one. */
function familyAdoptionMap(
  entries: Iterable<{ source: string; other: string }>
): Map<string, string> {
  const map = new Map<string, string>();
  for (const entry of entries) {
    const other = entry.other ?? "";
    if (!other) continue;
    const key = normalizeForCompare(entry.source ?? "");
    if (key && !map.has(key)) map.set(key, other);
  }
  return map;
}

interface PairAccess {
  /** The pair's current source text for `lang` in `store` (null when
   *  the pair no longer exists there). */
  sourceIn(store: SiteContent, lang: Lang): string | null;
  /** Write a translation INTO `lang` on `store`. */
  writeTarget(store: SiteContent, lang: Lang, value: string): void;
}

interface Candidate {
  pairId: string;
  sourceText: string;
  from: Lang;
  to: Lang;
  apply: (translated: string) => void;
  applyFallback: () => void;
}

interface Ctx {
  writingLang: Lang;
  candidates: Candidate[];
  index: Map<string, PairAccess>;
}

interface ScalarPair {
  id: string;
  baseLang: Lang;
  getBase(s: SiteContent): string;
  setBase(s: SiteContent, v: string): void;
  getOther(s: SiteContent): string;
  setOther(s: SiteContent, v: string): void;
  /** Restore the stored other side when the writing side is
   *  unchanged (default true; off for whole-record sides). */
  restoreOther?: boolean;
  /** Fixed source language for pairs whose editor only ever edits
   *  one side (PT-only SEO rows, the blob families): that side is
   *  always the source and is translated to the other language,
   *  regardless of the panel's global writing language. Without
   *  this, an edit to the non-writing side looks like a stale echo
   *  and the server-owned-other-side rule silently discards it. */
  sourceLang?: Lang;
  /** Reindex shield for positional pairs: given the previously
   *  stored store and the new source text, return an existing
   *  other-side value for that same text elsewhere in the family,
   *  or null. A hit is applied instead of queueing a translation. */
  adoptFromPrev?: (prev: SiteContent, newText: string) => string | null;
}

function registerScalar(ctx: Ctx, pair: ScalarPair): void {
  ctx.index.set(pair.id, {
    sourceIn: (s, lang) =>
      lang === pair.baseLang ? pair.getBase(s) : pair.getOther(s),
    writeTarget: (s, lang, v) => {
      if (lang === pair.baseLang) pair.setBase(s, v);
      else pair.setOther(s, v);
    },
  });
}

function processScalarPair(
  ctx: Ctx,
  prev: SiteContent,
  payload: SiteContent,
  pair: ScalarPair
): void {
  registerScalar(ctx, pair);
  const writingLang = pair.sourceLang ?? ctx.writingLang;
  const wIsBase = writingLang === pair.baseLang;
  const getW = wIsBase ? pair.getBase : pair.getOther;
  const setW = wIsBase ? pair.setBase : pair.setOther;
  const getO = wIsBase ? pair.getOther : pair.getBase;
  const setO = wIsBase ? pair.setOther : pair.setBase;
  const prevW = getW(prev) ?? "";
  const newW = getW(payload) ?? "";
  const prevO = getO(prev) ?? "";

  if (
    newW === prevW ||
    normalizeForCompare(newW) === normalizeForCompare(prevW)
  ) {
    // Writing side untouched: the other side is server-owned, so a
    // stale echo in the payload must not overwrite a newer stored
    // value (e.g. a translation written by the previous save).
    if (pair.restoreOther !== false) {
      const payloadO = getO(payload) ?? "";
      if (payloadO !== prevO && (prevO !== "" || payloadO !== "")) {
        setO(payload, prevO);
      }
    }
    return;
  }
  if (newW.trim() === "") {
    // Cleared field: both sides go.
    setW(payload, "");
    setO(payload, "");
    return;
  }
  if (
    newW === prevO ||
    (prevO !== "" &&
      normalizeForCompare(newW) === normalizeForCompare(prevO))
  ) {
    // The "new" text is a verbatim copy of the other side (e.g. a
    // record materialised from the base copy): nothing to translate.
    return;
  }
  if (!hasLetters(newW)) {
    // Numbers, prices, stats: language-neutral, mirror the text.
    setO(payload, newW);
    return;
  }
  if (pair.adoptFromPrev) {
    const adopted = pair.adoptFromPrev(prev, newW);
    if (adopted !== null && adopted !== "") {
      setO(payload, adopted);
      return;
    }
  }
  ctx.candidates.push({
    pairId: pair.id,
    sourceText: newW,
    from: writingLang,
    to: otherLang(writingLang),
    apply: (v) => setO(payload, v),
    applyFallback: () => setO(payload, prevO !== "" ? prevO : newW),
  });
}

interface ListPair {
  id: string;
  baseLang: Lang;
  getBase(s: SiteContent): string[];
  setBase(s: SiteContent, v: string[]): void;
  getOther(s: SiteContent): string[];
  setOther(s: SiteContent, v: string[]): void;
}

function processListPair(
  ctx: Ctx,
  prev: SiteContent,
  payload: SiteContent,
  pair: ListPair
): void {
  const wIsBase = ctx.writingLang === pair.baseLang;
  const getW = wIsBase ? pair.getBase : pair.getOther;
  const setO = wIsBase ? pair.setOther : pair.setBase;
  const getO = wIsBase ? pair.getOther : pair.getBase;
  const prevW = getW(prev) ?? [];
  const newW = getW(payload) ?? [];
  const prevO = getO(prev) ?? [];
  const result: string[] = new Array(newW.length).fill("");
  const commit = () => setO(payload, [...result]);

  for (let i = 0; i < newW.length; i++) {
    const id = `${pair.id}.${i}`;
    ctx.index.set(id, {
      sourceIn: (s, lang) => {
        const list = lang === pair.baseLang ? pair.getBase(s) : pair.getOther(s);
        return i < list.length ? list[i] : null;
      },
      writeTarget: (s, lang, v) => {
        const set = lang === pair.baseLang ? pair.setBase : pair.setOther;
        const get = lang === pair.baseLang ? pair.getBase : pair.getOther;
        const list = [...get(s)];
        while (list.length <= i) list.push("");
        list[i] = v;
        set(s, list);
      },
    });

    const w = newW[i];
    const pw = prevW[i];
    const po = prevO[i];
    if (
      pw !== undefined &&
      (w === pw || normalizeForCompare(w) === normalizeForCompare(pw))
    ) {
      result[i] = po ?? w;
      continue;
    }
    if (w.trim() === "") {
      result[i] = "";
      continue;
    }
    if (
      po !== undefined &&
      (w === po || normalizeForCompare(w) === normalizeForCompare(po))
    ) {
      result[i] = po;
      continue;
    }
    if (!hasLetters(w)) {
      result[i] = w;
      continue;
    }
    // Reindex shield: the same source text exists elsewhere in the
    // previously stored list with a translation — adopt it instead
    // of queueing (covers reorders and insert/delete shifts).
    const wNorm = normalizeForCompare(w);
    let adopted: string | null = null;
    for (let j = 0; j < prevW.length; j++) {
      if (prevO[j] && normalizeForCompare(prevW[j] ?? "") === wNorm) {
        adopted = prevO[j];
        break;
      }
    }
    if (adopted !== null) {
      result[i] = adopted;
      continue;
    }
    result[i] = po !== undefined && po !== "" ? po : w;
    ctx.candidates.push({
      pairId: id,
      sourceText: w,
      from: ctx.writingLang,
      to: otherLang(ctx.writingLang),
      apply: (v) => {
        result[i] = v;
        commit();
      },
      applyFallback: () => commit(),
    });
  }
  commit();
}

/* ------------------------- B1: hero trio ------------------------- */

function processHero(ctx: Ctx, prev: SiteContent, payload: SiteContent): void {
  for (const field of ["heroKicker", "heroHeading", "heroOutcome"] as const) {
    processScalarPair(ctx, prev, payload, {
      id: `hero:${field}`,
      baseLang: "pt",
      getBase: (s) => s[field] ?? "",
      setBase: (s, v) => {
        s[field] = v;
      },
      getOther: (s) => s.translations?.en?.[field] ?? "",
      setOther: (s, v) => {
        const en = { ...(s.translations?.en ?? {}) };
        if (v === "") delete en[field];
        else en[field] = v;
        s.translations = Object.keys(en).length > 0 ? { en } : {};
      },
    });
  }
}

/* ------------------------- B6: UI strings ------------------------ */

const ABOUT_VALUE_KEY = /^about\.value\.\d+\.(title|text)$/;

function uiPair(key: string): ScalarPair {
  return {
    id: `ui:${key}`,
    baseLang: "pt",
    getBase: (s) => s.ui?.pt?.[key] ?? "",
    setBase: (s, v) => {
      s.ui = s.ui ?? {};
      s.ui.pt = s.ui.pt ?? {};
      if (v === "") delete s.ui.pt[key];
      else s.ui.pt[key] = v;
    },
    getOther: (s) => s.ui?.en?.[key] ?? "",
    setOther: (s, v) => {
      s.ui = s.ui ?? {};
      s.ui.en = s.ui.en ?? {};
      if (v === "") delete s.ui.en[key];
      else s.ui.en[key] = v;
    },
  };
}

function processUi(ctx: Ctx, prev: SiteContent, payload: SiteContent): void {
  const keys = new Set<string>();
  for (const store of [prev, payload]) {
    for (const locale of ["pt", "en"]) {
      for (const key of Object.keys(store.ui?.[locale] ?? {})) {
        if (!ABOUT_VALUE_KEY.test(key)) keys.add(key);
      }
    }
  }
  for (const key of keys) processScalarPair(ctx, prev, payload, uiPair(key));
}

/* ------------------------- B7: page SEO -------------------------- */

const SEO_NO_DESCRIPTION = new Set(["blogPost", "privacy", "terms"]);

/** SEO rows whose editor only ever edits the Portuguese side (no EN
 *  block in the panel — must match seoFields in AdminPanel): PT is
 *  always the source, EN is auto-filled on save. The default row's
 *  EN description feeds llms.txt and the EN meta fallback, so it
 *  must track PT edits even when the writing language is English. */
const SEO_PT_SOURCE = new Set(["default", "blogPost", "privacy", "terms"]);

function processSeo(ctx: Ctx, prev: SiteContent, payload: SiteContent): void {
  const routes = new Set([
    ...Object.keys(prev.pageSeo ?? {}),
    ...Object.keys(payload.pageSeo ?? {}),
  ]);
  for (const route of routes) {
    const fields: ("title" | "description")[] = SEO_NO_DESCRIPTION.has(route)
      ? ["title"]
      : ["title", "description"];
    for (const field of fields) {
      processScalarPair(ctx, prev, payload, {
        id: `seo:${route}:${field}`,
        baseLang: "pt",
        sourceLang: SEO_PT_SOURCE.has(route) ? "pt" : undefined,
        getBase: (s) => s.pageSeo?.[route]?.pt?.[field] ?? "",
        setBase: (s, v) => setSeoField(s, route, "pt", field, v),
        getOther: (s) => s.pageSeo?.[route]?.en?.[field] ?? "",
        setOther: (s, v) => setSeoField(s, route, "en", field, v),
      });
    }
  }
}

function setSeoField(
  s: SiteContent,
  route: string,
  locale: Lang,
  field: "title" | "description",
  v: string
): void {
  s.pageSeo = s.pageSeo ?? {};
  const entry = (s.pageSeo[route] = s.pageSeo[route] ?? {});
  const side = (entry[locale] = entry[locale] ?? {
    title: "",
    description: "",
    ogImage: "",
  });
  side[field] = v;
}

/* ------------------- B3/B4: pricing names ------------------------ */

function processPricingNames(
  ctx: Ctx,
  prev: SiteContent,
  payload: SiteContent
): void {
  payload.pricingPackages.forEach((pkg, i) => {
    const findPkg = (s: SiteContent) =>
      s.pricingPackages.find((p) => p.id === pkg.id) ?? s.pricingPackages[i];
    processScalarPair(ctx, prev, payload, {
      id: `pkgname:${pkg.id}`,
      baseLang: "en",
      getBase: (s) => findPkg(s)?.name ?? "",
      setBase: (s, v) => {
        const p = findPkg(s);
        if (p) p.name = v;
      },
      getOther: (s) => findPkg(s)?.translations?.pt?.name ?? "",
      setOther: (s, v) => setPtPackageField(findPkg(s), "name", v),
    });
    // Card description + included items (one per line) pair the same
    // way: English base row, Portuguese translation row.
    for (const field of ["description", "items"] as const) {
      processScalarPair(ctx, prev, payload, {
        id: `pkg${field}:${pkg.id}`,
        baseLang: "en",
        getBase: (s) => findPkg(s)?.[field] ?? "",
        setBase: (s, v) => {
          const p = findPkg(s);
          if (p) p[field] = v;
        },
        getOther: (s) => findPkg(s)?.translations?.pt?.[field] ?? "",
        setOther: (s, v) => setPtPackageField(findPkg(s), field, v),
      });
    }
    // Reindex shield for the package's plans: names are matched
    // positionally, so a plan that moved index adopts the PT name
    // its EN name already had on a sibling plan.
    const prevPkg = findPkg(prev);
    const planAdoption = familyAdoptionMap(
      (prevPkg?.plans ?? []).map((plan) => ({
        source: plan?.name ?? "",
        other: plan?.translations?.pt?.name ?? "",
      }))
    );
    pkg.plans.forEach((_, j) => {
      const findPlan = (s: SiteContent) => findPkg(s)?.plans[j];
      processScalarPair(ctx, prev, payload, {
        id: `planname:${pkg.id}:${j}`,
        baseLang: "en",
        getBase: (s) => findPlan(s)?.name ?? "",
        setBase: (s, v) => {
          const p = findPlan(s);
          if (p) p.name = v;
        },
        getOther: (s) => findPlan(s)?.translations?.pt?.name ?? "",
        setOther: (s, v) => setPtName(findPlan(s), v),
        adoptFromPrev: (_prevStore, newText) =>
          planAdoption.get(normalizeForCompare(newText)) ?? null,
      });
    });
  });
}

function setPtName(
  row: { translations?: Record<string, { name: string }> } | undefined,
  v: string
): void {
  if (!row) return;
  const translations = { ...(row.translations ?? {}) };
  if (v === "") delete translations.pt;
  else translations.pt = { name: v };
  row.translations =
    Object.keys(translations).length > 0 ? translations : undefined;
}

/* Package PT text has three fields (title, description, items) in one
 * translation row, so setting one must preserve the others; the row
 * is dropped only when all three are empty. */
function setPtPackageField(
  pkg:
    | {
        translations?: Record<
          string,
          { name: string; description?: string; items?: string }
        >;
      }
    | undefined,
  field: "name" | "description" | "items",
  v: string
): void {
  if (!pkg) return;
  const translations = { ...(pkg.translations ?? {}) };
  const pt: { name: string; description?: string; items?: string } = {
    ...(translations.pt ?? { name: "" }),
  };
  pt[field] = v;
  if (!pt.name && !pt.description && !pt.items) delete translations.pt;
  else translations.pt = pt;
  pkg.translations =
    Object.keys(translations).length > 0 ? translations : undefined;
}

/* ------------------- B5: pricing feature texts ------------------- */

type FeatureKind = "label" | "value";

function featureSources(
  store: SiteContent,
  kind: FeatureKind
): Map<string, string> {
  const out = new Map<string, string>();
  for (const pkg of store.pricingPackages ?? []) {
    for (const plan of pkg.plans ?? []) {
      for (const feature of plan.features ?? []) {
        const text = (kind === "label" ? feature.label : feature.value) ?? "";
        const key = text.trim().toLowerCase();
        if (key && !out.has(key)) out.set(key, text);
      }
    }
  }
  return out;
}

function getPtFeatureText(
  s: SiteContent,
  kind: FeatureKind,
  key: string
): string {
  return s.pricingFeatureTexts?.pt?.[kind]?.[key] ?? "";
}

function setPtFeatureText(
  s: SiteContent,
  kind: FeatureKind,
  key: string,
  v: string
): void {
  s.pricingFeatureTexts = s.pricingFeatureTexts ?? {};
  const pt = (s.pricingFeatureTexts.pt = s.pricingFeatureTexts.pt ?? {
    label: {},
    value: {},
  });
  pt[kind] = pt[kind] ?? {};
  if (v === "") delete pt[kind][key];
  else pt[kind][key] = v;
}

/** Replaces a plan feature source text (matched by its lower-cased
 *  key) throughout the store — the B5 "source written in Portuguese"
 *  swap: the source becomes the English translation and the admin's
 *  Portuguese text is kept as that source's PT translation. */
function replaceFeatureSource(
  s: SiteContent,
  kind: FeatureKind,
  oldKey: string,
  newText: string,
  ptText: string
): void {
  for (const pkg of s.pricingPackages ?? []) {
    for (const plan of pkg.plans ?? []) {
      for (const feature of plan.features ?? []) {
        const current = kind === "label" ? feature.label : feature.value;
        if ((current ?? "").trim().toLowerCase() === oldKey) {
          if (kind === "label") feature.label = newText;
          else feature.value = newText;
        }
      }
    }
  }
  const newKey = newText.trim().toLowerCase();
  if (newKey && newKey !== oldKey) setPtFeatureText(s, kind, oldKey, "");
  if (newKey) setPtFeatureText(s, kind, newKey, ptText);
}

function processFeatureTexts(
  ctx: Ctx,
  prev: SiteContent,
  payload: SiteContent
): void {
  for (const kind of ["label", "value"] as FeatureKind[]) {
    const srcPay = featureSources(payload, kind);
    const srcPrev = featureSources(prev, kind);
    const keys = new Set<string>([
      ...srcPay.keys(),
      ...srcPrev.keys(),
      ...Object.keys(payload.pricingFeatureTexts?.pt?.[kind] ?? {}),
      ...Object.keys(prev.pricingFeatureTexts?.pt?.[kind] ?? {}),
    ]);
    for (const key of keys) {
      const pairId = `feature:${kind}:${key}`;
      ctx.index.set(pairId, {
        sourceIn: (s, lang) => {
          if (lang === "en") return featureSources(s, kind).get(key) ?? null;
          // A PT source text lives in the plans as a feature text whose
          // lower-cased form is the key.
          return featureSources(s, kind).get(key) ?? null;
        },
        writeTarget: (s, lang, v) => {
          if (lang === "pt") {
            setPtFeatureText(s, kind, key, v);
          } else {
            const old = featureSources(s, kind).get(key) ?? "";
            if (old) replaceFeatureSource(s, kind, key, v, old);
          }
        },
      });

      const srcPayText = srcPay.get(key) ?? null;
      const srcPrevText = srcPrev.get(key) ?? null;
      if (srcPayText === null) continue; // source gone — orphan entry stays
      if (
        srcPayText === srcPrevText ||
        (srcPrevText !== null &&
          normalizeForCompare(srcPayText) === normalizeForCompare(srcPrevText))
      ) {
        continue; // source unchanged — authored PT stands
      }
      const ptPay = getPtFeatureText(payload, kind, key);
      if (ptPay !== "") continue; // PT already authored for this source
      if (!hasLetters(srcPayText)) {
        if (ctx.writingLang === "en") setPtFeatureText(payload, kind, key, srcPayText);
        continue;
      }
      if (ctx.writingLang === "en") {
        const ptPrev = getPtFeatureText(prev, kind, key);
        ctx.candidates.push({
          pairId,
          sourceText: srcPayText,
          from: "en",
          to: "pt",
          apply: (v) => setPtFeatureText(payload, kind, key, v),
          applyFallback: () =>
            setPtFeatureText(payload, kind, key, ptPrev !== "" ? ptPrev : srcPayText),
        });
      } else {
        ctx.candidates.push({
          pairId,
          sourceText: srcPayText,
          from: "pt",
          to: "en",
          apply: (v) => replaceFeatureSource(payload, kind, key, v, srcPayText),
          applyFallback: () => {},
        });
      }
    }
  }
}

/* ------------------------- B2: services -------------------------- */

const SERVICE_SCALAR_FIELDS = [
  "label",
  "pageTitle",
  "summary",
  "includesTitle",
  "audienceTitle",
  "audienceNote",
  "fitLine",
] as const;

type ServiceScalarField = (typeof SERVICE_SCALAR_FIELDS)[number];

/** A translation-shaped copy of a service's base fields (the same
 *  materialisation the panel performs): image paths and step
 *  structure ride along so a created EN record renders completely. */
function baseServiceTranslation(svc: ServiceItem): ServiceTranslation {
  return {
    slug: "",
    label: svc.label ?? "",
    pageTitle: svc.pageTitle ?? "",
    summary: svc.summary ?? "",
    includesTitle: svc.includesTitle ?? "",
    includes: [...(svc.includes ?? [])],
    processSteps: (svc.processSteps ?? []).map((st) => ({ ...st })),
    audienceTitle: svc.audienceTitle ?? "",
    audience: [...(svc.audience ?? [])],
    audienceNote: svc.audienceNote ?? "",
    audienceImage: svc.audienceImage ?? "",
    extras: (svc.extras ?? []).map((x) => ({
      ...x,
      items: x.items.map((it) => ({ ...it })),
    })),
    workStyle: (svc.workStyle ?? []).map((st) => ({ ...st })),
    workImage: svc.workImage ?? "",
    fitLine: svc.fitLine ?? "",
  };
}

function ensureEn(svc: ServiceItem): ServiceTranslation {
  if (!svc.translations?.en) {
    svc.translations = {
      ...(svc.translations ?? {}),
      en: baseServiceTranslation(svc),
    };
  }
  return svc.translations.en;
}

function processService(
  ctx: Ctx,
  prev: SiteContent,
  payload: SiteContent,
  paySvc: ServiceItem
): void {
  const findSvc = (s: SiteContent) => s.services.find((x) => x.id === paySvc.id);
  const prevSvc = prev.services.find((x) => x.id === paySvc.id);
  const slugKey = (paySvc.slug || prevSvc?.slug || paySvc.id).trim();

  // Record-level echo restore: the panel always carries the stored EN
  // record; if it is somehow absent from the payload, put it back so
  // per-field diffs below read the right counterpart values.
  if (!paySvc.translations?.en && prevSvc?.translations?.en) {
    paySvc.translations = {
      ...(paySvc.translations ?? {}),
      en: JSON.parse(JSON.stringify(prevSvc.translations.en)) as ServiceTranslation,
    };
  }

  for (const field of SERVICE_SCALAR_FIELDS) {
    processScalarPair(ctx, prev, payload, {
      id: `service:${slugKey}:${field}`,
      baseLang: "pt",
      getBase: (s) => findSvc(s)?.[field] ?? "",
      setBase: (s, v) => {
        const t = findSvc(s);
        if (t) t[field] = v;
      },
      getOther: (s) => findSvc(s)?.translations?.en?.[field] ?? "",
      setOther: (s, v) => {
        const t = findSvc(s);
        if (t) ensureEn(t)[field] = v;
      },
    });
  }

  for (const field of ["includes", "audience"] as const) {
    processListPair(ctx, prev, payload, {
      id: `service:${slugKey}:${field}`,
      baseLang: "pt",
      getBase: (s) => [...(findSvc(s)?.[field] ?? [])],
      setBase: (s, v) => {
        const t = findSvc(s);
        if (t) t[field] = v;
      },
      getOther: (s) => [...(findSvc(s)?.translations?.en?.[field] ?? [])],
      setOther: (s, v) => {
        const t = findSvc(s);
        if (t) ensureEn(t)[field] = v;
      },
    });
  }

  for (const field of ["processSteps", "workStyle"] as const) {
    for (const part of ["title", "text"] as const) {
      processListPair(ctx, prev, payload, {
        id: `service:${slugKey}:${field}.${part}`,
        baseLang: "pt",
        getBase: (s) => (findSvc(s)?.[field] ?? []).map((st) => st[part] ?? ""),
        setBase: (s, v) => {
          const t = findSvc(s);
          if (t) {
            const current = t[field] ?? [];
            t[field] = v.map((val, i) => ({
              ...(current[i] ?? { title: "", text: "" }),
              [part]: val,
            }));
          }
        },
        getOther: (s) =>
          (findSvc(s)?.translations?.en?.[field] ?? []).map((st) => st[part] ?? ""),
        setOther: (s, v) => {
          const t = findSvc(s);
          if (t) {
            const en = ensureEn(t);
            en[field] = v.map((val, i) => ({
              ...(en[field][i] ?? { title: "", text: "" }),
              [part]: val,
            }));
          }
        },
      });
    }
  }

  // Extras: positional per extra, per item. Reindex shields: the
  // same source text anywhere in the service's previously stored
  // extras (same field / same item part) adopts its translation.
  const prevEnExtras = prevSvc?.translations?.en?.extras ?? [];
  const extrasScalarMaps = {
    heading: familyAdoptionMap(
      (prevSvc?.extras ?? []).map((ex, x) => ({
        source: ex?.heading ?? "",
        other: prevEnExtras[x]?.heading ?? "",
      }))
    ),
    intro: familyAdoptionMap(
      (prevSvc?.extras ?? []).map((ex, x) => ({
        source: ex?.intro ?? "",
        other: prevEnExtras[x]?.intro ?? "",
      }))
    ),
    note: familyAdoptionMap(
      (prevSvc?.extras ?? []).map((ex, x) => ({
        source: ex?.note ?? "",
        other: prevEnExtras[x]?.note ?? "",
      }))
    ),
  };
  const extrasItemMaps = {
    title: familyAdoptionMap(
      (prevSvc?.extras ?? []).flatMap((ex, x) =>
        (ex?.items ?? []).map((item, j) => ({
          source: item?.title ?? "",
          other: prevEnExtras[x]?.items?.[j]?.title ?? "",
        }))
      )
    ),
    text: familyAdoptionMap(
      (prevSvc?.extras ?? []).flatMap((ex, x) =>
        (ex?.items ?? []).map((item, j) => ({
          source: item?.text ?? "",
          other: prevEnExtras[x]?.items?.[j]?.text ?? "",
        }))
      )
    ),
  };
  const payExtras = paySvc.extras ?? [];
  const prevExtrasCount = Math.max(
    prevSvc?.extras?.length ?? 0,
    prevSvc?.translations?.en?.extras?.length ?? 0
  );
  for (let x = 0; x < Math.max(payExtras.length, prevExtrasCount); x++) {
    for (const field of ["heading", "intro", "note"] as const) {
      const pair: ScalarPair = {
        id: `service:${slugKey}:extras.${x}.${field}`,
        baseLang: "pt",
        getBase: (s) => findSvc(s)?.extras?.[x]?.[field] ?? "",
        setBase: (s, v) => {
          const ex = findSvc(s)?.extras?.[x];
          if (ex) ex[field] = v;
        },
        getOther: (s) => findSvc(s)?.translations?.en?.extras?.[x]?.[field] ?? "",
        setOther: (s, v) => {
          const t = findSvc(s);
          if (t) {
            const en = ensureEn(t);
            if (en.extras[x]) en.extras[x][field] = v;
          }
        },
        adoptFromPrev: (_prevStore, newText) =>
          extrasScalarMaps[field].get(normalizeForCompare(newText)) ?? null,
        };
      if (x < payExtras.length) processScalarPair(ctx, prev, payload, pair);
      else registerScalar(ctx, pair);
    }
    const itemCount = Math.max(
      payExtras[x]?.items?.length ?? 0,
      prevSvc?.extras?.[x]?.items?.length ?? 0,
      prevSvc?.translations?.en?.extras?.[x]?.items?.length ?? 0
    );
    for (let j = 0; j < itemCount; j++) {
      for (const part of ["title", "text"] as const) {
        const pair: ScalarPair = {
          id: `service:${slugKey}:extras.${x}.items.${j}.${part}`,
          baseLang: "pt",
          getBase: (s) => findSvc(s)?.extras?.[x]?.items?.[j]?.[part] ?? "",
          setBase: (s, v) => {
            const it = findSvc(s)?.extras?.[x]?.items?.[j];
            if (it) it[part] = v;
          },
          getOther: (s) =>
            findSvc(s)?.translations?.en?.extras?.[x]?.items?.[j]?.[part] ?? "",
          setOther: (s, v) => {
            const t = findSvc(s);
            if (t) {
              const item = ensureEn(t).extras[x]?.items?.[j];
              if (item) item[part] = v;
            }
          },
          adoptFromPrev: (_prevStore, newText) =>
            extrasItemMaps[part].get(normalizeForCompare(newText)) ?? null,
            };
        if (x < payExtras.length && j < (payExtras[x]?.items?.length ?? 0)) {
          processScalarPair(ctx, prev, payload, pair);
        } else {
          registerScalar(ctx, pair);
        }
      }
    }
  }

  // EN slug: derived from the final EN label when the record is new
  // or the label changed in this save — never overwritten once set.
  const payEn = paySvc.translations?.en;
  const prevEn = prevSvc?.translations?.en;
  if (
    payEn &&
    !(payEn.slug ?? "").trim() &&
    (payEn.label ?? "").trim() &&
    (!prevEn || prevEn.label !== payEn.label)
  ) {
    payEn.slug = deriveServiceSlug({ label: payEn.label });
  }
}

function processServices(
  ctx: Ctx,
  prev: SiteContent,
  payload: SiteContent
): void {
  for (const paySvc of payload.services ?? []) {
    processService(ctx, prev, payload, paySvc);
  }
}

/* --------------- V: the translations.en blob families ----------- */

function getBlob(s: SiteContent, key: string): string {
  return s.translations?.en?.[key] ?? "";
}

function setBlob(s: SiteContent, key: string, v: string): void {
  const en = { ...(s.translations?.en ?? {}) };
  if (v === "") delete en[key];
  else en[key] = v;
  s.translations = Object.keys(en).length > 0 ? { en } : {};
}

function dropBlobFamily(s: SiteContent, pattern: RegExp): void {
  const en = { ...(s.translations?.en ?? {}) };
  for (const key of Object.keys(en)) {
    if (pattern.test(key)) delete en[key];
  }
  s.translations = Object.keys(en).length > 0 ? { en } : {};
}

/** One blob pair: PT base read through `getBase`, EN in the blob.
 *  The blob editors (About, works, FAQs, home process) always edit
 *  the PT base, so these pairs are processed with PT as the writing
 *  side regardless of the panel's global writing language. */
function processBlobPair(
  ctx: Ctx,
  prev: SiteContent,
  payload: SiteContent,
  pairId: string,
  blobKey: string,
  getBase: (s: SiteContent) => string,
  familyMap?: Map<string, string>
): void {
  processScalarPair(ctx, prev, payload, {
    id: pairId,
    baseLang: "pt",
    sourceLang: "pt",
    getBase,
    setBase: () => {},
    getOther: (s) => getBlob(s, blobKey),
    setOther: (s, v) => setBlob(s, blobKey, v),
    adoptFromPrev: familyMap
      ? (_prevStore, newText) =>
          familyMap.get(normalizeForCompare(newText)) ?? null
      : undefined,
  });
}

function processBlob(ctx: Ctx, prev: SiteContent, payload: SiteContent): void {
  // About scalar fields (blob keys are the field names).
  for (const field of [
    "whoWeAre",
    "bridgeText",
    "founderGreeting",
    "founderRole",
    "founderStory",
    "founderHelp",
    "founderHighlight",
    "founderBridge",
    "nameTitle",
    "nameText",
  ] as const) {
    processBlobPair(ctx, prev, payload, `blob:about.${field}`, field, (s) =>
      s.about?.[field] ?? ""
    );
  }

  // Home process steps (positional).
  dropBlobFamily(payload, /^homeProcess\.\d+\./);
  for (const field of ["title", "text"] as const) {
    const family = familyAdoptionMap(
      (prev.homeProcess ?? []).map((step, i) => ({
        source: step?.[field] ?? "",
        other: getBlob(prev, `homeProcess.${i}.${field}`),
      }))
    );
    (payload.homeProcess ?? []).forEach((_, i) => {
      processBlobPair(
        ctx, prev, payload,
        `blob:homeProcess.${i}.${field}`,
        `homeProcess.${i}.${field}`,
        (s) => s.homeProcess?.[i]?.[field] ?? "",
        family
      );
    });
  }

  // FAQs (positional).
  dropBlobFamily(payload, /^faq\.\d+\./);
  for (const field of ["question", "answer"] as const) {
    const family = familyAdoptionMap(
      (prev.faqs ?? []).map((faq, i) => ({
        source: faq?.[field] ?? "",
        other: getBlob(prev, `faq.${i}.${field}`),
      }))
    );
    (payload.faqs ?? []).forEach((_, i) => {
      processBlobPair(
        ctx, prev, payload,
        `blob:faq.${i}.${field}`,
        `faq.${i}.${field}`,
        (s) => s.faqs?.[i]?.[field] ?? "",
        family
      );
    });
  }

  // Works / case studies (positional, incl. nested lists and stats).
  dropBlobFamily(payload, /^works\.\d+\./);
  const workScalarFields = [
    "text",
    "caseProblem",
    "caseSolution",
    "caseStatsCaption",
    "caseResults",
  ] as const;
  const workScalarFamilies = new Map<string, Map<string, string>>();
  for (const field of workScalarFields) {
    workScalarFamilies.set(
      field,
      familyAdoptionMap(
        (prev.works ?? []).map((work, i) => ({
          source: work?.[field] ?? "",
          other: getBlob(prev, `works.${i}.${field}`),
        }))
      )
    );
  }
  const workListFields = ["tags", "caseClient", "caseDeliverables"] as const;
  const workListFamilies = new Map<string, Map<string, string>>();
  for (const field of workListFields) {
    workListFamilies.set(
      field,
      familyAdoptionMap(
        (prev.works ?? []).flatMap((work, i) =>
          (work?.[field] ?? []).map((item, j) => ({
            source: item ?? "",
            other: getBlob(prev, `works.${i}.${field}.${j}`),
          }))
        )
      )
    );
  }
  const workStatFamilies = new Map<string, Map<string, string>>();
  for (const part of ["value", "label"] as const) {
    workStatFamilies.set(
      part,
      familyAdoptionMap(
        (prev.works ?? []).flatMap((work, i) =>
          (work?.caseStats ?? []).map((stat, j) => ({
            source: stat?.[part] ?? "",
            other: getBlob(prev, `works.${i}.caseStats.${j}.${part}`),
          }))
        )
      )
    );
  }
  (payload.works ?? []).forEach((work, i) => {
    for (const field of workScalarFields) {
      processBlobPair(
        ctx, prev, payload,
        `blob:works.${i}.${field}`,
        `works.${i}.${field}`,
        (s) => s.works?.[i]?.[field] ?? "",
        workScalarFamilies.get(field)
      );
    }
    for (const field of workListFields) {
      (work[field] ?? []).forEach((_, j) => {
        processBlobPair(
          ctx, prev, payload,
          `blob:works.${i}.${field}.${j}`,
          `works.${i}.${field}.${j}`,
          (s) => s.works?.[i]?.[field]?.[j] ?? "",
          workListFamilies.get(field)
        );
      });
    }
    (work.caseStats ?? []).forEach((_, j) => {
      for (const part of ["value", "label"] as const) {
        processBlobPair(
          ctx, prev, payload,
          `blob:works.${i}.caseStats.${j}.${part}`,
          `works.${i}.caseStats.${j}.${part}`,
          (s) => s.works?.[i]?.caseStats?.[j]?.[part] ?? "",
          workStatFamilies.get(part)
        );
      }
    });
  });

  // About values: EN lives in ui_strings keys about.value.{i}.* —
  // handled here (not in B6) because the PT side is about.values.
  const valueCount = payload.about?.values?.length ?? 0;
  for (let i = valueCount; i < (prev.about?.values?.length ?? 0); i++) {
    for (const part of ["title", "text"] as const) {
      const key = `about.value.${i}.${part}`;
      if (payload.ui?.en?.[key]) {
        payload.ui.en = { ...payload.ui.en };
        delete payload.ui.en[key];
      }
    }
  }
  const aboutValueFamilies = {
    title: familyAdoptionMap(
      (prev.about?.values ?? []).map((value, i) => ({
        source: value?.title ?? "",
        other: prev.ui?.en?.[`about.value.${i}.title`] ?? "",
      }))
    ),
    text: familyAdoptionMap(
      (prev.about?.values ?? []).map((value, i) => ({
        source: value?.text ?? "",
        other: prev.ui?.en?.[`about.value.${i}.text`] ?? "",
      }))
    ),
  };
  for (let i = 0; i < valueCount; i++) {
    for (const part of ["title", "text"] as const) {
      const key = `about.value.${i}.${part}`;
      processScalarPair(ctx, prev, payload, {
        id: `blob:aboutvalue.${i}.${part}`,
        baseLang: "pt",
        sourceLang: "pt",
        getBase: (s) => s.about?.values?.[i]?.[part] ?? "",
        setBase: () => {},
        getOther: (s) => s.ui?.en?.[key] ?? "",
        setOther: (s, v) => {
          s.ui = s.ui ?? {};
          s.ui.en = s.ui.en ?? {};
          if (v === "") delete s.ui.en[key];
          else s.ui.en[key] = v;
        },
        adoptFromPrev: (_prevStore, newText) =>
          aboutValueFamilies[part].get(normalizeForCompare(newText)) ?? null,
      });
    }
  }
}

/* ------------------------- Resolution ---------------------------- */

async function resolveCandidates(
  ctx: Ctx
): Promise<{ translated: number; pending: number; skipped: number }> {
  let translated = 0;
  let pending = 0;
  let skipped = 0;
  if (ctx.candidates.length === 0) return { translated, pending, skipped };
  const provider = getTranslateProvider();

  // Group by distinct string + direction: one provider translation
  // serves every pair that owes that string, and the per-save cap
  // counts distinct strings, not fields.
  const groups = new Map<string, Candidate[]>();
  for (const c of ctx.candidates) {
    const key = `${hashSourceText(c.sourceText)}|${c.from}|${c.to}`;
    const list = groups.get(key) ?? [];
    list.push(c);
    groups.set(key, list);
  }
  const groupList = [...groups.values()];
  const attempted = groupList.slice(0, MAX_TRANSLATE_PER_SAVE);
  const overflow = groupList.slice(MAX_TRANSLATE_PER_SAVE);

  const failGroup = async (group: Candidate[], capped: boolean) => {
    for (const c of group) c.applyFallback();
    if (provider) {
      const head = group[0];
      await pendingUpsertText(
        head.sourceText,
        head.from,
        head.to,
        capped ? "per-save cap reached" : "provider error or timeout"
      );
      pending++;
    } else {
      // No provider configured: queueing a row here would create a
      // backlog that can never drain and would poison the pending
      // count. The other side keeps its fallback value; the string
      // is only reported as skipped in the save summary.
      skipped++;
    }
  };

  for (const group of overflow) await failGroup(group, true);

  if (attempted.length > 0) {
    const results = await translateBatch(
      attempted.map((g) => ({
        text: g[0].sourceText,
        from: g[0].from,
        to: g[0].to,
      }))
    );
    for (let i = 0; i < attempted.length; i++) {
      const value = results[i];
      if (value !== null) {
        for (const c of attempted[i]) c.apply(value);
        translated++;
      } else {
        await failGroup(attempted[i], false);
      }
    }
  }
  return { translated, pending, skipped };
}

/** Retries owed translations against the CURRENT stored store: a row
 *  whose source text no longer matches any pair's stored source was
 *  superseded by a newer edit and is dropped, never applied.
 *
 *  Rows are either legacy pair-keyed rows (one field pair each) or
 *  text-keyed rows (pair_id "text:<hash>:<from>><to>"), which apply
 *  to EVERY registered pair whose current source is that string.
 *  The drain scans a wide window of the queue, classifies rows for
 *  free (stale rows are deleted without provider work), and then
 *  translates up to DRAIN_MAX_PER_SAVE jobs in bounded batches —
 *  one provider call per direction per batch, cache hits resolving
 *  rows without any provider call. When no provider is configured,
 *  cache hits still resolve rows, but misses are left untouched
 *  (no attempt bump, no new rows) for a future save with a key. */
async function drainPending(
  ctx: Ctx,
  prev: SiteContent,
  payload: SiteContent
): Promise<number> {
  const rows = await pendingList(DRAIN_SCAN_LIMIT);
  if (rows.length === 0) return 0;
  const provider = getTranslateProvider();

  interface Job {
    row: PendingRow;
    accesses: PairAccess[];
  }
  const jobs: Job[] = [];
  for (const row of rows) {
    if (row.pair_id.startsWith("text:")) {
      const hash = hashSourceText(row.source_text);
      const accesses: PairAccess[] = [];
      for (const access of ctx.index.values()) {
        let current: string | null = null;
        try {
          current = access.sourceIn(prev, row.source_lang);
        } catch {
          current = null;
        }
        if (current !== null && hashSourceText(current) === hash) {
          accesses.push(access);
        }
      }
      if (accesses.length === 0) {
        await pendingDelete(row.pair_id);
        continue;
      }
      if (jobs.length < DRAIN_MAX_PER_SAVE) jobs.push({ row, accesses });
      continue;
    }
    const access = ctx.index.get(row.pair_id);
    if (!access) {
      await pendingDelete(row.pair_id);
      continue;
    }
    let current: string | null = null;
    try {
      current = access.sourceIn(prev, row.source_lang);
    } catch {
      current = null;
    }
    if (
      current === null ||
      hashSourceText(current) !== hashSourceText(row.source_text)
    ) {
      await pendingDelete(row.pair_id);
      continue;
    }
    if (jobs.length < DRAIN_MAX_PER_SAVE) {
      jobs.push({ row, accesses: [access] });
    }
  }
  if (jobs.length === 0) return 0;

  let drained = 0;
  const BATCH = MAX_TRANSLATE_PER_SAVE;
  for (let start = 0; start < jobs.length; start += BATCH) {
    const batch = jobs.slice(start, start + BATCH);
    const results = await translateBatch(
      batch.map((j) => ({
        text: j.row.source_text,
        from: j.row.source_lang,
        to: j.row.target_lang,
      }))
    );
    for (let i = 0; i < batch.length; i++) {
      const value = results[i];
      if (value !== null) {
        for (const access of batch[i].accesses) {
          try {
            access.writeTarget(payload, batch[i].row.target_lang, value);
          } catch {
            // A single pair failing to accept a drained value must
            // not fail the save; the row is still resolved below.
          }
        }
        await pendingDelete(batch[i].row.pair_id);
        drained++;
      } else if (provider) {
        await pendingBump(batch[i].row.pair_id, "provider unavailable on retry");
      }
      // No provider: leave the row exactly as it is.
    }
  }
  return drained;
}

/* ------------------------- Entry point --------------------------- */

export interface TranslationSummary {
  translatedCount: number;
  pendingCount: number;
  /** Distinct strings that changed but were not translated because
   *  no provider is configured. They were NOT queued (a keyless
   *  queue could never drain); the count is reported so the save
   *  stays honest about what was skipped. */
  skippedCount: number;
}

/**
 * Completes `payload` in place: fills the other language side of
 * every changed bilingual pair by translation, and returns the
 * counts for the save response. NEVER throws — on any internal
 * failure the payload is saved exactly as submitted.
 */
export async function completeWithTranslations(
  payload: SiteContent,
  prev: SiteContent,
  writingLang: Lang
): Promise<TranslationSummary> {
  const ctx: Ctx = {
    writingLang,
    candidates: [],
    index: new Map(),
  };
  let translated = 0;
  let skipped = 0;
  try {
    if (!(await translationTablesAvailable())) {
      return { translatedCount: 0, pendingCount: 0, skippedCount: 0 };
    }
    const groups: [string, (c: Ctx, p: SiteContent, n: SiteContent) => void][] = [
      ["hero", processHero],
      ["ui", processUi],
      ["seo", processSeo],
      ["pricing names", processPricingNames],
      ["feature texts", processFeatureTexts],
      ["services", processServices],
      ["blob", processBlob],
    ];
    for (const [name, fn] of groups) {
      try {
        fn(ctx, prev, payload);
      } catch (error) {
        console.error(`[translate] pair group "${name}" failed:`, error);
      }
    }
    translated += await drainPending(ctx, prev, payload);
    const resolved = await resolveCandidates(ctx);
    translated += resolved.translated;
    skipped = resolved.skipped;
  } catch (error) {
    console.error("[translate] completion failed; saving untranslated:", error);
  }
  return {
    translatedCount: translated,
    pendingCount: await countTranslationPending(),
    skippedCount: skipped,
  };
}
