import Link from "next/link";
import JsonLd from "@/components/seo/JsonLd";
import { createMetadata } from "@/lib/metadata";
import { schemaGraph, webPageSchema } from "@/lib/seo";
import PageHero from "@/components/experience/PageHero";
import MagneticButton from "@/components/motion/MagneticButton";
import Manifesto from "@/components/about/Manifesto";
import AtAGlance from "@/components/about/AtAGlance";
import PositioningSequence from "@/components/about/PositioningSequence";
import Principles from "@/components/about/Principles";
import TeamExperience from "@/components/home/TeamExperience";
import HomeCTA from "@/components/home/HomeCTA";
import { COMPANY, CONTACT_INFO, basedIn } from "@/data/site";
import { getPublishedOfferings } from "@/lib/server/services-repo";
import {
  getAiSection,
  getIndustriesSection,
  getPrinciplesSection,
  getProcessSection,
  getServicesSection,
  getTeamSection,
} from "@/lib/server/sections-repo";
import { principleText, principlesHeadline } from "@/data/principles";

const DESCRIPTION =
  "Hexalinks is an outsourced fleet operations and back-office partner for US carriers: dispatching, fleet management, billing and compliance admin.";

export const metadata = createMetadata({
  absoluteTitle: "About Hexalinks | Truck Dispatch & Fleet Back-Office Partner",
  description: DESCRIPTION,
  path: "/about",
});

export const revalidate = 300;

export default async function AboutPage() {
  const [offerings, process, industries, team, principles, servicesHeading, ai] = await Promise.all([
    getPublishedOfferings(),
    getProcessSection(),
    getIndustriesSection(),
    getTeamSection(),
    getPrinciplesSection(),
    getServicesSection(),
    getAiSection(),
  ]);
  const sources = { services: servicesHeading.description, process: process.description, team: team.description, aiPoints: ai.points };

  return (
    <main data-surface="brand" className="relative overflow-x-clip text-ink">
      <JsonLd data={schemaGraph(...webPageSchema({ path: "/about", name: "About Hexalinks", description: DESCRIPTION, type: "AboutPage", crumbs: [{ name: "About", path: "/about" }] }))} />
      <PageHero
        id="about-hero-heading"
        eyebrow={`About · ${basedIn}`}
        lines={[
          "Your outsourced",
          <>
            operations <span className="nx-gradient-text">team.</span>
          </>,
        ]}
        lead={COMPANY.about}
        facts={[
          { term: "Serving", detail: "Carriers across the US" },
          { term: "For", detail: "Owner-operators & fleets" },
          { term: "Phone", detail: CONTACT_INFO.phone },
          { term: "Email", detail: CONTACT_INFO.email },
        ]}
      >
        <MagneticButton>
          <Link href="/contact" className="nx-cta nx-cta--solid nx-cta--lg">
            <span>Get Started</span>
            <span className="nx-arrow" aria-hidden="true">↗</span>
          </Link>
        </MagneticButton>
        <MagneticButton>
          <Link href="#team" className="nx-cta nx-cta--outline nx-cta--lg">
            <span>Meet the team</span>
          </Link>
        </MagneticButton>
      </PageHero>

      <Manifesto />
      <AtAGlance disciplines={offerings.length} industries={industries.industries.length} stages={process.stages.length} />
      <PositioningSequence />
      {principles.published && (
        <Principles
          eyebrow={principles.eyebrow}
          lines={principlesHeadline(principles.headline, principles.principles.length)}
          items={principles.principles.map((item) => ({ title: item.title, body: principleText(item, sources) }))}
        />
      )}
      {team.published && (
        <div id="team" className="scroll-mt-24">
          <TeamExperience content={team} />
        </div>
      )}
      <HomeCTA />
    </main>
  );
}
