import { createMetadata } from "@/lib/metadata";
import { industriesSchema, schemaGraph, webPageSchema, workSchema } from "@/lib/seo";
import JsonLd from "@/components/seo/JsonLd";
import { getPublishedOfferings } from "@/lib/server/services-repo";
import { getPublishedProjects } from "@/lib/server/projects-repo";
import {
  getAiSection,
  getIndustriesSection,
  getProcessSection,
  getServicesSection,
  getStackSection,
  getTeamSection,
} from "@/lib/server/sections-repo";
import Hero from "@/components/home/Hero";
import CapabilityStrip from "@/components/home/CapabilityStrip";
import Services from "@/components/home/Services";
import SelectedWork from "@/components/home/SelectedWork";
import AiSection from "@/components/home/AiSection";
import Process from "@/components/home/Process";
import Industries from "@/components/home/Industries";
import TeamExperience from "@/components/home/TeamExperience";
import HomeCTA from "@/components/home/HomeCTA";

const TITLE = "Hexalinks | Truck Dispatch, Fleet Operations & Back Office";
const DESCRIPTION =
  "Hexalinks provides truck dispatching, fleet operations management and transportation back-office support for owner-operators and growing fleets across the US.";

export const metadata = createMetadata({
  absoluteTitle: TITLE,
  description: DESCRIPTION,
  path: "/",
});

export const revalidate = 300;

export default async function HomePage() {
  const [projects, offerings, servicesHeading, ai, process, industries, team, stack] = await Promise.all([
    getPublishedProjects(),
    getPublishedOfferings(),
    getServicesSection(),
    getAiSection(),
    getProcessSection(),
    getIndustriesSection(),
    getTeamSection(),
    getStackSection(),
  ]);

  return (
    // data-surface="brand" opts this route into the brand shell (see globals.css)
    // and tells the shared nav/footer which palette to render.
    // Tighter vertical rhythm than the inner pages (default clamp(5rem, 11vw, 10.5rem)).
    <main data-surface="brand" className="relative overflow-x-clip text-ink [--section-space:clamp(3.5rem,6.5vw,6rem)]">
      <JsonLd
        data={schemaGraph(
          ...webPageSchema({ path: "/", name: TITLE, description: DESCRIPTION }),
          workSchema(projects),
          industriesSchema(industries.industries)
        )}
      />
      <Hero />
      {stack.published && <CapabilityStrip capabilities={stack.capabilities} />}
      {servicesHeading.published && <Services offerings={offerings} heading={servicesHeading} />}
      <SelectedWork projects={projects} />
      {ai.published && <AiSection content={ai} />}
      {process.published && <Process content={process} />}
      {industries.published && <Industries content={industries} />}
      {team.published && <TeamExperience content={team} />}
      <HomeCTA />
    </main>
  );
}
