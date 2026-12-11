"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import ConfirmDialog from "../ConfirmDialog";
import PageHeader from "../PageHeader";
import { useToast } from "../Toaster";
import { AdminButton, Badge, GlassPanel, Notice, TimeAgo } from "../ui";
import { deleteEnquiryAction, setEnquiryStatusAction } from "@/app/admin/actions/enquiries";
import type { EnquiryRecord } from "@/lib/server/enquiries-repo";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 border-b border-line py-3 last:border-0 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-[0.8125rem] text-ink-faint">{label}</dt>
      <dd className="min-w-0 break-words text-[0.9375rem] text-ink">{children}</dd>
    </div>
  );
}

export default function EnquiryDetail({ enquiry }: { enquiry: EnquiryRecord }) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const received = new Date(enquiry.createdAt).toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "full", timeStyle: "short" });
  const replyHref = `mailto:${encodeURIComponent(enquiry.email)}?subject=${encodeURIComponent(
    `Re: Your enquiry to Hexalinks${enquiry.company ? ` — ${enquiry.company}` : ""}`
  )}&body=${encodeURIComponent(`Hi ${enquiry.name.split(/\s+/)[0]},\n\nThanks for getting in touch with Hexalinks.\n\n\n\n—\n> ${enquiry.message.split("\n").join("\n> ")}`)}`;

  const run = (action: () => Promise<{ ok: boolean; message?: string }>, after?: () => void) =>
    startTransition(async () => {
      const result = await action();
      toast(result.ok ? { tone: "success", title: result.message ?? "Done" } : { tone: "error", title: "Not changed", description: result.message });
      if (result.ok) {
        after?.();
        router.refresh();
      }
    });

  return (
    <div>
      <PageHeader
        eyebrow="Enquiry"
        title={enquiry.name}
        description={`${enquiry.company ? `${enquiry.company} · ` : ""}Received ${received} (ET)`}
        actions={
          <Link href="/admin/enquiries?view=all" className="nx-underline self-center text-[0.875rem] text-ink-dim hover:text-ink">
            ← All enquiries
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <div className="space-y-5">
          {enquiry.flagged && (
            <Notice tone="warning" title="Possible spam">
              One spam check fired — a hidden field was filled (often browser autofill) or the form was sent unusually fast. It was still delivered so you can decide.
            </Notice>
          )}
          {!enquiry.delivery.emailed && (
            <Notice tone="error" title="The email to your inbox didn't send">
              This enquiry is safe here, but it never reached your inbox{enquiry.delivery.error ? ` (${enquiry.delivery.error})` : ""}. Reply from this page.
            </Notice>
          )}

          <GlassPanel className="p-5 md:p-7">
            <p className="text-eyebrow uppercase text-ink-faint">Project</p>
            <p className="mt-4 whitespace-pre-wrap text-[1.0625rem] leading-[1.75] text-ink">{enquiry.message}</p>
          </GlassPanel>

          <GlassPanel className="p-5 md:p-7">
            <p className="text-eyebrow uppercase text-ink-faint">Details</p>
            <dl className="mt-3">
              <Row label="Email">
                <a href={`mailto:${enquiry.email}`} className="nx-underline text-brand-deep">
                  {enquiry.email}
                </a>
              </Row>
              {enquiry.phone && (
                <Row label="Phone">
                  <a href={`tel:${enquiry.phone.replace(/[^\d+]/g, "")}`} className="nx-underline text-brand-deep">
                    {enquiry.phone}
                  </a>
                </Row>
              )}
              {enquiry.company && <Row label="Company">{enquiry.company}</Row>}
              {enquiry.services.length > 0 && (
                <Row label="Services">
                  <span className="flex flex-wrap gap-1.5">
                    {enquiry.services.map((service) => (
                      <span key={service} className="rounded-full border border-line bg-white/80 px-2.5 py-0.5 text-[0.8125rem] text-ink-dim">
                        {service}
                      </span>
                    ))}
                  </span>
                </Row>
              )}
              {enquiry.budget && <Row label="Budget">{enquiry.budget}</Row>}
            </dl>
          </GlassPanel>
        </div>

        <div className="space-y-4 lg:sticky lg:top-8 lg:self-start">
          <GlassPanel className="space-y-2.5 p-5">
            <a href={replyHref} className="nx-cta nx-cta--solid w-full justify-center">
              <span>Reply by email</span>
              <span className="nx-arrow" aria-hidden="true">
                ↗
              </span>
            </a>
            <div className="grid grid-cols-2 gap-2">
              {enquiry.status === "archived" ? (
                <AdminButton variant="secondary" size="sm" disabled={isPending} onClick={() => run(() => setEnquiryStatusAction(enquiry.id, "read"))}>
                  Move to inbox
                </AdminButton>
              ) : (
                <AdminButton
                  variant="secondary"
                  size="sm"
                  disabled={isPending}
                  onClick={() => run(() => setEnquiryStatusAction(enquiry.id, "archived"), () => router.push("/admin/enquiries?view=all"))}
                >
                  Archive
                </AdminButton>
              )}
              <AdminButton variant="secondary" size="sm" disabled={isPending} onClick={() => run(() => setEnquiryStatusAction(enquiry.id, "new"), () => router.push("/admin/enquiries"))}>
                Mark unread
              </AdminButton>
            </div>
            <AdminButton variant="ghost" size="sm" className="w-full text-red-600 hover:bg-red-50" disabled={isPending} onClick={() => setConfirmDelete(true)}>
              Delete enquiry
            </AdminButton>
          </GlassPanel>

          <GlassPanel className="p-5">
            <p className="text-eyebrow uppercase text-ink-faint">Visitor</p>
            <dl className="mt-3 space-y-3 text-[0.875rem]">
              {[
                { term: "Their local time", detail: enquiry.visitor.localTime },
                { term: "Time zone", detail: enquiry.visitor.timeZone },
                { term: "Location", detail: enquiry.visitor.location },
                { term: "IP address", detail: enquiry.visitor.ip },
              ].map((item) => (
                <div key={item.term}>
                  <dt className="text-[0.75rem] text-ink-faint">{item.term}</dt>
                  <dd className="break-words text-ink">{item.detail}</dd>
                </div>
              ))}
            </dl>
          </GlassPanel>

          <GlassPanel className="space-y-2 p-5 text-[0.8125rem] text-ink-dim">
            <p className="text-eyebrow uppercase text-ink-faint">Status</p>
            <p className="flex flex-wrap items-center gap-2">
              <Badge tone={enquiry.status === "archived" ? "neutral" : "brand"}>{enquiry.status === "archived" ? "Archived" : "In inbox"}</Badge>
              <Badge tone={enquiry.delivery.emailed ? "success" : "danger"}>{enquiry.delivery.emailed ? "Emailed to inbox" : "Email not sent"}</Badge>
            </p>
            <p>
              Received <TimeAgo iso={enquiry.createdAt} />
              {enquiry.readAt ? (
                <>
                  {" "}
                  · opened <TimeAgo iso={enquiry.readAt} />
                </>
              ) : null}
              .
            </p>
          </GlassPanel>
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete the enquiry from ${enquiry.name}?`}
        description="It's removed from the admin panel for good. The copy in your email inbox (if it arrived) isn't affected."
        confirmLabel="Delete enquiry"
        loading={isPending}
        onConfirm={() =>
          startTransition(async () => {
            const result = await deleteEnquiryAction(enquiry.id);
            setConfirmDelete(false);
            toast(result.ok ? { tone: "success", title: result.message ?? "Deleted" } : { tone: "error", title: "Not deleted", description: result.message });
            if (result.ok) router.push("/admin/enquiries?view=all");
          })
        }
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
