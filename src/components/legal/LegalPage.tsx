"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import PageHero from "@/components/experience/PageHero";
import MagneticButton from "@/components/motion/MagneticButton";
import { LEGAL_EMAIL, LEGAL_UPDATED, type LegalBlock, type LegalDocument } from "@/data/legal";
import { gsap, MQ, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

/** Turn the contact email and policy names inside plain text into links. */
function linkify(text: string): ReactNode {
  const pattern = new RegExp(`(${LEGAL_EMAIL.replace(/\./g, "\\.")}|Privacy Policy|Cookie Policy)`, "g");
  return text.split(pattern).map((part, index) => {
    if (part === LEGAL_EMAIL) {
      return (
        <a key={index} href={`mailto:${LEGAL_EMAIL}`} className="nx-underline font-medium text-brand-deep">
          {part}
        </a>
      );
    }
    if (part === "Privacy Policy" || part === "Cookie Policy") {
      return (
        <Link key={index} href={part === "Privacy Policy" ? "/privacy" : "/cookies"} className="nx-underline font-medium text-brand-deep">
          {part}
        </Link>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

function Block({ block }: { block: LegalBlock }) {
  if (block.type === "p") return <p className="text-[1.0625rem] leading-[1.75] text-ink-dim">{linkify(block.text)}</p>;

  if (block.type === "list") {
    return (
      <ul className="space-y-3">
        {block.items.map((item) => (
          <li key={item} className="flex gap-3.5 text-[1.0625rem] leading-[1.7] text-ink-dim">
            <span aria-hidden="true" className="mt-[0.7em] h-1.5 w-1.5 shrink-0 rotate-45 bg-brand" />
            <span>{linkify(item)}</span>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white/80">
      <table className="w-full min-w-[34rem] text-left text-[0.9375rem]">
        <thead>
          <tr className="border-b border-line bg-paper-2/70">
            {block.head.map((cell) => (
              <th key={cell} scope="col" className="px-5 py-3 text-eyebrow font-medium uppercase text-ink-faint">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row) => (
            <tr key={row.join("|")} className="border-b border-line last:border-0">
              {row.map((cell, index) => (
                <td key={index} className={cn("px-5 py-3.5 align-top text-ink-dim", index === 0 && "whitespace-nowrap font-mono text-[0.8125rem] text-ink")}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Shared layout for the legal pages: an opener with the plain-language summary
 * and key points, a sticky contents list that tracks the section in view, the
 * numbered sections, and links to the other policies.
 */
export default function LegalPage({
  doc,
  others,
}: {
  doc: LegalDocument;
  /** Just what the cross-link cards need — not the other documents' full text. */
  others: Pick<LegalDocument, "path" | "title" | "description">[];
}) {
  const rootRef = useRef<HTMLElement>(null);
  const [active, setActive] = useState(doc.sections[0]?.id ?? "");

  useEffect(() => {
    const nodes = doc.sections.map((section) => document.getElementById(section.id)).filter((node): node is HTMLElement => Boolean(node));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-25% 0px -65% 0px" }
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [doc.sections]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.utils.toArray<HTMLElement>("[data-legal-section]").forEach((section) => {
          gsap.fromTo(section, { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.9, ease: "nx.expo", scrollTrigger: { trigger: section, start: "top 88%", once: true } });
        });
      });
    },
    { scope: rootRef }
  );

  return (
    <main ref={rootRef} data-surface="brand" className="relative overflow-x-clip text-ink">
      {/* ---------- Opener: the same hero as the other brand pages ---------- */}
      <PageHero
        id="legal-title"
        eyebrow={`${doc.title} · Updated ${LEGAL_UPDATED}`}
        lines={[
          doc.headline[0],
          <>
            {doc.headline[1].split(" ").slice(0, -1).join(" ")}{" "}
            <span className="nx-gradient-text">{doc.headline[1].split(" ").slice(-1)[0]}</span>
          </>,
        ]}
        lead={doc.summary}
        facts={doc.highlights}
      >
        <MagneticButton>
          <a href="#policy" className="nx-cta nx-cta--solid nx-cta--lg">
            <span>Read the {doc.label.toLowerCase() === "terms" ? "terms" : "policy"}</span>
            <span className="nx-arrow" aria-hidden="true">
              ↓
            </span>
          </a>
        </MagneticButton>
        <MagneticButton>
          <a href={`mailto:${LEGAL_EMAIL}`} className="nx-cta nx-cta--outline nx-cta--lg">
            <span>Ask a question</span>
          </a>
        </MagneticButton>
      </PageHero>

      {/* ---------- Body ---------- */}
      <div id="policy" className="relative scroll-mt-24 border-t border-line">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-white/50" />
        <div className="mx-auto grid max-w-shell gap-12 px-gutter py-16 md:py-24 lg:grid-cols-12 lg:gap-16">
          <nav aria-label="On this page" className="lg:col-span-4">
            <div className="lg:sticky lg:top-32">
              <p className="text-eyebrow uppercase text-ink-faint">On this page</p>
              <ol className="mt-5 space-y-1 border-l border-line">
                {doc.sections.map((section, index) => {
                  const current = section.id === active;
                  return (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        aria-current={current ? "location" : undefined}
                        className={cn(
                          "-ml-px flex items-baseline gap-3 border-l py-2 pl-4 text-[0.9375rem] transition-colors duration-300",
                          current ? "border-brand font-medium text-ink" : "border-transparent text-ink-dim hover:text-ink"
                        )}
                      >
                        <span className={cn("text-[0.75rem] tabular-nums", current ? "text-brand" : "text-ink-faint")}>
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        {section.title}
                      </a>
                    </li>
                  );
                })}
              </ol>
            </div>
          </nav>

          <div className="lg:col-span-8">
            {doc.sections.map((section, index) => (
              <section key={section.id} id={section.id} data-legal-section aria-labelledby={`${section.id}-title`} className="scroll-mt-32 border-b border-line py-10 first:pt-0 last:border-0">
                <p className="text-eyebrow tabular-nums text-brand">{String(index + 1).padStart(2, "0")}</p>
                <h2 id={`${section.id}-title`} className="mt-3 text-[clamp(1.5rem,2.6vw,2.125rem)] font-medium leading-[1.15] tracking-[-0.03em] text-ink">
                  {section.title}
                </h2>
                <div className="mt-6 space-y-5">
                  {section.blocks.map((block, blockIndex) => (
                    <Block key={blockIndex} block={block} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>

      {/* ---------- Other policies ---------- */}
      <section aria-label="Other policies" className="relative pb-section">
        <div className="mx-auto grid max-w-shell gap-4 px-gutter md:grid-cols-3">
          {others.map((other) => (
            <Link
              key={other.path}
              href={other.path}
              className="nx-card group flex flex-col justify-between gap-8 bg-white p-7 hover:border-line-strong md:p-8"
            >
              <span className="text-eyebrow uppercase text-ink-faint">Also read</span>
              <span>
                <span className="block text-[1.5rem] font-medium tracking-[-0.03em] text-ink transition-colors duration-500 group-hover:text-brand-deep">
                  {other.title}
                </span>
                <span className="mt-2 block text-[0.9375rem] leading-[1.6] text-ink-dim">{other.description}</span>
              </span>
              <span aria-hidden="true" className="nx-arrow text-ink">
                →
              </span>
            </Link>
          ))}
          <a href={`mailto:${LEGAL_EMAIL}`} className="nx-card group flex flex-col justify-between gap-8 bg-brand-deep p-7 text-white md:p-8">
            <span className="text-eyebrow uppercase text-white/60">Questions</span>
            <span>
              <span className="block text-[1.5rem] font-medium tracking-[-0.03em]">Talk to us</span>
              <span className="mt-2 block text-[0.9375rem] leading-[1.6] text-white/75">{LEGAL_EMAIL}</span>
            </span>
            <span aria-hidden="true" className="nx-arrow">
              ↗
            </span>
          </a>
        </div>
      </section>
    </main>
  );
}
