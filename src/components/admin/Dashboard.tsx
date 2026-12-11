"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import CountUp from "@/components/motion/CountUp";
import PageHeader from "./PageHeader";
import { AdminLink, Badge, GlassPanel, StatusDot, TimeAgo } from "./ui";
import type { ActivityRecord } from "@/lib/server/activity";
import type { EnquiryInsights, EnquiryView } from "@/lib/server/enquiries-repo";
import { gsap, MQ, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

type Tone = "success" | "warning" | "danger" | "brand" | "neutral";

export interface DashboardData {
  adminName: string;
  enquiries: {
    counts: Record<EnquiryView, number> | null;
    insights: EnquiryInsights | null;
    latest: {
      id: string;
      name: string;
      company: string;
      services: string[];
      location: string;
      status: "new" | "read" | "archived";
      flagged: boolean;
      emailFailed: boolean;
      createdAt: string;
    }[];
  };
  /** null = that part of the database couldn't be read. */
  content: {
    services: { total: number; live: number } | null;
    projects: { total: number; live: number; featured: number } | null;
    posts: { total: number; live: number; scheduled: number; drafts: number } | null;
    sections: { total: number; saved: number; unsaved: { key: string; label: string }[] } | null;
  };
  systems: {
    mode: "Local" | "Production";
    database: { label: string; name: string; latencyMs: number | null };
    email: { configured: boolean; inbox: string | null };
    indexing: { on: boolean; sitemapUrls: number };
    healthCheck: boolean;
  };
  activity: ActivityRecord[];
}

function greeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const pad = (value: number) => String(value).padStart(2, "0");
const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

const DOT: Record<Tone, string> = {
  success: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-red-500",
  brand: "bg-brand",
  neutral: "bg-ink/25",
};

function Dot({ tone }: { tone: Tone }) {
  return <span aria-hidden="true" className={cn("inline-block h-2 w-2 shrink-0 rounded-full", DOT[tone])} />;
}

function PanelTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h2 className="text-[1.125rem] font-medium tracking-[-0.02em]">{children}</h2>
      {action}
    </div>
  );
}

function StatCard({ label, value, note, href, highlight = false }: { label: string; value: number | null; note: string; href: string; highlight?: boolean }) {
  return (
    <Link
      href={href}
      data-dash-card
      className={cn(
        "nx-glass group block rounded-[1.4rem] p-6 transition-transform duration-500 ease-out-expo hover:-translate-y-0.5",
        highlight && "ring-2 ring-brand/40"
      )}
    >
      <p className="flex items-center justify-between text-eyebrow uppercase text-ink-faint">
        {label}
        {highlight && <StatusDot tone="success" />}
      </p>
      {value === null ? (
        <span className="mt-3 block text-[clamp(2.5rem,4vw,3.5rem)] font-medium leading-none tracking-[-0.05em] text-ink-faint">—</span>
      ) : (
        <CountUp
          value={value}
          pad={2}
          className={cn("mt-3 block text-[clamp(2.5rem,4vw,3.5rem)] font-medium leading-none tracking-[-0.05em] tabular-nums", highlight ? "text-brand-deep" : "text-ink")}
        />
      )}
      <p className="mt-2 flex items-center justify-between text-[0.8125rem] text-ink-dim">
        {note}
        <span aria-hidden="true" className="text-ink-faint transition-transform duration-500 ease-out-expo group-hover:translate-x-1">
          →
        </span>
      </p>
    </Link>
  );
}

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();

