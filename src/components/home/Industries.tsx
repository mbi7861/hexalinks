"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import Logo from "@/components/brand/Logo";
import Reveal from "@/components/motion/Reveal";
import OrbitingCircles from "@/components/ui/OrbitingCircles";
import IndustryGlyph from "./IndustryGlyph";
import SectionHeader from "./SectionHeader";
import type { IndustriesSectionContent, Industry } from "@/data/industries";
import { useReducedMotionSafe } from "@/hooks/useReducedMotionSafe";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** How long each sector stays selected while the section cycles on its own. */
const CYCLE_MS = 4500;

const num = (index: number) => String(index + 1).padStart(2, "0");

/** Sectors on the inner and outer ring. Up to 4 share one ring. */
export function splitRings(count: number): number[] {
  if (count <= 4) return [count];
  const inner = Math.max(3, Math.floor(count * 0.4));
  return [inner, count - inner];
}

function SectorNode({
  industry,
  index,
  active,
  size,
  onSelect,
}: {
  industry: Industry;
  index: number;
  active: boolean;
  size: number;
  onSelect: (index: number) => void;
}) {
  return (
    <button
      type="button"
      data-sector={index}
      aria-pressed={active}
      aria-label={industry.name}
      onClick={() => onSelect(index)}
      className={cn(
        "group/node relative flex h-full w-full items-center justify-center rounded-full border before:absolute before:-inset-1 before:rounded-full bg-white/90 backdrop-blur transition-[border-color,color,box-shadow,transform] duration-500 ease-out-expo focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand/25",
        active
          ? "scale-110 border-brand text-brand shadow-[0_0_0_6px_rgba(229,27,35,0.14),0_14px_30px_-12px_rgba(181,18,27,0.6)]"
          : "border-line text-ink-dim shadow-[0_10px_24px_-16px_rgba(36,36,36,0.35)] hover:border-brand/40 hover:text-brand"
      )}
    >
      <IndustryGlyph icon={industry.icon} size={Math.round(size * 0.54)} strokeWidth={1.7} animate={false} />
      <span
        className={cn(
          "pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-full border border-line bg-white/95 px-2.5 py-1 text-[0.6875rem] font-medium text-ink shadow-sm transition-[opacity,transform] duration-300",
          // The panel names the selected sector, so labels only appear on hover.
          active ? "hidden" : "-translate-y-1 opacity-0 group-hover/node:translate-y-0 group-hover/node:opacity-100"
        )}
      >
        {industry.name}
      </span>
    </button>
  );
}

/**
 * Carrier types in orbit around the Hexalinks mark (Magic UI Orbiting Circles) with a
 * beam to the selected one (Animated Beam pattern) and a detail panel beside
 * it. Cycles on its own while in view; hovering pauses, picking a sector stops
 * the cycle. Reduced motion: static rings, no cycling.
 * Content comes from the admin panel (or the defaults in src/data/industries.ts).
 */
