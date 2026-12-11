"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Flip } from "gsap/Flip";
import { navLinks } from "@/data/navigation";
import { COMPANY } from "@/data/site";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { useLenis } from "@/providers/SmoothScrollProvider";
import { useSound } from "@/providers/SoundProvider";

if (typeof window !== "undefined") gsap.registerPlugin(Flip);

/** Header offset used when scrolling to an in-page anchor. */
const ANCHOR_OFFSET = -88;

/** Where a service panel sticks on /services at desktop sizes (ServiceStack STICK_TOP). */
const PANEL_TOP = 0.12;
const isDesktop = () => window.matchMedia("(min-width: 1024px)").matches;

/** Flip.fit with a duration returns a tween; the typings are wider than that. */
const fit = (element: Element, target: Element, vars: Flip.FitVars = {}) =>
  Flip.fit(element, target, { scale: false, absolute: true, ...vars }) as gsap.core.Tween;

function labelFor(pathname: string) {
  const match = navLinks.find((link) =>
    link.href === "/" ? pathname === "/" : pathname.startsWith(link.href)
  );
  return match?.label ?? COMPANY.shortName;
}

/**
 * Page transitions.
 *
 * Internal link clicks are intercepted (capture phase, before next/link acts):
 * a two-layer brand curtain rises over the page with the destination's name,
 * the route changes underneath it, the scroll position resets while nothing is
 * visible, and the curtain lifts off the new page. Same-page anchors glide via
 * Lenis instead.
 *
 * Links marked data-transition="morph" (inside a [data-morph-source] card) get
 * a shared-element transition instead, built on GSAP Flip: the card grows into
 * a panel-sized sheet carrying its title, the route changes behind it, the new
 * page scrolls to the link's #anchor, and the sheet settles onto the real panel
 * there before fading away — so the card appears to become the panel.
 *
 * Skipped for modified clicks, new tabs, downloads, external links,
 * data-transition="off", and visitors who prefer reduced motion.
 */