export default function Dashboard({ data }: { data: DashboardData }) {
  const ref = useRef<HTMLDivElement>(null);
  // Time-of-day greeting is resolved in the browser to match the admin's clock.
  const [hello, setHello] = useState("Welcome back");
  useEffect(() => setHello(greeting(new Date().getHours())), []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo("[data-dash-card]", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.06, ease: "nx.expo", delay: 0.2 });
      });
    },
    { scope: ref }
  );

  const { enquiries, content, systems } = data;
  const newCount = enquiries.counts?.new ?? 0;
  const firstName = data.adminName.split(/\s+/)[0];
  const databaseUp = systems.database.latencyMs !== null;
  const lastDelivery = enquiries.insights?.lastDelivery ?? null;

  /* ---------- What needs attention, most urgent first ---------- */
  const attention: { tone: Tone; text: ReactNode; href?: string }[] = [];
  if (!databaseUp) attention.push({ tone: "danger", text: "The database isn't responding — the site can't show or save content until it's back." });
  if (!systems.email.configured) attention.push({ tone: "danger", text: "Email isn't set up. Enquiries are still saved here, but nobody is emailed about them." });
  if ((enquiries.insights?.failedEmails ?? 0) > 0) {
    attention.push({ tone: "danger", text: `${plural(enquiries.insights!.failedEmails, "enquiry", "enquiries")} didn't reach the inbox by email — read them here.`, href: "/admin/enquiries" });
  }
  if (newCount > 0) attention.push({ tone: "brand", text: `${plural(newCount, "new enquiry", "new enquiries")} waiting to be read.`, href: "/admin/enquiries" });
  if ((enquiries.counts?.flagged ?? 0) > 0) {
    attention.push({ tone: "warning", text: `${plural(enquiries.counts!.flagged, "enquiry", "enquiries")} flagged as possible spam — check before replying.`, href: "/admin/enquiries?view=flagged" });
  }
  if (!systems.indexing.on) attention.push({ tone: "warning", text: "Search engines are blocked from indexing the site." });
  if (content.sections && content.sections.unsaved.length > 0) {
    const names = content.sections.unsaved.map((section) => section.label);
    attention.push({
      tone: "neutral",
      text: `${plural(names.length, "content section")} not in the database yet: ${names.join(", ")}. Open and save to store it.`,
      href: `/admin/sections/${content.sections.unsaved[0].key}`,
    });
  }
  if (content.posts && content.posts.drafts > 0) attention.push({ tone: "neutral", text: `${plural(content.posts.drafts, "article draft")} not published yet.`, href: "/admin/journal" });
  if (content.posts && content.posts.scheduled > 0) attention.push({ tone: "neutral", text: `${plural(content.posts.scheduled, "article")} scheduled to go live.`, href: "/admin/journal" });
  if (content.projects && content.projects.total > content.projects.live) {
    attention.push({ tone: "neutral", text: `${plural(content.projects.total - content.projects.live, "project")} hidden from the Work page.`, href: "/admin/projects" });
  }
  if (content.services && content.services.total > content.services.live) {
    attention.push({ tone: "neutral", text: `${plural(content.services.total - content.services.live, "service")} hidden from the site.`, href: "/admin/services" });
  }

  const contentTiles = [
    { label: "Services", href: "/admin/services", value: content.services && `${pad(content.services.live)} / ${pad(content.services.total)}`, note: "live on the site" },
    {
      label: "Projects",
      href: "/admin/projects",
      value: content.projects && `${pad(content.projects.live)} / ${pad(content.projects.total)}`,
      note: content.projects ? `live · ${content.projects.featured} featured` : "",
    },
    {
      label: "Journal",
      href: "/admin/journal",
      value: content.posts && pad(content.posts.live),
      note: content.posts ? `live · ${content.posts.scheduled} scheduled · ${content.posts.drafts} drafts` : "",
    },
    {
      label: "Content sections",
      href: `/admin/sections/${content.sections?.unsaved[0]?.key ?? "team"}`,
      value: content.sections && `${pad(content.sections.saved)} / ${pad(content.sections.total)}`,
      note: "in the database",
    },
  ];

  const systemRows: { name: string; path?: string; tone: Tone; status: string; detail: ReactNode }[] = [
    {
      name: "Database",
      tone: databaseUp ? "success" : "danger",
      status: databaseUp ? "Connected" : "Unreachable",
      detail: (
        <>
          {systems.database.label} · <span className="font-mono">{systems.database.name}</span>
          {databaseUp && <> · {systems.database.latencyMs} ms</>}
        </>
      ),
    },
    {
      name: "Email (SMTP)",
      tone: !systems.email.configured ? "danger" : lastDelivery && !lastDelivery.emailed ? "warning" : "success",
      status: !systems.email.configured ? "Not set up" : lastDelivery && !lastDelivery.emailed ? "Last send failed" : "Working",
      detail: systems.email.configured ? (
        <>
          Enquiries go to {systems.email.inbox ?? "the SMTP mailbox"}
          {lastDelivery && (
            <>
              {" "}
              · last {lastDelivery.emailed ? "sent" : "attempt"} <TimeAgo iso={lastDelivery.at} />
            </>
          )}
        </>
      ) : (
        "Add the SMTP settings to the server environment."
      ),
    },
    {
      name: "Contact form",
      path: "/api/contact",
      tone: databaseUp ? "success" : "danger",
      status: databaseUp ? "Receiving" : "Can't save",
      detail: enquiries.insights?.lastReceivedAt ? (
        <>
          Last enquiry <TimeAgo iso={enquiries.insights.lastReceivedAt} /> · {enquiries.insights.last30Days} in 30 days
        </>
      ) : (
        "No enquiries received yet."
      ),
    },
    {
      name: "Search & AI",
      path: "/sitemap.xml · /robots.txt · /llms.txt",
      tone: systems.indexing.on ? "success" : "warning",
      status: systems.indexing.on ? "Indexing on" : "Indexing off",
      detail: `${systems.indexing.sitemapUrls} pages in the sitemap${systems.mode === "Production" ? " · IndexNow pings on deploy" : ""}`,
    },
    {
      name: "Health check",
      path: "/api/health",
      tone: systems.healthCheck ? "success" : "neutral",
      status: systems.healthCheck ? "Protected" : "Off",
      detail: systems.healthCheck ? "Answers only with the secret key; 404 for everyone else." : "No key set, so it always returns 404.",
    },
  ];

  return (
    <div ref={ref}>
      <PageHeader
        eyebrow="Dashboard"
        title={`${hello}, ${firstName}.`}
        description={
          newCount > 0 ? `You have ${plural(newCount, "new enquiry", "new enquiries")}. Everything else you change here goes live the moment you save.` : "Everything you change here goes live on the site the moment you save."
        }
        actions={
          <>
            <AdminLink href="/" external variant="secondary">
              View site ↗
            </AdminLink>
            <AdminLink href="/admin/enquiries" variant="primary">
              {newCount > 0 ? `Read ${plural(newCount, "new enquiry", "new enquiries")}` : "Enquiries inbox"}
            </AdminLink>
          </>
        }
      />

      {/* ---------- Headline numbers ---------- */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="New enquiries" value={enquiries.counts?.new ?? null} note="waiting to be read" href="/admin/enquiries" highlight={newCount > 0} />
        <StatCard label="Last 30 days" value={enquiries.insights?.last30Days ?? null} note="enquiries received" href="/admin/enquiries" />
        <StatCard label="Live projects" value={content.projects?.live ?? null} note="case studies on Work" href="/admin/projects" />
        <StatCard label="Live articles" value={content.posts?.live ?? null} note="on the Journal" href="/admin/journal" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        {/* ---------- Latest enquiries ---------- */}
        <GlassPanel className="p-6 lg:col-span-7">
          <div data-dash-card>
            <PanelTitle
              action={
                <AdminLink href="/admin/enquiries" variant="ghost" size="sm">
                  Open inbox →
                </AdminLink>
              }
            >
              Latest enquiries
            </PanelTitle>
            {enquiries.latest.length === 0 ? (
              <p className="mt-6 text-[0.9375rem] leading-[1.6] text-ink-dim">No enquiries yet. They appear here the moment someone sends the contact form.</p>
            ) : (
              <ul className="mt-4 divide-y divide-line">
                {enquiries.latest.map((enquiry) => (
                  <li key={enquiry.id}>
                    <Link href={`/admin/enquiries/${enquiry.id}`} className="group -mx-2 flex items-center gap-4 rounded-xl px-2 py-3.5 transition-colors hover:bg-white/60">
                      <span
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[0.8125rem] font-semibold",
                          enquiry.status === "new" ? "bg-brand-sweep text-white" : "bg-ink/[0.06] text-ink-dim"
                        )}
                      >
                        {initials(enquiry.name)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2">
                          <span className={cn("truncate text-[0.9375rem] text-ink", enquiry.status === "new" && "font-semibold")}>{enquiry.name}</span>
                          {enquiry.company && <span className="truncate text-[0.8125rem] text-ink-faint">· {enquiry.company}</span>}
                        </p>
                        <p className="truncate text-[0.8125rem] text-ink-dim">
                          {enquiry.services.length ? enquiry.services.join(", ") : "General enquiry"}
                          {enquiry.location && <span className="text-ink-faint"> · {enquiry.location}</span>}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <span className="text-[0.75rem] text-ink-faint">
                          <TimeAgo iso={enquiry.createdAt} />
                        </span>
                        <span className="flex gap-1">
                          {enquiry.status === "new" && <Badge tone="brand">New</Badge>}
                          {enquiry.flagged && <Badge tone="warning">Spam?</Badge>}
                          {enquiry.emailFailed && <Badge tone="danger">Email failed</Badge>}
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </GlassPanel>

        {/* ---------- Needs attention ---------- */}
        <GlassPanel className="p-6 lg:col-span-5">
          <div data-dash-card>
            <PanelTitle>Needs attention</PanelTitle>
            {attention.length === 0 ? (
              <p className="mt-5 flex items-center gap-2.5 text-[0.9375rem] text-ink-dim">
                <Dot tone="success" /> All clear — nothing needs you right now.
              </p>
            ) : (
              <ul className="mt-4 space-y-1">
                {attention.map((item, index) => {
                  const body = (
                    <>
                      <span className="mt-[0.45rem]">
                        <Dot tone={item.tone} />
                      </span>
                      <span className={cn("flex-1 text-[0.875rem] leading-[1.55]", item.tone === "danger" ? "text-red-700" : item.tone === "neutral" ? "text-ink-dim" : "text-ink")}>{item.text}</span>
                      {item.href && (
                        <span aria-hidden="true" className="text-ink-faint transition-transform duration-300 group-hover:translate-x-0.5">
                          →
                        </span>
                      )}
                    </>
                  );
                  return (
                    <li key={index}>
                      {item.href ? (
                        <Link href={item.href} className="group -mx-2 flex items-start gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-white/60">
                          {body}
                        </Link>
                      ) : (
                        <div className="-mx-2 flex items-start gap-3 px-2 py-2">{body}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </GlassPanel>

        {/* ---------- Content ---------- */}
        <GlassPanel className="p-6 lg:col-span-7">
          <div data-dash-card>
            <PanelTitle>Site content</PanelTitle>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {contentTiles.map((tile) => (
                <Link key={tile.label} href={tile.href} className="group rounded-2xl border border-line bg-white/70 p-4 transition-colors hover:border-line-strong hover:bg-white">
                  <p className="flex items-center justify-between text-eyebrow uppercase text-ink-faint">
                    {tile.label}
                    <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-0.5">
                      →
                    </span>
                  </p>
                  <p className="mt-2 text-[1.75rem] font-medium leading-none tracking-[-0.04em] text-ink tabular-nums">{tile.value ?? "—"}</p>
                  <p className="mt-1.5 text-[0.8125rem] text-ink-dim">{tile.value ? tile.note : "Couldn't read from the database"}</p>
                </Link>
              ))}
            </div>
          </div>
        </GlassPanel>

        {/* ---------- Systems & APIs ---------- */}
        <GlassPanel className="p-6 lg:col-span-5">
          <div data-dash-card>
            <PanelTitle action={<Badge tone={systems.mode === "Production" ? "success" : "brand"}>{systems.mode}</Badge>}>Systems &amp; APIs</PanelTitle>
            <ul className="mt-4 divide-y divide-line">
              {systemRows.map((row) => (
                <li key={row.name} className="py-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="min-w-0 text-[0.9375rem] font-medium text-ink">
                      {row.name}
                      {row.path && <span className="ml-2 font-mono text-[0.6875rem] font-normal text-ink-faint">{row.path}</span>}
                    </p>
                    <span className="flex shrink-0 items-center gap-2 text-[0.8125rem] font-medium text-ink">
                      <Dot tone={row.tone} />
                      {row.status}
                    </span>
                  </div>
                  <p className="mt-1 text-[0.8125rem] text-ink-dim">{row.detail}</p>
                </li>
              ))}
            </ul>
          </div>
        </GlassPanel>

        {/* ---------- Activity ---------- */}
        <GlassPanel className="p-6 lg:col-span-12">
          <div data-dash-card>
            <PanelTitle>Recent activity</PanelTitle>
            {data.activity.length === 0 ? (
              <p className="mt-4 text-[0.875rem] text-ink-dim">Nothing yet.</p>
            ) : (
              <ol className="mt-5 grid gap-x-10 gap-y-4 md:grid-cols-2">
                {data.activity.map((item) => (
                  <li key={item.id} className="relative border-l border-line pl-5">
                    <span aria-hidden="true" className="absolute -left-[0.28rem] top-1.5 h-2 w-2 rounded-full bg-brand ring-4 ring-white" />
                    <p className="text-[0.875rem] text-ink">
                      {item.action}
                      {item.target && <span className="text-ink-dim"> — {item.target}</span>}
                    </p>
                    <p className="mt-0.5 text-[0.75rem] text-ink-faint">
                      {item.adminEmail} · <TimeAgo iso={item.at} />
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </GlassPanel>
      </div>
    </div>
  );
}
