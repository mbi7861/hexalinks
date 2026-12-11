import ScrubWords from "@/components/motion/ScrubWords";
import { COMPANY } from "@/data/site";

/** The company description, read word by word as you scroll. */
export default function Manifesto() {
  return (
    <section className="relative py-section" aria-labelledby="manifesto-heading">
      <div className="mx-auto max-w-shell px-gutter">
        <h2 id="manifesto-heading" className="flex items-center gap-3 text-eyebrow uppercase text-ink-faint">
          <span aria-hidden="true" className="h-px w-8 bg-line-strong" />
          Who we are
        </h2>
        <ScrubWords className="mt-10 max-w-[26ch] text-[clamp(2rem,4.6vw,4.25rem)] font-medium leading-[1.08] tracking-[-0.035em] text-ink">
          {COMPANY.about}
        </ScrubWords>
      </div>
    </section>
  );
}
