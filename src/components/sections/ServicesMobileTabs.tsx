"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";

export interface MobileServiceItem {
  id: string;
  label: string;
  summary: string;
  href: string | null;
  image?: string;
  objectPosition?: string;
  learnMore: string;
}

/**
 * Homepage services on phones (below 768px): a one-row tab bar of the
 * four service names above ONE full-width card, replacing the scroll-
 * snap strip whose peeked next panel read as clipped/broken. Tapping a
 * tab (or swiping the card) swaps the panel — photo, teal wash, gold
 * rule, title, summary and "saiba mais" link, same design as the
 * desktop strip panels — with a short fade/slide. The strip itself is
 * untouched and still serves ≥768px; CSS shows exactly one of the two.
 */
export default function ServicesMobileTabs({
  items,
  ariaLabel,
}: {
  items: MobileServiceItem[];
  ariaLabel: string;
}) {
  const [active, setActive] = useState(0);
  const [fromRight, setFromRight] = useState(true);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const suppressClick = useRef(false);

  if (items.length === 0) return null;

  const go = (index: number, focus = false) => {
    const next = Math.max(0, Math.min(items.length - 1, index));
    if (next !== active) {
      setFromRight(next > active);
      setActive(next);
    }
    if (focus) tabRefs.current[next]?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    let next: number | null = null;
    if (event.key === "ArrowRight") next = (active + 1) % items.length;
    else if (event.key === "ArrowLeft")
      next = (active - 1 + items.length) % items.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = items.length - 1;
    if (next !== null) {
      event.preventDefault();
      go(next, true);
    }
  };

  const onTouchStart = (event: React.TouchEvent) => {
    const t = event.touches[0];
    touch.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (event: React.TouchEvent) => {
    if (!touch.current) return;
    const t = event.changedTouches[0];
    const dx = t.clientX - touch.current.x;
    const dy = t.clientY - touch.current.y;
    touch.current = null;
    // Horizontal-dominant swipe past the threshold switches service;
    // the tap that ends a swipe must not follow the card's link.
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
      suppressClick.current = true;
      go(dx < 0 ? active + 1 : active - 1);
    }
  };

  const onClickCapture = (event: React.MouseEvent) => {
    if (suppressClick.current) {
      suppressClick.current = false;
      event.preventDefault();
      event.stopPropagation();
    }
  };

  return (
    <div className="ow-services-mobile">
      <div className="ow-wrap">
        <div
          className="ow-services-tabs"
          role="tablist"
          aria-label={ariaLabel}
          onKeyDown={onKeyDown}
        >
          {items.map((item, i) => (
            <button
              key={item.id}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`ow-svc-tab-${item.id}`}
              aria-selected={i === active}
              aria-controls={`ow-svc-panel-${item.id}`}
              tabIndex={i === active ? 0 : -1}
              className="ow-services-tab"
              onClick={() => go(i)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div
          className={`ow-services-stage${fromRight ? "" : " is-from-left"}`}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onClickCapture={onClickCapture}
        >
          {items.map((item, i) => {
            const panel = (
              <>
                {item.image && (
                  <Image
                    src={item.image}
                    alt=""
                    fill
                    unoptimized
                    className="ow-service-panel-img"
                    style={item.objectPosition ? { objectPosition: item.objectPosition } : undefined}
                  />
                )}
                <span className="ow-service-panel-wash" aria-hidden="true" />
                <span className="ow-service-panel-body">
                  <span className="ow-service-panel-rule" aria-hidden="true" />
                  <span className="ow-service-panel-title">{item.label}</span>
                  {item.summary && (
                    <span className="ow-service-panel-desc">{item.summary}</span>
                  )}
                  <span className="ow-service-more">
                    {item.learnMore}
                    <span className="ow-arrow" aria-hidden="true">
                      →
                    </span>
                  </span>
                </span>
              </>
            );
            const className = `ow-service-panel ow-service-panel--tab${
              i === active ? " is-active" : ""
            }`;
            return item.href ? (
              <Link
                key={item.id}
                href={item.href}
                className={className}
                role="tabpanel"
                id={`ow-svc-panel-${item.id}`}
                aria-labelledby={`ow-svc-tab-${item.id}`}
                aria-hidden={i !== active}
                tabIndex={i === active ? undefined : -1}
              >
                {panel}
              </Link>
            ) : (
              <article
                key={item.id}
                className={className}
                role="tabpanel"
                id={`ow-svc-panel-${item.id}`}
                aria-labelledby={`ow-svc-tab-${item.id}`}
                aria-hidden={i !== active}
              >
                {panel}
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
