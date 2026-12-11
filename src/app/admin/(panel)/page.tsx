import Dashboard, { type DashboardData } from "@/components/admin/Dashboard";
import { today } from "@/data/journal";
import { BLOCK_ALL_INDEXING, NOINDEX_PREFIXES } from "@/data/seo";
import { SECTION_KEYS, SECTIONS } from "@/lib/sections";
import { indexableRoutes } from "@/lib/seo";
import { recentActivity } from "@/lib/server/activity";
import { requireAdmin } from "@/lib/server/auth/session";
import { collections } from "@/lib/server/db/collections";
import { enquiryInbox, isEmailConfigured } from "@/lib/server/email";
import { enquiryCounts, enquiryInsights, listEnquiries } from "@/lib/server/enquiries-repo";
import { describeEnvironment } from "@/lib/server/environment";
import { listPosts } from "@/lib/server/journal-repo";
import { listProjects } from "@/lib/server/projects-repo";
import { getPublishedServicePages, listServices } from "@/lib/server/services-repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

async function savedSectionKeys(): Promise<string[]> {
  const { sections } = await collections();
  return (await sections.find({}, { projection: { _id: 1 } }).toArray()).map((doc) => doc._id);
}

export default async function AdminDashboardPage() {
  const admin = await requireAdmin();

  const [environment, counts, insights, latest, services, projects, posts, saved, activity, servicePages] = await Promise.all([
    describeEnvironment(),
    enquiryCounts().catch(() => null),
    enquiryInsights().catch(() => null),
    listEnquiries("all", 5).catch(() => []),
    listServices().catch(() => null),
    listProjects().catch(() => null),
    listPosts().catch(() => null),
    savedSectionKeys().catch(() => null),
    recentActivity(8).catch(() => []),
    getPublishedServicePages(),
  ]);

  const day = today();
  // Sections with real items (stages, industries, habits…); a heading-only section isn't content data.
  const dataSections = SECTION_KEYS.filter((key) => !SECTIONS[key].headingOnly);
  const livePosts = posts?.filter((post) => post.published && post.publishedAt <= day) ?? [];
  const liveProjects = projects?.filter((project) => project.published) ?? [];

  const data: DashboardData = {
    adminName: admin.name,
    enquiries: {
      counts,
      insights,
      latest: latest.map((enquiry) => ({
        id: enquiry.id,
        name: enquiry.name,
        company: enquiry.company,
        services: enquiry.services,
        location: enquiry.visitor.location,
        status: enquiry.status,
        flagged: enquiry.flagged,
        emailFailed: !enquiry.delivery.emailed && enquiry.delivery.at !== null,
        createdAt: enquiry.createdAt,
      })),
    },
    content: {
      services: services && { total: services.length, live: services.filter((service) => service.published).length },
      projects: projects && { total: projects.length, live: liveProjects.length, featured: projects.filter((project) => project.featured).length },
      posts: posts && {
        total: posts.length,
        live: livePosts.length,
        scheduled: posts.filter((post) => post.published && post.publishedAt > day).length,
        drafts: posts.filter((post) => !post.published).length,
      },
      sections: saved && {
        total: dataSections.length,
        saved: dataSections.filter((key) => saved.includes(key)).length,
        unsaved: dataSections.filter((key) => !saved.includes(key)).map((key) => ({ key, label: SECTIONS[key].label })),
      },
    },
    systems: {
      mode: environment.mode,
      database: { label: environment.database, name: environment.databaseName, latencyMs: environment.latencyMs },
      email: { configured: isEmailConfigured(), inbox: enquiryInbox() },
      indexing: { on: !BLOCK_ALL_INDEXING && NOINDEX_PREFIXES.length === 0, sitemapUrls: indexableRoutes(liveProjects, livePosts, servicePages).length },
      healthCheck: Boolean(process.env.HEALTH_CHECK_KEY),
    },
    activity,
  };

  return <Dashboard data={data} />;
}
