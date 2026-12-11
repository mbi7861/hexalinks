import Image from "next/image";
import { cn } from "@/lib/utils";
import { COMPANY } from "@/data/site";
import {
  BRAND_BRIGHT,
  BRAND_DEEP,
  BRAND_GOLD,
  LOGO_FULL,
  LOGO_MARK_SRC,
  MARK_H_PATH,
  MARK_HEX_PATH,
  MARK_STROKE,
  MARK_VIEWBOX,
} from "./brand";

// Logo files and the mark geometry live in ./brand.ts, which also feeds the
// favicons and social share images.

interface LogoProps {
  className?: string;
  /** "full" renders the truck + wordmark logo; "mark" renders the hexagon alone. */
  variant?: "full" | "mark";
  /** "light" swaps to the version with lightened outlines, for dark surfaces. */
  tone?: "default" | "light";
  /** Kept for API compatibility with existing call sites. */
  idSuffix?: string;
}

export default function Logo({ className, variant = "full", tone = "default" }: LogoProps) {
  if (variant === "mark") {
    return (
      <span className={cn("inline-flex", className)}>
        {LOGO_MARK_SRC ? (
          <Image src={LOGO_MARK_SRC} alt="" width={28} height={28} className="h-[1.75em] w-[1.75em] shrink-0 object-contain" />
        ) : (
          <svg viewBox={MARK_VIEWBOX} fill="none" aria-hidden="true" focusable="false" className="h-[1.75em] w-[1.75em] shrink-0">
            <path d={MARK_HEX_PATH} fill={BRAND_BRIGHT} stroke={BRAND_DEEP} strokeWidth={1.2} strokeLinejoin="round" />
            <path d={MARK_H_PATH} stroke={BRAND_GOLD} strokeWidth={MARK_STROKE} strokeLinecap="square" />
          </svg>
        )}
        <span className="sr-only">{COMPANY.name}</span>
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center leading-none", className)}>
      <Image
        src={tone === "light" ? LOGO_FULL.lightSrc : LOGO_FULL.src}
        alt={COMPANY.name}
        width={LOGO_FULL.width}
        height={LOGO_FULL.height}
        priority
        className="h-[3.25rem] w-auto shrink-0 object-contain"
      />
    </span>
  );
}
