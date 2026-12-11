import Link from "next/link";
import JsonLd from "@/components/seo/JsonLd";
import { createMetadata } from "@/lib/metadata";
import { SITE_URL } from "@/data/seo";
import { industriesSchema, schemaGraph, servicesListSchema, webPageSchema } from "@/lib/seo";
import PageHero from "@/components/experience/PageHero";
import MagneticButton from "@/components/motion/MagneticButton";
import ServiceStack from "@/components/services/ServiceStack";
import TechMarquee from "@/components/services/TechMarquee";
import ProcessTrack from "@/components/services/ProcessTrack";
import Industries from "@/components/home/Industries";
import HomeCTA from "@/components/home/HomeCTA";
import { getPublishedOfferings } from "@/lib/server/services-repo";
import { getIndustriesSection, getProcessSection, getServicesSection, getStackSection } from "@/lib/server/sections-repo";
import { COMPANY } from "@/data/site";
import { numberWord } from "@/lib/utils";

/** ["AI & Automation", "Web Development", "Custom Software"] → "AI & automation, web development and custom software" */
function disciplineList(titles: string[]): string {
  const words = titles.map((title) => title.replace(/\b[A-Z][a-z]+/g, (word) => word.toLowerCase()));
  return words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}` : words.join("");
}

const DESCRIPTION =
  "Truck dispatching, fleet operations, back office, billing, driver management and compliance admin for US carriers, by Hexalinks.";

export const metadata = createMetadata({
  absoluteTitle: "Truck Dispatch & Fleet Back-Office Services | Hexalinks",
  description: DESCRIPTION,
  path: "/services",
});

export const revalidate = 300;

export default async function ServicesPage() {
  const [offerings, servicesHeading, process, industries, stack] = await Promise.all([
    getPublishedOfferings(),
    getServicesSection(),
    getProcessSection(),
    getIndustriesSection(),
    getStackSection(),
  ]);

  return (
    <main data-surface="brand" className="relative overflow-x-clip text-ink">
      <JsonLd data={schemaGraph(...webPageSchema({ path: "/services", name: "Services", description: DESCRIPTION, crumbs: [{ name: "Services", path: "/services" }], mainEntityId: `${SITE_URL}/services#services` }), servicesListSchema(offerings), industriesSchema(industries.industries))} />
      <PageHero
        id="services-hero-heading"
        eyebrow="Services"
        lines={[
          `${numberWord(offerings.length)} services.`,
          "One team running",
          <>
            your <span className="nx-gradient-text">whole</span> operation.
          </>,
        ]}
        lead={
          offerings.length
            ? `${COMPANY.name} offers ${disciplineList(offerings.map((offering) => offering.title))} for carriers across the United States. Pick dispatch only, back office only, or hand us the whole operation.`
            : "Dispatch, fleet operations and back-office support for carriers across the United States. Pick dispatch only, back office only, or hand us the whole operation."
        }
        facts={[
          { term: "Services", detail: String(offerings.length).padStart(2, "0") },
          { term: "Onboarding steps", detail: String(process.stages.length).padStart(2, "0") },
          { term: "Carrier types", detail: String(industries.industries.length).padStart(2, "0") },
          { term: "Equipment types", detail: String(stack.technologies.length).padStart(2, "0") },
        ]}
      >
        <MagneticButton>
          <Link href="/contact" className="nx-cta nx-cta--solid nx-cta--lg">
            <span>Get Started</span>
            <span className="nx-arrow" aria-hidden="true">↗</span>
          </Link>
        </MagneticButton>
        <MagneticButton>
          <Link href="#process" className="nx-cta nx-cta--outline nx-cta--lg">
            <span>How it works</span>
          </Link>
        </MagneticButton>
      </PageHero>

      <ServiceStack offerings={offerings} heading={servicesHeading} />
      {stack.published && <TechMarquee capabilities={stack.capabilities} technologies={stack.technologies} />}
      <ProcessTrack stages={process.stages} eyebrow={process.eyebrow} headline={process.headline} />
      {industries.published && <Industries content={industries} />}
      <HomeCTA />
    </main>
  );
}
