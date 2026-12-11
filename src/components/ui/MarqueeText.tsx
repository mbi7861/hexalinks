"use client";

import { cn } from "@/lib/utils";

interface MarqueeTextProps {
  text: string;
  separator?: string;
  speed?: number;
  reverse?: boolean;
  className?: string;
}

export default function MarqueeText({
  text,
  separator = "\u2014",
  speed = 30,
  reverse = false,
  className,
}: MarqueeTextProps) {
  const content = `${text} ${separator} `;
  const animationClass = reverse ? "animate-marquee-reverse" : "animate-marquee";

  return (
    <div className={cn("overflow-hidden whitespace-nowrap", className)}>
      <div
        className={cn("inline-flex", animationClass)}
        style={{ animationDuration: `${speed}s` }}
      >
        {Array.from({ length: 2 }).map((_, i) => (
          <span key={i} className="inline-block text-foreground/10 text-hero font-bold uppercase select-none">
            {Array.from({ length: 4 }).map((_, j) => (
              <span key={j}>{content}</span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}
