import CountUp from "@/components/motion/CountUp";
import { cn } from "@/lib/utils";
import { stackSectionDefaults } from "@/data/capabilities";

const EQUIPMENT_COUNT = stackSectionDefaults.technologies.length;

/**
 * Numbers that come straight from the site's own data: counts of what is listed. No invented headcounts, clients or project totals.
 */
export default function AtAGlance({
  disciplines,
  industries,
  stages,
}: {
  disciplines: number;
  industries: number;
  stages: number;
}) {
  const stats = [
    { label: "Services", value: disciplines, from: 0, pad: 2, note: "Dispatch, fleet ops, back office, billing, drivers, compliance" },
    { label: "Carrier types", value: industries, from: 0, pad: 2, note: "Owner-operators to large fleets" },
    { label: "Equipment types", value: EQUIPMENT_COUNT, from: 0, pad: 2, note: "Dry van, reefer, flatbed and more" },
    { label: "Steps", value: stages, from: 0, pad: 2, note: "Onboarding to paid invoices" },
  ];

  return (
    <section aria-label="At a glance" className="relative border-y border-line">
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-paper-2/40" />
      <dl className="mx-auto grid max-w-shell grid-cols-2 px-gutter lg:grid-cols-4">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            className={cn(
              "border-line py-10 md:py-14 lg:px-10 lg:first:pl-0",
              i % 2 === 1 ? "border-l pl-6 md:pl-10" : "pr-6 md:pr-10",
              i >= 2 && "border-t lg:border-t-0",
              i > 0 && "lg:border-l"
            )}
          >
            <dt className="text-eyebrow uppercase text-ink-faint">{stat.label}</dt>
            <dd className="mt-4">
              <CountUp
                value={stat.value}
                from={stat.from}
                pad={stat.pad}
                className="block text-[clamp(3rem,6vw,5.5rem)] font-medium leading-none tracking-[-0.05em] tabular-nums text-ink"
              />
              <span className="mt-3 block text-[0.875rem] text-ink-dim">{stat.note}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
