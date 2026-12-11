"use client";

import Link from "next/link";
import { useRef } from "react";
import PageHeader from "../PageHeader";
import { AdminLink, Badge, GlassPanel, TimeAgo } from "../ui";
import type { EnquiryRecord, EnquiryView } from "@/lib/server/enquiries-repo";
import { gsap, MQ, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const VIEWS: { id: EnquiryView; label: string }[] = [
  { id: "new", label: "New" },
  { id: "all", label: "Inbox" },
  { id: "flagged", label: "Possible spam" },
  { id: "archived", label: "Archived" },
];

const EMPTY: Record<EnquiryView, { title: string; body: string }> = {
  new: { title: "You're all caught up", body: "New enquiries from the contact form appear here the moment they're sent." },
  all: { title: "No enquiries yet", body: "When someone sends the contact form, it's saved here — even if the email doesn't arrive." },
  flagged: { title: "Nothing flagged", body: "Enquiries that tripped one spam check land here so you can decide." },
  archived: { title: "Nothing archived", body: "Archive an enquiry once it's handled to keep the inbox tidy." },
};

export default function EnquiriesInbox({
  view,
  enquiries,
  counts,
}: {
  view: EnquiryView;
  enquiries: EnquiryRecord[];
  counts: Record<EnquiryView, number>;
}) {
  const listRef = useRef<HTMLUListElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo("[data-enquiry-row]", { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.035, ease: "nx.expo", delay: 0.1 });
      });
    },
    { scope: listRef, dependencies: [view, enquiries.length] }
  );

  return (
    <div>
      <PageHeader
        eyebrow="Leads"
        title="Enquiries"
        description="Every contact-form enquiry, saved here first — so a lead is never lost, even if its email doesn't arrive. Deleted automatically after 24 months."
        actions={
          <AdminLink href="/contact" external variant="secondary">
            View contact form ↗
          </AdminLink>
        }
      />

      <nav aria-label="Enquiry folders" className="mb-5 flex flex-wrap gap-2">
        {VIEWS.map((item) => {
          const active = item.id === view;
          return (
            <Link
              key={item.id}
              href={item.id === "new" ? "/admin/enquiries" : `/admin/enquiries?view=${item.id}`}
              aria-current={active ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-[0.875rem] font-medium transition-all duration-300",
                active ? "border-brand-deep bg-brand-deep text-white shadow-[0_10px_24px_-14px_rgba(181,18,27,0.8)]" : "border-line bg-white/80 text-ink-dim hover:border-line-strong hover:text-ink"
              )}
            >
              {item.label}
              <span className={cn("rounded-full px-2 py-0.5 text-[0.75rem] tabular-nums", active ? "bg-white/20" : "bg-ink/[0.06]")}>{counts[item.id]}</span>
            </Link>
          );
        })}
      </nav>

      {enquiries.length === 0 ? (
        <GlassPanel className="px-6 py-16 text-center">
          <h2 className="text-[1.375rem] font-medium tracking-[-0.03em]">{EMPTY[view].title}</h2>
          <p className="mx-auto mt-2 max-w-[46ch] text-[0.9375rem] leading-[1.6] text-ink-dim">{EMPTY[view].body}</p>
        </GlassPanel>
      ) : (
        <ul ref={listRef} className="space-y-2.5">
          {enquiries.map((enquiry) => {
            const unread = enquiry.status === "new";
            return (
              <li key={enquiry.id} data-enquiry-row>
                <Link
                  href={`/admin/enquiries/${enquiry.id}`}
                  className={cn(
                    "nx-glass group flex flex-col gap-3 rounded-[1.3rem] p-4 transition-shadow duration-300 hover:shadow-[0_24px_60px_-34px_rgba(181,18,27,0.55)] md:flex-row md:items-center md:gap-5 md:p-5",
                    unread && "ring-1 ring-brand/25"
                  )}
                >
                  <div className="flex min-w-0 items-center gap-3.5 md:w-[34%]">
                    <span aria-hidden="true" className={cn("h-2.5 w-2.5 shrink-0 rounded-full", unread ? "bg-brand" : "bg-transparent")} />
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-sweep text-[0.8125rem] font-semibold text-white">
                      {enquiry.name
                        .split(/\s+/)
                        .map((part) => part[0])
                        .slice(0, 2)
                        .join("")
                        .toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className={cn("truncate text-[1rem] tracking-[-0.01em] text-ink", unread ? "font-semibold" : "font-medium")}>
                        {enquiry.name}
                        {enquiry.company && <span className="font-normal text-ink-dim"> · {enquiry.company}</span>}
                      </p>
                      <p className="truncate text-[0.8125rem] text-ink-faint">{enquiry.email}</p>
                    </div>
                  </div>

                  <p className="line-clamp-2 min-w-0 flex-1 text-[0.875rem] leading-[1.55] text-ink-dim">{enquiry.message}</p>

                  <div className="flex flex-wrap items-center gap-2 md:w-[24%] md:justify-end">
                    {enquiry.flagged && <Badge tone="warning">Possible spam</Badge>}
                    {!enquiry.delivery.emailed && <Badge tone="danger">Email not sent</Badge>}
                    <span className="text-[0.8125rem] text-ink-faint">
                      <TimeAgo iso={enquiry.createdAt} />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
