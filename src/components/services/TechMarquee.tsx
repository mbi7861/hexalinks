import VelocityMarquee from "@/components/motion/VelocityMarquee";
/** Two counter-running rows — what we do, and what we build it with. Lists come from the admin panel. */
export default function TechMarquee({ capabilities, technologies }: { capabilities: string[]; technologies: string[] }) {
  return (
    <section id="equipment" aria-label="Services and equipment we dispatch" className="relative scroll-mt-24 overflow-hidden border-y border-line py-16 md:py-24">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-paper-2/40" />
      <h2 className="sr-only">Services and equipment we dispatch</h2>
      <p className="sr-only">
        Services: {capabilities.join(", ")}. Equipment we dispatch: {technologies.join(", ")}.
      </p>
      <div aria-hidden="true" className="space-y-6 md:space-y-10">
        <VelocityMarquee items={capabilities} duration={46} />
        <VelocityMarquee
          items={technologies}
          reverse
          duration={40}
          itemClassName="text-transparent [-webkit-text-stroke:1px_rgba(181,18,27,0.45)]"
        />
      </div>
    </section>
  );
}
