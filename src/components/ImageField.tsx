"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ImagePlus, Search, Upload, X } from "lucide-react";

/**
 * The one image control for the whole admin (Visual Editor Phase 1).
 *
 * Every image value in the panel used to be either a copy-pasted
 * upload block or a bare path text box. This component replaces both:
 * a collapsed field shows the current image as a thumbnail with its
 * friendly file name and a "Choose image" button; the picker modal
 * behind it has a Library tab (every image already on the server,
 * served by GET /api/media) and an Upload tab (the existing
 * POST /api/upload endpoint). The stored value is always the exact
 * path string — picking and uploading never change the format, and
 * the raw path stays one click away under "Edit path" for the rare
 * external URL.
 */

export interface MediaImage {
  path: string;
  name: string;
  source: "uploads" | "site";
  sizeBytes: number;
  mtime: string;
}

const ACCEPT = "image/png,image/jpeg,image/webp,image/avif,image/gif";

/* The library is fetched once per panel session and cached; an
 * upload invalidates it so the new file appears in the grid. */
let libraryCache: MediaImage[] | null = null;
let libraryPromise: Promise<MediaImage[]> | null = null;

function fetchMediaLibrary(): Promise<MediaImage[]> {
  if (libraryCache) return Promise.resolve(libraryCache);
  if (!libraryPromise) {
    libraryPromise = fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/media`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`Media library unavailable (HTTP ${res.status})`);
        const data = (await res.json()) as { ok?: boolean; images?: MediaImage[] };
        if (!data.ok || !Array.isArray(data.images)) {
          throw new Error("Media library returned an unexpected response.");
        }
        libraryCache = data.images;
        return data.images;
      })
      .catch((error) => {
        libraryPromise = null;
        throw error;
      });
  }
  return libraryPromise;
}

function invalidateMediaLibrary() {
  libraryCache = null;
  libraryPromise = null;
}

/** Mirrors AdminPanel's uploadImage: POST /api/upload, defensive parse. */
async function uploadImageFile(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/api/upload`, {
    method: "POST",
    body: form,
  });
  const raw = await res.text();
  let data: { ok?: boolean; path?: string; error?: string } = {};
  try {
    data = JSON.parse(raw);
  } catch {
    throw new Error(
      res.ok
        ? "Unexpected server response."
        : `Upload endpoint not available on the server (HTTP ${res.status}).`
    );
  }
  if (!res.ok || !data.ok || !data.path) {
    throw new Error(data.error || "Upload failed");
  }
  return data.path;
}

