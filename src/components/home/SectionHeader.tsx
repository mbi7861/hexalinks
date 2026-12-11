import { ReactNode } from "react";
import AnimatedHeadline from "@/components/motion/AnimatedHeadline";
import Reveal from "@/components/motion/Reveal";
import { cn } from "@/lib/utils";

interface SectionHeaderProps {
  eyebrow: string;
  /** One entry per rendered line — keeps line breaks art-directed. */
  lines: ReactNode[];
  description?: ReactNode;
  /** Rendered opposite the heading on wide screens. */
  aside?: ReactNode;
  className?: string;
  headingClassName?: string;
  id?: string;
}

/** Consistent section opener: numbered eyebrow, masked headline, optional aside. */
export default function SectionHeader({
  eyebrow,
  lines,
  description,
  aside,
  className,
  headingClassName,
  id,
}: SectionHeaderProps) {
  return (
    <div className={cn("grid gap-8 lg:grid-cols-12 lg:gap-12", className)}>
      <div className="lg:col-span-7">
        <Reveal>
          <p className="flex items-center gap-3 text-eyebrow uppercase text-ink-faint">
            <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
            {eyebrow}
          </p>
        </Reveal>

        <AnimatedHeadline
          as="h2"
          id={id}
          lines={lines}
          className={cn("mt-6 text-display-sm text-ink", headingClassName)}
        />
      </div>

      {(description || aside) && (
        <div className="flex flex-col justify-end gap-6 lg:col-span-5">
          {description && (
            <Reveal delay={0.1}>
              <div className="max-w-[46ch] text-[1.0625rem] leading-[1.6] text-ink-dim">
                {description}
              </div>
            </Reveal>
          )}
          {aside && <Reveal delay={0.15}>{aside}</Reveal>}
        </div>
      )}
    </div>
  );
}
