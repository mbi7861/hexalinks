"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { Stagger, StaggerItem } from "@/components/motion/Stagger";
import SectionHeader from "./SectionHeader";
import ServiceGlyph from "./ServiceGlyph";
import { offeringAnchor, type Offering, type ServicesSectionContent } from "@/data/offerings";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";

/**
 * Service card. A spotlight follows the pointer across the surface (pure CSS
 * custom properties, so no React state churn per mousemove) and the gradient
 * hairline from `.nx-card` lights up on hover or keyboard focus.
 */
export function ServiceCard({
  offering,
  total,
  linked = true,
}: {
  offering: Offering;
  /** Number of services, shown on the panel the card opens into. */
  total?: number;
  /** false in the admin preview, so clicking doesn't leave the editor. */
  linked?: boolean;
}) {
  // A custom link goes where it says, then the service's own page; otherwise the card opens its panel on /services.
  const href = offering.href || offering.page || `/services#${offeringAnchor(offering.title)}`;
  const morph = !offering.href && !offering.page;
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotionSafe();
  const [spotlit, setSpotlit] = useState(false);

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    if (reduced) return;
    const node = ref.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    node.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    node.style.setProperty("--my", `${event.clientY - rect.top}px`);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setSpotlit(true)}
      onMouseLeave={() => setSpotlit(false)}
      data-morph-source
      className="nx-card group relative flex h-full flex-col p-7 hover:border-line-strong focus-within:border-line-strong md:p-9"
    >
      {/* Pointer spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 transition-opacity duration-500 ease-out-expo"
        style={{
          opacity: spotlit && !reduced ? 1 : 0,
          background:
            "radial-gradient(340px circle at var(--mx, 50%) var(--my, 50%), rgba(229,27,35,0.16), transparent 72%)",
        }}
      />

      <div className="relative z-10 flex items-start justify-between gap-6">
        <span className="flex items-center gap-3 text-eyebrow tabular-nums text-ink-faint transition-colors duration-500 group-hover:text-brand">
          {offering.index}
          {linked && (
            <span
              aria-hidden="true"
              className="-translate-x-1 opacity-0 transition-[opacity,transform] duration-500 ease-out-expo group-hover:translate-x-0 group-hover:opacity-100"
            >
              Explore →
            </span>
          )}
        </span>
        <span className="text-ink-faint transition-colors duration-700 ease-out-expo group-hover:text-brand">
          <ServiceGlyph glyph={offering.glyph} />
        </span>
      </div>

      <h3 className="relative z-10 mt-8 text-[1.375rem] font-medium tracking-[-0.025em] text-ink md:text-[1.5rem]">
        {offering.title}
      </h3>

      <p className="relative z-10 mt-3 max-w-[38ch] flex-1 text-[0.9375rem] leading-[1.6] text-ink-dim">
        {offering.description}
      </p>

      <ul className="relative z-10 mt-7 flex flex-wrap gap-2">
        {offering.tags.map((tag) => (
          <li
            key={tag}
            className="rounded-full border border-line px-3 py-1.5 text-[0.75rem] text-ink-dim transition-colors duration-500 group-hover:border-line-strong group-hover:text-ink"
          >
            {tag}
          </li>
        ))}
      </ul>

      {linked && (
        <Link
          href={href}
          data-transition={morph ? "morph" : undefined}
          data-morph-title={offering.title}
          data-morph-index={offering.index}
          data-morph-total={total ? String(total).padStart(2, "0") : undefined}
          className="absolute inset-0 z-20 rounded-[inherit] focus-visible:outline-none"
        >
          <span className="sr-only">{offering.title}</span>
        </Link>
      )}

      {/* Accent rule that draws itself in from the left on hover. */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 z-10 h-px origin-left scale-x-0 bg-brand-sweep transition-transform duration-700 ease-out-expo group-hover:scale-x-100"
      />
    </div>
  );
}

export default function Services({ offerings, heading }: { offerings: Offering[]; heading: ServicesSectionContent }) {
  return (
    <section id="services" className="relative scroll-mt-24 py-section" aria-labelledby="services-heading">
      <div className="mx-auto max-w-shell px-gutter">
        <SectionHeader
          id="services-heading"
          eyebrow={heading.eyebrow}
          lines={heading.headline.filter((line) => line.trim())}
          description={heading.description}
        />

        <Stagger step={0.07} className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {offerings.map((offering) => (
            <StaggerItem key={offering.index} className="h-full">
              <ServiceCard offering={offering} total={offerings.length} />
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
