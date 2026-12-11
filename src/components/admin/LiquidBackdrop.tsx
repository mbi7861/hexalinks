"use client";

import { useRef } from "react";
import { useLiquidSurface } from "@/components/experience/useLiquidSurface";

/**
 * The admin panel's living background: the same liquid engine as the site
 * footer in its light theme — pale paper with soft blue currents that follow
 * the cursor. Fixed behind everything; glass panels sit on top.
 */
export default function LiquidBackdrop() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ready = useLiquidSurface({ containerRef, canvasRef, theme: "light" });

  return (
    <div ref={containerRef} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-paper-2">
      <canvas
        ref={canvasRef}
        className="absolute inset-0 h-full w-full transition-opacity duration-1000"
        style={{ opacity: ready ? 1 : 0 }}
      />
      {!ready && (
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 50% at 15% 20%, rgba(255,196,0,0.25), transparent 70%), radial-gradient(50% 60% at 90% 85%, rgba(229,27,35,0.12), transparent 70%)",
          }}
        />
      )}
    </div>
  );
}
