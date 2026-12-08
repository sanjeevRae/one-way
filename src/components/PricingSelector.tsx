"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import type { PricingPackage, PricingPlan, PricingFeature } from "@/lib/pricing";
import WhatsAppButton from "@/components/WhatsAppButton";

interface PricingSelectorProps {
  packages: PricingPackage[];
  /** WhatsApp CTA under each plan column (Redesign R2 pill). */
  phone?: string;
  message?: string;
  ctaLabel?: string;
  /** Mobile feature-list expander labels (localised by the server view). */
  showAllLabel?: string;
  showLessLabel?: string;
}

function FeatureValue({ value }: { value: string }) {
  const v = value.trim();
  if (v === "✅") {
    return (
      <span className="pricing-yes" aria-label="Included">
        <Check size={16} strokeWidth={3} />
      </span>
    );
  }
  if (v === "❌") {
    return (
      <span className="pricing-no" aria-label="Not included">
        <X size={16} strokeWidth={3} />
      </span>
    );
  }
  return <span className="pricing-value-text">{v || "—"}</span>;
}

/** Rows shown per plan card on mobile before the expander (CSS ≤767px
 * hides the rest until the card is expanded; desktop always shows all). */
const MOBILE_FEATURE_LIMIT = 6;

function PlanCard({
  plan,
  phone,
  message,
  ctaLabel,
  showAllLabel,
  showLessLabel,
}: {
  plan: PricingPlan;
  phone?: string;
  message?: string;
  ctaLabel?: string;
  showAllLabel?: string;
  showLessLabel?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const collapsible =
    plan.features.length > MOBILE_FEATURE_LIMIT && !!showAllLabel && !!showLessLabel;

  return (
    <article className="pricing-plan">
      <h3>{plan.name}</h3>
      <div className="pricing-plan-price">{plan.price}</div>
      <ul className={`pricing-plan-features${expanded ? " is-expanded" : ""}`}>
        {plan.features.map((feature: PricingFeature, index: number) => (
          <li
            key={feature.label}
            className={index >= MOBILE_FEATURE_LIMIT ? "pricing-feature-extra" : undefined}
          >
            <span className="pricing-feature-label">{feature.label}</span>
            <span className="pricing-feature-value">
              <FeatureValue value={feature.value} />
            </span>
          </li>
        ))}
      </ul>
      {collapsible && (
        <button
          type="button"
          className="pricing-features-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
        >
          <span>{expanded ? showLessLabel : showAllLabel}</span>
          <ChevronDown size={18} className="pricing-features-toggle-icon" aria-hidden />
        </button>
      )}
      {phone && message && ctaLabel && (
        <div className="pricing-plan-cta">
          <WhatsAppButton
            phone={phone}
            message={message}
            placement="pricing"
            variant="primary"
          >
            {ctaLabel}
          </WhatsAppButton>
        </div>
      )}
    </article>
  );
}

export default function PricingSelector({
  packages,
  phone,
  message,
  ctaLabel,
  showAllLabel,
  showLessLabel,
}: PricingSelectorProps) {
  const [activeId, setActiveId] = useState(packages[0]?.id ?? "");
  const active = packages.find((p) => p.id === activeId) ?? packages[0];

  const sidebarRef = useRef<HTMLElement | null>(null);
  const chipRefs = useRef(new Map<string, HTMLButtonElement | null>());
  const mountedRef = useRef(false);

  /* Keep the selected package chip visible inside the mobile chip row.
   * On first paint only the row itself is scrolled (never the page);
   * after a tap the chip scrolls itself into view. */
  useEffect(() => {
    const chip = chipRefs.current.get(activeId);
    if (!chip) return;
    const behavior: ScrollBehavior = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches
      ? "auto"
      : "smooth";

    if (!mountedRef.current) {
      mountedRef.current = true;
      const bar = sidebarRef.current;
      if (bar) {
        const barRect = bar.getBoundingClientRect();
        const chipRect = chip.getBoundingClientRect();
        if (chipRect.left < barRect.left || chipRect.right > barRect.right) {
          bar.scrollTo({
            left: bar.scrollLeft + (chipRect.left - barRect.left) - 8,
            behavior,
          });
        }
      }
      return;
    }

    chip.scrollIntoView({ behavior, inline: "nearest", block: "nearest" });
  }, [activeId]);

  if (!active) {
    return <p className="empty-state">No pricing packages configured yet.</p>;
  }

  return (
    <div className="pricing-selector">
      {/* Left sidebar — package selector (a chip row on mobile) */}
      <aside
        className="pricing-sidebar"
        role="tablist"
        aria-label="Package selector"
        ref={sidebarRef}
      >
        {packages.map((pkg) => (
          <button
            key={pkg.id}
            role="tab"
            aria-selected={pkg.id === active.id}
            className={`pricing-package-btn${pkg.id === active.id ? " active" : ""}`}
            onClick={() => setActiveId(pkg.id)}
            ref={(el) => {
              chipRefs.current.set(pkg.id, el);
            }}
          >
            {pkg.name}
          </button>
        ))}
      </aside>

      {/* Right — dynamic comparison table (replaces content, no page reload) */}
      <div className="pricing-compare" key={active.id}>
        {active.plans.map((plan) => (
          <PlanCard
            key={plan.name}
            plan={plan}
            phone={phone}
            message={message}
            ctaLabel={ctaLabel}
            showAllLabel={showAllLabel}
            showLessLabel={showLessLabel}
          />
        ))}
      </div>
    </div>
  );
}