export default function RouteTransition() {
  const router = useRouter();
  const pathname = usePathname();
  const lenis = useLenis();
  const { play } = useSound();

  const rootRef = useRef<HTMLDivElement>(null);
  const deepRef = useRef<HTMLDivElement>(null);
  const brandRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  const morphRootRef = useRef<HTMLDivElement>(null);
  const morphBackdropRef = useRef<HTMLDivElement>(null);
  const morphBoxRef = useRef<HTMLDivElement>(null);
  const morphTargetRef = useRef<HTMLDivElement>(null);
  const morphContentRef = useRef<HTMLDivElement>(null);
  const morphIndexRef = useRef<HTMLSpanElement>(null);
  const morphTotalRef = useRef<HTMLSpanElement>(null);
  const morphTitleRef = useRef<HTMLParagraphElement>(null);

  const morphLoaderRef = useRef<HTMLSpanElement>(null);

  const state = useRef({
    busy: false,
    mode: "curtain" as "curtain" | "morph",
    pendingHash: "",
    fallback: 0 as number | ReturnType<typeof setTimeout>,
    /** Morph: the grow animation has finished / the new route has committed / settling began. */
    morphExpanded: false,
    morphCommitted: false,
    morphSettling: false,
    morphLoader: null as gsap.core.Tween | null,
  });
  const lenisRef = useRef(lenis);
  lenisRef.current = lenis;
  const playRef = useRef(play);
  playRef.current = play;

  /**
   * Jump straight to an element while the page is covered. Lenis is resized
   * first — it still holds the previous page's height, which would clamp the jump.
   */
  const jumpTo = (element: HTMLElement, offset: number) => {
    const y = Math.max(0, element.getBoundingClientRect().top + window.scrollY + offset);
    const lenis = lenisRef.current;
    if (lenis) {
      lenis.resize();
      lenis.scrollTo(y, { immediate: true, force: true });
    }
    window.scrollTo(0, y);
  };

  const scrollToHash = (hash: string, immediate = false) => {
    const target = document.querySelector(hash);
    if (!target) return;
    if (lenisRef.current) lenisRef.current.scrollTo(target as HTMLElement, { offset: ANCHOR_OFFSET, immediate });
    else target.scrollIntoView({ behavior: immediate ? "auto" : "smooth" });
  };

  // Park both panels below the viewport. Set through GSAP (not a CSS translate
  // class) so GSAP owns the transform from the start.
  useLayoutEffect(() => {
    gsap.set([deepRef.current, brandRef.current], { yPercent: 100 });
  }, []);

  // Warm the destination as soon as a morph card is hovered or touched.
  useEffect(() => {
    const prefetched = new Set<string>();
    const onPointerOver = (event: PointerEvent) => {
      const link = (event.target as Element | null)?.closest?.('a[data-transition="morph"]') as HTMLAnchorElement | null;
      if (!link) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || prefetched.has(url.pathname)) return;
      prefetched.add(url.pathname);
      router.prefetch(url.pathname);
    };
    // The card's stretched link covers it, so hovering anywhere on the card counts.
    window.addEventListener("pointerover", onPointerOver, { passive: true });
    return () => window.removeEventListener("pointerover", onPointerOver);
  }, [router]);

  // Intercept internal navigation.
  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const anchor = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;
      if (anchor.dataset.transition === "off") return;

      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin) return;

      // Same page: glide to the anchor (or the top) instead of navigating.
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        event.preventDefault();
        if (url.hash) {
          scrollToHash(url.hash);
          window.history.replaceState(null, "", url.hash);
        } else if (lenisRef.current) {
          lenisRef.current.scrollTo(0);
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        return;
      }

      if (prefersReducedMotion()) return;

      const morphSource = anchor.dataset.transition === "morph" ? anchor.closest<HTMLElement>("[data-morph-source]") : null;
      if (morphSource) {
        event.preventDefault();
        if (!state.current.busy) startMorph(morphSource, anchor, url);
        return;
      }

      event.preventDefault();
      if (state.current.busy) return;
      state.current.busy = true;
      state.current.mode = "curtain";
      state.current.pendingHash = url.hash;

      if (labelRef.current) labelRef.current.textContent = labelFor(url.pathname);
      playRef.current("whoosh");
      lenisRef.current?.stop();

      gsap
        .timeline({
          onComplete: () => {
            router.push(`${url.pathname}${url.search}`, { scroll: false });
            // If the route never commits (error, same page), don't leave the curtain down.
            state.current.fallback = setTimeout(reveal, 4000);
          },
        })
        // Block clicks on the old page while it is covered.
        .set(rootRef.current, { autoAlpha: 1, pointerEvents: "auto" })
        .fromTo(
          deepRef.current,
          { yPercent: 100, borderTopLeftRadius: "50% 18vh", borderTopRightRadius: "50% 18vh" },
          { yPercent: 0, borderTopLeftRadius: "0% 0vh", borderTopRightRadius: "0% 0vh", duration: 0.7, ease: "nx.quint" }
        )
        .fromTo(
          brandRef.current,
          { yPercent: 100 },
          { yPercent: 0, duration: 0.62, ease: "nx.quint" },
          0.08
        )
        .fromTo(labelRef.current, { yPercent: 120, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.6 }, 0.32);
    };

    window.addEventListener("click", handleClick, true);
    return () => window.removeEventListener("click", handleClick, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  function startMorph(source: HTMLElement, anchor: HTMLAnchorElement, url: URL) {
    const root = morphRootRef.current;
    const box = morphBoxRef.current;
    const target = morphTargetRef.current;
    if (!root || !box || !target) return;

    Object.assign(state.current, {
      busy: true,
      mode: "morph",
      pendingHash: url.hash,
      morphExpanded: false,
      morphCommitted: false,
      morphSettling: false,
    });
    playRef.current("whoosh");
    lenisRef.current?.stop();

    if (morphIndexRef.current) morphIndexRef.current.textContent = anchor.dataset.morphIndex ?? "";
    if (morphTotalRef.current) morphTotalRef.current.textContent = anchor.dataset.morphTotal ?? "";
    if (morphTitleRef.current) morphTitleRef.current.textContent = anchor.dataset.morphTitle ?? anchor.textContent ?? "";

    // The panel-sized sheet: the card's content column, stuck near the top.
    const shell = source.closest<HTMLElement>(".max-w-shell");
    const column = shell?.getBoundingClientRect();
    const gutter = shell ? parseFloat(getComputedStyle(shell).paddingLeft) || 0 : 20;
    const desktop = isDesktop();
    Object.assign(target.style, {
      left: `${(column?.left ?? 0) + gutter}px`,
      width: `${(column?.width ?? window.innerWidth) - gutter * 2}px`,
      top: desktop ? `${window.innerHeight * PANEL_TOP}px` : `${-ANCHOR_OFFSET}px`,
      height: `${window.innerHeight * (desktop ? 0.74 : 0.7)}px`,
    });

    gsap.set(root, { autoAlpha: 1, pointerEvents: "auto" });
    gsap.set(morphLoaderRef.current, { autoAlpha: 0 });
    gsap.set(box, { autoAlpha: 1, borderRadius: getComputedStyle(source).borderRadius });
    fit(box, source); // start exactly on top of the card

    // Navigate now, in parallel with the animation — not after it.
    router.push(`${url.pathname}${url.search}`, { scroll: false });
    state.current.fallback = setTimeout(finishMorph, 10000);

    gsap
      .timeline({
        onComplete: () => {
          state.current.morphExpanded = true;
          if (state.current.morphCommitted) settleMorph();
          else if (morphLoaderRef.current) {
            // Still loading: show a slim progress sweep on the sheet.
            gsap.to(morphLoaderRef.current, { autoAlpha: 1, duration: 0.25 });
            state.current.morphLoader = gsap.fromTo(
              morphLoaderRef.current.firstElementChild,
              { xPercent: -100 },
              { xPercent: 250, duration: 1.1, ease: "power1.inOut", repeat: -1 }
            );
          }
        },
      })
      // Cover the old page fast, so the swap underneath is never seen.
      .fromTo(morphBackdropRef.current, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power2.out" }, 0)
      .add(fit(box, target, { duration: 0.85, ease: "nx.expo" }), 0)
      .to(box, { borderRadius: 20, boxShadow: "0 40px 100px -40px rgba(181,18,27,0.45)", duration: 0.85, ease: "nx.expo" }, 0)
      .fromTo(morphContentRef.current, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "nx.expo" }, 0.25);
  }

  /** The new route committed (layout effect): land on the panel while covered. */
  function morphCommitted() {
    const hash = state.current.pendingHash;
    const panel = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    lenisRef.current?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
    if (panel) {
      jumpTo(panel, isDesktop() ? -window.innerHeight * PANEL_TOP : ANCHOR_OFFSET);
      window.history.replaceState(null, "", hash);
    }
    state.current.morphCommitted = true;
    if (state.current.morphExpanded) settleMorph();
  }

  /** Both done — grown and committed: settle the sheet onto the real panel and fade out. */
  function settleMorph() {
    if (state.current.morphSettling) return;
    state.current.morphSettling = true;
    clearTimeout(state.current.fallback as ReturnType<typeof setTimeout>);
    state.current.morphLoader?.kill();
    state.current.morphLoader = null;
    gsap.to(morphLoaderRef.current, { autoAlpha: 0, duration: 0.2 });

    const hash = state.current.pendingHash;
    state.current.pendingHash = "";
    const box = morphBoxRef.current;
    const panel = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;

    // Two frames: let the new page lay out and ScrollTrigger settle before measuring.
    requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      if (panel) jumpTo(panel, isDesktop() ? -window.innerHeight * PANEL_TOP : ANCHOR_OFFSET);
      requestAnimationFrame(() => {
        const card = panel?.querySelector<HTMLElement>(".nx-card");
        const tl = gsap.timeline({ onComplete: finishMorph });
        if (box && card) {
          tl.add(fit(box, card, { duration: 0.75, ease: "nx.expo" }), 0).to(
            box,
            { borderRadius: getComputedStyle(card).borderRadius, boxShadow: "0 12px 32px -20px rgba(181,18,27,0.28)", duration: 0.75, ease: "nx.expo" },
            0
          );
        }
        tl.to(morphBackdropRef.current, { opacity: 0, duration: 0.6, ease: "power2.out" }, 0.05)
          .to(morphContentRef.current, { autoAlpha: 0, duration: 0.35, ease: "power2.out" }, card ? 0.4 : 0)
          .to(box, { autoAlpha: 0, duration: 0.4, ease: "power2.out" }, card ? 0.6 : 0.15);
      });
    });
  }

  function finishMorph() {
    clearTimeout(state.current.fallback as ReturnType<typeof setTimeout>);
    state.current.morphLoader?.kill();
    Object.assign(state.current, { busy: false, mode: "curtain", morphLoader: null, morphSettling: false, pendingHash: "" });
    lenisRef.current?.start();
    gsap.set(morphRootRef.current, { autoAlpha: 0, pointerEvents: "none" });
    gsap.set([morphBoxRef.current, morphBackdropRef.current, morphContentRef.current], { clearProps: "all" });
  }

  function reveal() {
    clearTimeout(state.current.fallback as ReturnType<typeof setTimeout>);
    if (!state.current.busy) return;

    const hash = state.current.pendingHash;
    state.current.pendingHash = "";

    // Reset scroll — or jump to the #anchor — while the page is still covered.
    lenisRef.current?.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
    const anchorTarget = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
    if (anchorTarget) {
      jumpTo(anchorTarget, ANCHOR_OFFSET);
      window.history.replaceState(null, "", hash);
    }
    lenisRef.current?.start();

    requestAnimationFrame(() => ScrollTrigger.refresh());

    gsap
      .timeline({
        onComplete: () => {
          state.current.busy = false;
          gsap.set(rootRef.current, { autoAlpha: 0, pointerEvents: "none" });
        },
      })
      .to(labelRef.current, { yPercent: -120, autoAlpha: 0, duration: 0.45, ease: "power2.in" }, 0.1)
      .to(brandRef.current, { yPercent: -100, duration: 0.8, ease: "nx.quint" }, 0.2)
      .to(
        deepRef.current,
        { yPercent: -100, borderBottomLeftRadius: "50% 18vh", borderBottomRightRadius: "50% 18vh", duration: 0.85, ease: "nx.quint" },
        0.28
      )
      .set([deepRef.current, brandRef.current], { clearProps: "borderRadius" });
  }

  // The new route has committed: lift the curtain. Layout effect so the reset
  // happens before the browser paints the new page.
  useLayoutEffect(() => {
    if (state.current.busy) {
      if (state.current.mode === "morph") morphCommitted();
      else reveal();
    } else requestAnimationFrame(() => ScrollTrigger.refresh());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <>
    {/* Shared-element sheet for data-transition="morph" links. */}
    <div ref={morphRootRef} aria-hidden="true" className="pointer-events-none invisible fixed inset-0 z-[300] opacity-0">
      <div ref={morphBackdropRef} className="absolute inset-0 bg-paper-2/85" />
      <div ref={morphTargetRef} className="pointer-events-none invisible absolute" />
      <div ref={morphBoxRef} className="absolute left-0 top-0 overflow-hidden border border-line bg-white">
        <div aria-hidden="true" className="nx-grid-lines absolute inset-0 opacity-40" />
        <div ref={morphContentRef} className="relative p-7 md:p-10 lg:p-14">
          <p className="flex items-center gap-4 text-eyebrow uppercase text-ink-faint">
            <span ref={morphIndexRef} className="tabular-nums text-brand" />
            <span aria-hidden="true" className="h-px w-10 bg-line-strong" />
            <span ref={morphTotalRef} />
          </p>
          <p ref={morphTitleRef} aria-hidden="true" className="mt-8 text-display-sm text-ink" />
        </div>
        <span ref={morphLoaderRef} className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden opacity-0">
          <span className="block h-full w-2/5 bg-brand-sweep" />
        </span>
      </div>
    </div>

    <div
      ref={rootRef}
      aria-hidden="true"
      className="pointer-events-none invisible fixed inset-0 z-[300] opacity-0"
    >
      <div ref={deepRef} className="absolute inset-0 bg-brand-deep" />
      <div
        ref={brandRef}
        className="absolute inset-0 flex items-center justify-center overflow-hidden bg-white"
      >
        <div aria-hidden="true" className="nx-grid-lines absolute inset-0 opacity-60" />
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-1/2 h-[60vmax] w-[60vmax] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-30 blur-[120px]"
          style={{ background: "radial-gradient(circle, #E51B23 0%, transparent 65%)" }}
        />
        <span className="relative block overflow-hidden pb-[0.1em]">
          <span
            ref={labelRef}
            className="block text-display text-ink"
          >
            {COMPANY.shortName}
          </span>
        </span>
      </div>
    </div>
    </>
  );
}