function friendlyName(path: string): string {
  if (!path) return "";
  const clean = path.split(/[?#]/)[0];
  return clean.split("/").filter(Boolean).pop() ?? path;
}

function formatBytes(bytes: number): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Two-step arm used for clears/removals inside image fields — the
 *  same pattern as the panel's ConfirmDeleteButton: first click arms,
 *  Yes runs the action, Cancel restores. */
function ArmButton({
  onConfirm,
  prompt = "Remove?",
  className = "admin-btn admin-btn-danger",
  children,
  ariaLabel,
}: {
  onConfirm: () => void;
  prompt?: string;
  className?: string;
  children: React.ReactNode;
  ariaLabel?: string;
}) {
  const [armed, setArmed] = useState(false);
  if (armed) {
    return (
      <span className="admin-confirm-delete" role="group" aria-label={ariaLabel}>
        <span className="admin-confirm-delete-prompt">{prompt}</span>
        <button
          type="button"
          className="admin-btn admin-btn-danger-solid"
          onClick={() => {
            setArmed(false);
            onConfirm();
          }}
        >
          Yes
        </button>
        <button type="button" className="admin-btn" onClick={() => setArmed(false)}>
          Cancel
        </button>
      </span>
    );
  }
  return (
    <button
      type="button"
      className={className}
      aria-label={ariaLabel}
      onClick={() => setArmed(true)}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Picker modal                                                        */
/* ------------------------------------------------------------------ */

function ImagePickerModal({
  multiple,
  current,
  initialSelected,
  onPick,
  onPickMany,
  onClose,
  onError,
}: {
  multiple: boolean;
  /** Single mode: the field's current value (marked in the grid). */
  current: string;
  /** Multi mode: values already chosen, in order. */
  initialSelected: string[];
  onPick: (path: string) => void;
  onPickMany: (paths: string[]) => void;
  onClose: () => void;
  onError?: (message: string) => void;
}) {
  const [tab, setTab] = useState<"library" | "upload">("library");
  const [images, setImages] = useState<MediaImage[] | null>(libraryCache);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<"all" | "uploads" | "site">("all");
  const [selected, setSelected] = useState<string[]>(initialSelected);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    fetchMediaLibrary()
      .then((list) => {
        if (active) setImages(list);
      })
      .catch((error) => {
        if (active) {
          setLoadError(
            error instanceof Error ? error.message : "Could not load the media library."
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const q = query.trim().toLowerCase();
  const visible = (images ?? []).filter((img) => {
    if (source !== "all" && img.source !== source) return false;
    if (q && !img.name.toLowerCase().includes(q) && !img.path.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });

  function toggle(path: string) {
    setSelected((prev) =>
      prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path]
    );
  }

  async function handleFiles(files: FileList | File[]) {
    const file = files[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const path = await uploadImageFile(file);
      invalidateMediaLibrary();
      const list = await fetchMediaLibrary();
      setImages(list);
      if (multiple) {
        setSelected((prev) => (prev.includes(path) ? prev : [...prev, path]));
        setTab("library");
      } else {
        onPick(path);
        onClose();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Upload failed.";
      setUploadError(message);
      onError?.(message);
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      className="admin-picker-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="admin-picker" role="dialog" aria-modal="true" aria-label="Choose an image">
        <div className="admin-picker-head">
          <strong>Choose an image</strong>
          <button type="button" className="admin-btn" onClick={onClose} aria-label="Close image picker">
            <X size={14} /> Close
          </button>
        </div>

        <div className="admin-picker-tabs" role="tablist" aria-label="Image source">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "library"}
            className={tab === "library" ? "active" : ""}
            onClick={() => setTab("library")}
          >
            Library
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "upload"}
            className={tab === "upload" ? "active" : ""}
            onClick={() => setTab("upload")}
          >
            Upload
          </button>
        </div>

        {tab === "library" ? (
          <>
            <div className="admin-picker-tools">
              <label className="admin-picker-search">
                <Search size={14} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search images by name…"
                  aria-label="Search images by name"
                />
              </label>
              <div className="admin-picker-chips" role="group" aria-label="Filter by source">
                {(
                  [
                    ["all", "All"],
                    ["uploads", "Uploads"],
                    ["site", "Site images"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={`admin-picker-chip${source === key ? " active" : ""}`}
                    onClick={() => setSource(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="admin-picker-grid" data-testid="media-grid">
              {loadError ? (
                <p className="admin-picker-note admin-picker-error">{loadError}</p>
              ) : images === null ? (
                <p className="admin-picker-note">Loading images…</p>
              ) : visible.length === 0 ? (
                <p className="admin-picker-note">
                  No images match. Try another name, or upload a new one.
                </p>
              ) : (
                visible.map((img) => {
                  const isCurrent = !multiple && img.path === current;
                  const isSelected = multiple && selected.includes(img.path);
                  return (
                    <button
                      key={img.path}
                      type="button"
                      className={`admin-picker-tile${isCurrent || isSelected ? " selected" : ""}`}
                      data-path={img.path}
                      onClick={() => (multiple ? toggle(img.path) : (onPick(img.path), onClose()))}
                      aria-pressed={multiple ? isSelected : undefined}
                      title={img.path}
                    >
                      {/* Plain img on purpose: library thumbnails must
                          render for every stored path, optimizer or not. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={img.path} alt="" loading="lazy" />
                      <span className="admin-picker-tile-name">{img.name}</span>
                      <span className="admin-picker-tile-meta">
                        {img.source === "uploads" ? "Upload" : "Site"} · {formatBytes(img.sizeBytes)}
                      </span>
                      {isCurrent && (
                        <span className="admin-picker-tile-badge">
                          <Check size={11} /> Current
                        </span>
                      )}
                      {isSelected && (
                        <span className="admin-picker-tile-badge">
                          <Check size={11} /> {selected.indexOf(img.path) + 1}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {multiple && (
              <div className="admin-picker-foot">
                <span className="admin-picker-count">
                  {selected.length} image{selected.length === 1 ? "" : "s"} chosen
                </span>
                <span className="admin-picker-foot-actions">
                  <button type="button" className="admin-btn" onClick={onClose}>
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="admin-btn admin-btn-primary"
                    onClick={() => {
                      onPickMany(selected);
                      onClose();
                    }}
                  >
                    <Check size={14} /> Use selected
                  </button>
                </span>
              </div>
            )}
          </>
        ) : (
          <div
            className={`admin-picker-drop${dragOver ? " over" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              handleFiles(e.dataTransfer.files);
            }}
          >
            <ImagePlus size={28} />
            <p>
              {uploading
                ? "Uploading…"
                : "Drag an image here, or click below to browse."}
            </p>
            <button
              type="button"
              className="admin-btn admin-btn-primary"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              <Upload size={14} /> {uploading ? "Uploading…" : "Choose a file"}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept={ACCEPT}
              style={{ display: "none" }}
              onChange={(e) => {
                if (e.target.files) handleFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <p className="admin-picker-note">
              JPG, PNG, WebP, AVIF or GIF, up to 4 MB. The new image is
              selected automatically and joins the library.
            </p>
            {uploadError && <p className="admin-picker-error">{uploadError}</p>}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Single image field                                                  */
/* ------------------------------------------------------------------ */

export function ImageField({
  value,
  onChange,
  hint,
  emptyText = "No image chosen",
  thumb = "rect",
  compact = false,
  clearLabel = "Clear",
  onError,
}: {
  value: string;
  onChange: (path: string) => void;
  hint?: string;
  emptyText?: string;
  /** rect = landscape thumb, round = circular (portraits), contain = logos. */
  thumb?: "rect" | "round" | "contain";
  compact?: boolean;
  clearLabel?: string;
  onError?: (message: string) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pathOpen, setPathOpen] = useState(false);
  const current = value ?? "";

  return (
    <div className={`admin-imgfield${compact ? " compact" : ""}`}>
      <div className="admin-imgfield-row">
        {current ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={current}
            alt=""
            className={`admin-imgfield-thumb thumb-${thumb}`}
            loading="lazy"
          />
        ) : (
          <span className={`admin-imgfield-thumb thumb-${thumb} empty`}>
            <ImagePlus size={18} />
          </span>
        )}
        <div className="admin-imgfield-main">
          <span className="admin-imgfield-name" title={current || undefined}>
            {current ? friendlyName(current) : emptyText}
          </span>
          <div className="admin-imgfield-actions">
            <button
              type="button"
              className="admin-btn"
              onClick={() => setPickerOpen(true)}
            >
              <ImagePlus size={14} /> Choose image
            </button>
            {current && (
              <ArmButton onConfirm={() => onChange("")} prompt="Remove?">
                {clearLabel}
              </ArmButton>
            )}
            <button
              type="button"
              className="admin-imgfield-path-toggle"
              aria-expanded={pathOpen}
              onClick={() => setPathOpen((v) => !v)}
            >
              {pathOpen ? "Hide path" : "Edit path"}
            </button>
          </div>
        </div>
      </div>
      {pathOpen && (
        <input
          className="admin-input"
          style={{ marginTop: 8 }}
          value={current}
          onChange={(e) => onChange(e.target.value)}
          placeholder="/uploads/photo.webp or https://…"
          aria-label="Image path"
        />
      )}
      {hint && <p className="admin-hint">{hint}</p>}
      {pickerOpen && (
        <ImagePickerModal
          multiple={false}
          current={current}
          initialSelected={[]}
          onPick={onChange}
          onPickMany={() => {}}
          onClose={() => setPickerOpen(false)}
          onError={onError}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Multi image field (work gallery)                                    */
/* ------------------------------------------------------------------ */

export function ImageGalleryField({
  values,
  onChange,
  onError,
}: {
  values: string[];
  onChange: (paths: string[]) => void;
  onError?: (message: string) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const list = values ?? [];
  return (
    <div className="admin-gallery">
      {list.length > 0 ? (
        <div className="admin-gallery-grid">
          {list.map((path, i) => (
            <figure key={`${path}-${i}`} className="admin-gallery-item">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={path} alt="" loading="lazy" />
              <figcaption title={path}>{friendlyName(path)}</figcaption>
              <ArmButton
                onConfirm={() => onChange(list.filter((_, j) => j !== i))}
                prompt="Remove?"
                className="admin-gallery-remove"
                ariaLabel={`Remove ${friendlyName(path)} from the gallery`}
              >
                <X size={12} />
              </ArmButton>
            </figure>
          ))}
        </div>
      ) : (
        <p className="admin-hint" style={{ margin: 0 }}>
          No gallery images yet.
        </p>
      )}
      <div style={{ marginTop: 8 }}>
        <button type="button" className="admin-btn" onClick={() => setPickerOpen(true)}>
          <ImagePlus size={14} /> Choose images
        </button>
      </div>
      {pickerOpen && (
        <ImagePickerModal
          multiple
          current=""
          initialSelected={list}
          onPick={() => {}}
          onPickMany={onChange}
          onClose={() => setPickerOpen(false)}
          onError={onError}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Colour tint field (process steps)                                   */
/* ------------------------------------------------------------------ */

/** Swatch + hex text pair for the per-step card tint. The stored
 *  value stays the exact string typed; the native colour input only
 *  ever writes back a plain #rrggbb hex. */
export function TintField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const raw = value ?? "";
  const match = raw.trim().match(/^#?([0-9a-fA-F]{6})$/);
  const colorValue = match ? `#${match[1].toLowerCase()}` : "#eae5da";
  return (
    <span className="admin-tint">
      <label
        className="admin-tint-swatch"
        style={{ background: match ? colorValue : "transparent" }}
        title="Pick a tint colour"
      >
        <input
          type="color"
          value={colorValue}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Pick a tint colour"
        />
      </label>
      <input
        className="admin-input admin-tint-hex"
        value={raw}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Card tint (optional)"
        aria-label="Card tint hex"
      />
    </span>
  );
}
