import { notFound } from "next/navigation";
import AiSectionEditor from "@/components/admin/sections/AiSectionEditor";
import IndustriesSectionEditor from "@/components/admin/sections/IndustriesSectionEditor";
import PrinciplesSectionEditor from "@/components/admin/sections/PrinciplesSectionEditor";
import ProcessSectionEditor from "@/components/admin/sections/ProcessSectionEditor";
import ServicesSectionEditor from "@/components/admin/sections/ServicesSectionEditor";
import StackSectionEditor from "@/components/admin/sections/StackSectionEditor";
import TeamSectionEditor from "@/components/admin/sections/TeamSectionEditor";
import { Notice } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/server/auth/session";
import { getSectionForAdmin } from "@/lib/server/sections-repo";
import { getPublishedOfferings } from "@/lib/server/services-repo";
import { SECTIONS, isSectionKey } from "@/lib/sections";

export const dynamic = "force-dynamic";

export function generateMetadata({ params }: { params: { section: string } }) {
  return { title: isSectionKey(params.section) ? SECTIONS[params.section].title : "Section" };
}

export default async function AdminSectionPage({ params }: { params: { section: string } }) {
  await requireAdmin();
  const key = params.section;
  if (!isSectionKey(key)) notFound();

  try {
    switch (key) {
      case "services": {
        const [state, offerings] = await Promise.all([getSectionForAdmin("services"), getPublishedOfferings()]);
        return <ServicesSectionEditor initial={state.content} updatedAt={state.updatedAt} offerings={offerings} />;
      }
      case "ai": {
        const state = await getSectionForAdmin("ai");
        return <AiSectionEditor initial={state.content} updatedAt={state.updatedAt} />;
      }
      case "process": {
        const state = await getSectionForAdmin("process");
        return <ProcessSectionEditor initial={state.content} updatedAt={state.updatedAt} />;
      }
      case "industries": {
        const state = await getSectionForAdmin("industries");
        return <IndustriesSectionEditor initial={state.content} updatedAt={state.updatedAt} />;
      }
      case "team": {
        const state = await getSectionForAdmin("team");
        return <TeamSectionEditor initial={state.content} updatedAt={state.updatedAt} />;
      }
      case "principles": {
        const [state, services, process, team, ai] = await Promise.all([
          getSectionForAdmin("principles"),
          getSectionForAdmin("services"),
          getSectionForAdmin("process"),
          getSectionForAdmin("team"),
          getSectionForAdmin("ai"),
        ]);
        const sources = {
          services: services.content.description,
          process: process.content.description,
          team: team.content.description,
          aiPoints: ai.content.points,
        };
        return <PrinciplesSectionEditor initial={state.content} updatedAt={state.updatedAt} sources={sources} />;
      }
      case "stack": {
        const state = await getSectionForAdmin("stack");
        return <StackSectionEditor initial={state.content} updatedAt={state.updatedAt} />;
      }
    }
  } catch (error) {
    console.error(`[admin] loading the "${key}" section failed:`, error);
    return (
      <Notice tone="error" title={`Couldn't load ${SECTIONS[key].title}`}>
        The database didn&apos;t respond. Check the connection and reload.
      </Notice>
    );
  }
}