export default function Industries({ content }: { content: IndustriesSectionContent }) {
  const items = content.industries;
  const count = items.length;
  const reduced = useReducedMotionSafe();
  const beamId = `nx-beam-${useId().replace(/:/g, "")}`;

  const [selected, setSelected] = useState(0);
  const [cycling, setCycling] = useState(true);
  const [hovering, setHovering] = useState(false);
  const [inView, setInView] = useState(false);
  const [stage, setStage] = useState(520);

  const stageRef = useRef<HTMLDivElement>(null);
  const hubRef = useRef<HTMLDivElement>(null);
  const beamBaseRef = useRef<SVGPathElement>(null);
  const beamFlowRef = useRef<SVGPathElement>(null);

  const active = Math.min(selected, Math.max(count - 1, 0));
  const current = items[active];
  const autoplay = cycling && !reduced && count > 1;

  const select = (index: number) => {
    setSelected((index + count) % count);
    setCycling(false);
  };

  // Stage size drives ring radii and node size.
  useLayoutEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setStage(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Only animate while the section is on screen.
  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { rootMargin: "80px 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Advance to the next sector.
  useEffect(() => {
    if (!autoplay || hovering || !inView) return;
    const timer = window.setTimeout(() => setSelected((index) => (index + 1) % count), CYCLE_MS);
    return () => window.clearTimeout(timer);
  }, [active, autoplay, hovering, inView, count]);

  // The beam follows the selected node as it orbits.
  useEffect(() => {
    if (!inView || count === 0) return;
    let frame = 0;
    const draw = () => {
      const stageNode = stageRef.current;
      const hub = hubRef.current;
      const target = stageNode?.querySelector<HTMLElement>(`[data-sector="${active}"]`);
      if (stageNode && hub && target) {
        const s = stageNode.getBoundingClientRect();
        const h = hub.getBoundingClientRect();
        const t = target.getBoundingClientRect();
        const x1 = h.left + h.width / 2 - s.left;
        const y1 = h.top + h.height / 2 - s.top;
        const x2 = t.left + t.width / 2 - s.left;
        const y2 = t.top + t.height / 2 - s.top;
        const length = Math.hypot(x2 - x1, y2 - y1) || 1;
        const ux = (x2 - x1) / length;
        const uy = (y2 - y1) / length;
        const sx = x1 + (ux * h.width) / 2;
        const sy = y1 + (uy * h.height) / 2;
        const ex = x2 - (ux * t.width) / 2;
        const ey = y2 - (uy * t.height) / 2;
        // A slight bow reads as a connection rather than a ruler line.
        const cx = (sx + ex) / 2 - uy * 16;
        const cy = (sy + ey) / 2 + ux * 16;
        const d = `M${sx.toFixed(1)},${sy.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
        beamBaseRef.current?.setAttribute("d", d);
        beamFlowRef.current?.setAttribute("d", d);
      }
      if (!reduced) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [active, inView, reduced, stage, count]);

  const nodeSize = Math.round(Math.min(58, Math.max(40, stage * 0.105)));
  const hubSize = Math.round(Math.min(118, Math.max(78, stage * 0.21)));
  const ringCounts = splitRings(count);
  const rings = ringCounts.map((ringCount, ring) => ({
    start: ringCounts.slice(0, ring).reduce((sum, value) => sum + value, 0),
    count: ringCount,
    radius: ringCounts.length === 1 ? stage * 0.34 : ring === 0 ? stage * 0.235 : stage * 0.415,
    duration: ring === 0 ? 44 : 64,
    reverse: ring === 1,
    angleOffset: ring === 0 ? 180 : 180 + 180 / Math.max(ringCount, 1),
  }));

  const onPointerEnter = (event: PointerEvent) => event.pointerType === "mouse" && setHovering(true);
  const onPointerLeave = (event: PointerEvent) => event.pointerType === "mouse" && setHovering(false);

  return (
    <section id="industries" className="relative scroll-mt-24 py-section" aria-labelledby="industries-heading">
      <div className="mx-auto max-w-shell px-gutter">
        <SectionHeader
          id="industries-heading"
          eyebrow={content.eyebrow}
          lines={content.headline.filter((line) => line.trim())}
          description={content.description}
          aside={
            <p className="flex items-baseline gap-3 border-t border-line pt-5">
              <span className="bg-gradient-to-b from-brand-deep to-brand bg-clip-text text-[2.25rem] font-medium leading-none tracking-[-0.05em] text-transparent tabular-nums">
                {String(count).padStart(2, "0")}
              </span>
              <span className="text-eyebrow uppercase text-ink-faint">Carrier types we support</span>
            </p>
          }
        />

        {current && (
          <div className="mt-12 grid items-center gap-10 lg:mt-16 lg:grid-cols-12 lg:gap-14">
            {/* ---------- Orbit ---------- */}
            <Reveal className="lg:col-span-7">
              <div
                ref={stageRef}
                onPointerEnter={onPointerEnter}
                onPointerLeave={onPointerLeave}
                className="relative mx-auto aspect-square w-full max-w-[22rem] sm:max-w-[30rem] lg:max-w-[34rem]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[14%] rounded-full blur-2xl"
                  style={{ background: "radial-gradient(circle, rgba(229,27,35,0.2), transparent 68%)" }}
                />

                {rings.map((ring, index) => (
                  <OrbitingCircles
                    key={index}
                    radius={ring.radius}
                    duration={ring.duration}
                    reverse={ring.reverse}
                    angleOffset={ring.angleOffset}
                    itemSize={nodeSize}
                    paused={hovering || !inView}
                    animate={!reduced}
                  >
                    {items.slice(ring.start, ring.start + ring.count).map((industry, offset) => {
                      const sector = ring.start + offset;
                      return (
                        <SectorNode
                          key={`${industry.name}-${sector}`}
                          industry={industry}
                          index={sector}
                          active={sector === active}
                          size={nodeSize}
                          onSelect={select}
                        />
                      );
                    })}
                  </OrbitingCircles>
                ))}

                {/* Beam: faint base line, flowing dashes and a travelling dot. */}
                <svg aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
                  <path ref={beamBaseRef} fill="none" stroke="rgba(229,27,35,0.28)" strokeWidth="1.5" />
                  <path
                    ref={beamFlowRef}
                    id={beamId}
                    fill="none"
                    stroke="#E51B23"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeDasharray="3 6"
                    className={reduced ? undefined : "animate-beam-flow"}
                  />
                  {!reduced && (
                    <circle r="3" fill="#E51B23">
                      <animateMotion dur="1.6s" repeatCount="indefinite">
                        <mpath href={`#${beamId}`} />
                      </animateMotion>
                    </circle>
                  )}
                </svg>

                {/* Hub */}
                <div
                  ref={hubRef}
                  className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white bg-white/85 shadow-[0_24px_60px_-24px_rgba(181,18,27,0.6)] backdrop-blur-md"
                  style={{ width: hubSize, height: hubSize }}
                >
                  {!reduced &&
                    [0, 1.6].map((delay) => (
                      <span
                        key={delay}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full border border-brand/30 animate-orbit-pulse"
                        style={{ animationDelay: `${delay}s` }}
                      />
                    ))}
                  <span style={{ fontSize: hubSize * 0.26 }}>
                    <Logo variant="mark" idSuffix="orbit" />
                  </span>
                </div>
              </div>
            </Reveal>

            {/* ---------- Selected sector ---------- */}
            <Reveal delay={0.1} className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-[1.75rem] border border-white/80 bg-white/65 p-7 shadow-[0_30px_80px_-40px_rgba(181,18,27,0.45)] backdrop-blur-xl md:p-9">
                <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-brand/15 blur-3xl" />

                <div className="relative flex items-center justify-between gap-4">
                  <p className="text-eyebrow uppercase text-ink-faint">
                    Carrier <span className="tabular-nums text-brand">{num(active)}</span>
                    <span className="mx-1.5 text-ink-faint/60">/</span>
                    <span className="tabular-nums">{num(count - 1)}</span>
                  </p>
                  <div className="flex gap-1.5">
                    {[
                      { label: "Previous sector", step: -1, glyph: "←" },
                      { label: "Next sector", step: 1, glyph: "→" },
                    ].map((control) => (
                      <button
                        key={control.label}
                        type="button"
                        aria-label={control.label}
                        disabled={count < 2}
                        onClick={() => select(active + control.step)}
                        className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white/80 text-[0.9375rem] text-ink-dim transition-colors duration-300 hover:border-brand/40 hover:text-brand disabled:opacity-40"
                      >
                        {control.glyph}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Every sector's focus in the HTML: the panel below only renders the selected one, so
                    screen readers (and crawlers that don't run JavaScript) get the full list here. */}
                <ul className="sr-only">
                  {items.map((industry) => (
                    <li key={industry.name}>
                      {industry.name}: {industry.focus.join(", ")}
                    </li>
                  ))}
                </ul>

                <div aria-live="polite" className="relative min-h-[17rem]">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={`${active}-${current.name}`}
                      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
                      transition={{ duration: 0.45, ease: ease.expo }}
                    >
                      <div className="mt-8 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-sweep text-white shadow-[0_16px_36px_-16px_rgba(181,18,27,0.8)]">
                        <IndustryGlyph icon={current.icon} size={36} strokeWidth={1.6} />
                      </div>
                      <h3 className="mt-6 text-[clamp(1.75rem,3vw,2.5rem)] font-medium leading-[1.05] tracking-[-0.035em] text-ink">
                        {current.name}
                      </h3>
                      <p className="mt-6 text-eyebrow uppercase text-ink-faint">What we handle</p>
                      <ul className="mt-3 divide-y divide-line border-y border-line">
                        {current.focus.map((item) => (
                          <li key={item} className="flex items-center gap-3 py-3 text-[0.9375rem] text-ink">
                            <span aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand/10 text-[0.625rem] text-brand">
                              ✓
                            </span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* One segment per sector; the current one fills while cycling. */}
                <div aria-hidden="true" className="relative mt-7 flex gap-1.5">
                  {items.map((_, index) => {
                    const filling = index === active && autoplay && !hovering && inView;
                    return (
                      <span key={index} className="h-1 flex-1 overflow-hidden rounded-full bg-ink/10">
                        <span
                          key={filling ? `fill-${active}` : `static-${index}`}
                          className={cn(
                            "block h-full origin-left rounded-full bg-brand-sweep",
                            filling ? "animate-sector-progress" : index <= active ? "scale-x-100" : "scale-x-0"
                          )}
                          style={{ "--cycle": `${CYCLE_MS}ms` } as CSSProperties}
                        />
                      </span>
                    );
                  })}
                </div>
              </div>
            </Reveal>
          </div>
        )}

        <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-[1.25rem] border border-dashed border-line-strong bg-white/40 px-6 py-5 md:flex-row md:items-center md:px-7">
          <p className="text-[0.9375rem] leading-[1.55] text-ink-dim">
            <span className="font-medium text-ink">Dry van, reefer, flatbed, step deck, hotshot, box truck, power only or heavy haul?</span> We dispatch them all.
          </p>
          <Link href="/contact" className="nx-cta nx-cta--outline shrink-0">
            <span>Talk to a dispatcher</span>
            <span className="nx-arrow" aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
