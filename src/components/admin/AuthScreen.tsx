"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";
import Logo from "@/components/brand/Logo";
import SplitHeadline from "@/components/motion/SplitHeadline";
import { useLiquidSurface } from "@/components/experience/useLiquidSurface";
import { COMPANY } from "@/data/site";
import { gsap, MQ, useGSAP } from "@/lib/gsap";

/**
 * Sign-in / setup layout: a light liquid surface with the "Hexalinks" wordmark
 * in red liquid chrome across the centre, seen through a clear liquid-crystal
 * card that holds the form. Drag the cursor through the letters.
 */
export default function AuthScreen({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: ReactNode[];
  description: ReactNode;
  children: ReactNode;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wordmarkRef = useRef<HTMLParagraphElement>(null);
  const liquid = useLiquidSurface({
    containerRef,
    canvasRef,
    wordmarkRef,
    wordmarkText: COMPANY.shortName,
    theme: "light",
  });

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo(
          "[data-auth-card]",
          { y: 40, opacity: 0, scale: 0.98 },
          { y: 0, opacity: 1, scale: 1, duration: 1.2, ease: "nx.expo", delay: 0.1 }
        );
        gsap.fromTo("[data-auth-fade]", { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08, delay: 0.45 });
      });
    },
    { scope: containerRef }
  );

  return (
    <div ref={containerRef} className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-paper-2 text-ink">
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 -z-10 h-full w-full transition-opacity duration-1000"
        style={{ opacity: liquid ? 1 : 0 }}
      />

      <header className="flex items-center justify-between px-gutter py-6">
        <Link href="/" aria-label={`${COMPANY.name} — back to the site`} className="transition-opacity hover:opacity-70">
          <Logo idSuffix="auth" />
        </Link>
        <Link href="/" className="nx-underline text-[0.8125rem] text-ink-dim hover:text-ink">
          ← Back to site
        </Link>
      </header>

      <main id="main" className="relative z-10 flex flex-1 items-center justify-center px-gutter py-8">
        <div
          data-auth-card
          onPointerMove={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            event.currentTarget.style.setProperty("--mx", `${event.clientX - box.left}px`);
            event.currentTarget.style.setProperty("--my", `${event.clientY - box.top}px`);
          }}
          className="nx-crystal w-full max-w-[26rem] rounded-[1.75rem] p-7 md:p-9"
        >
          <p data-auth-fade className="flex items-center gap-2.5 text-eyebrow uppercase text-brand-deep">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-brand" />
            {eyebrow}
          </p>
          <SplitHeadline as="h1" immediate delay={0.25} lines={title} className="mt-4 text-display-xs text-ink" />
          <div data-auth-fade className="mt-3 text-[0.9375rem] leading-[1.6] text-ink-dim">
            {description}
          </div>
          <div data-auth-fade className="mt-8">
            {children}
          </div>
        </div>
      </main>

      {/* DOM placeholder the liquid wordmark copies (invisible once WebGL runs).
          Centred, seen through the liquid-crystal card. */}
      <p
        ref={wordmarkRef}
        aria-hidden="true"
        className={
          "pointer-events-none absolute inset-x-gutter top-1/2 -z-[1] -translate-y-1/2 select-none whitespace-nowrap text-[clamp(4rem,min(21vw,34vh),20rem)] font-medium leading-[0.8] tracking-[-0.06em] " +
          (liquid ? "text-transparent" : "bg-gradient-to-b from-brand/30 to-brand/5 bg-clip-text text-transparent")
        }
      >
        {COMPANY.shortName}
      </p>
    </div>
  );
}
