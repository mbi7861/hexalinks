"use client";

import { useRef } from "react";
import { usePathname } from "next/navigation";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/gsap";

/** Hairline at the very top of the viewport that fills with page progress. */
export default function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useGSAP(
    () => {
      const setScale = gsap.quickSetter(barRef.current, "scaleX");
      const trigger = ScrollTrigger.create({
        start: 0,
        end: "max",
        onUpdate: (self) => setScale(self.progress),
      });
      setScale(trigger.progress);
    },
    { dependencies: [pathname], revertOnUpdate: true }
  );

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px]">
      <div ref={barRef} className="h-full origin-left scale-x-0 bg-brand-sweep" />
    </div>
  );
}
