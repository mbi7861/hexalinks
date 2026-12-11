"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, useTransition } from "react";
import { Flip } from "gsap/Flip";
import ServiceGlyph from "@/components/home/ServiceGlyph";
import ConfirmDialog from "./ConfirmDialog";
import PageHeader from "./PageHeader";
import { useToast } from "./Toaster";
import { AdminLink, Badge, GlassPanel, Notice, Switch, TimeAgo } from "./ui";
import {
  deleteServiceAction,
  reorderServicesAction,
  setServicePublishedAction,
} from "@/app/admin/actions/services";
import type { ServiceRecord } from "@/lib/server/services-repo";
import { gsap, MQ, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") gsap.registerPlugin(Flip);

export default function ServicesManager({ initial }: { initial: ServiceRecord[] }) {
  const { toast } = useToast();
  const [services, setServices] = useState(initial);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<ServiceRecord | null>(null);
  const [isPending, startTransition] = useTransition();
  const listRef = useRef<HTMLOListElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);

  // Keep in sync when the server sends fresh data (router.refresh()).
  const [lastInitial, setLastInitial] = useState(initial);
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setServices(initial);
  }

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo("[data-service-row]", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.05, ease: "nx.expo", delay: 0.2 });
      });
    },
    { scope: listRef }
  );

  // Animate rows from their old positions to their new ones.
  useLayoutEffect(() => {
    if (!flipState.current) return;
    Flip.from(flipState.current, { duration: prefersReducedMotion() ? 0 : 0.7, ease: "nx.expo", absolute: false });
    flipState.current = null;
  }, [services]);

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= services.length || isPending) return;

    const previous = services;
    const next = [...services];
    [next[index], next[target]] = [next[target], next[index]];

    if (listRef.current) flipState.current = Flip.getState(listRef.current.querySelectorAll("[data-service-row]"));
    setServices(next);

    startTransition(async () => {
      const result = await reorderServicesAction(next.map((service) => service.id));
      if (!result.ok) {
        setServices(previous);
        toast({ tone: "error", title: "Order not saved", description: result.message });
      } else {
        toast({ tone: "success", title: result.message ?? "Order saved" });
      }
    });
  };

  const togglePublished = (service: ServiceRecord, published: boolean) => {
    setPendingId(service.id);
    setServices((current) => current.map((item) => (item.id === service.id ? { ...item, published } : item)));
    startTransition(async () => {
      const result = await setServicePublishedAction(service.id, published);
      setPendingId(null);
      if (!result.ok) {
        setServices((current) => current.map((item) => (item.id === service.id ? { ...item, published: !published } : item)));
        toast({ tone: "error", title: "Visibility not changed", description: result.message });
      } else {
        toast({ tone: "success", title: result.message ?? "Updated" });
      }
    });
  };

  const confirmDelete = () => {
    const service = toDelete;
    if (!service) return;
    startTransition(async () => {
      const result = await deleteServiceAction(service.id);
      if (!result.ok) {
        toast({ tone: "error", title: "Not deleted", description: result.message });
        setToDelete(null);
        return;
      }
      const row = listRef.current?.querySelector(`[data-row-id="${service.id}"]`);
      const finish = () => {
        setServices((current) => current.filter((item) => item.id !== service.id));
        setToDelete(null);
        toast({ tone: "success", title: result.message ?? "Deleted" });
      };
      if (row && !prefersReducedMotion()) {
        gsap.to(row, { height: 0, opacity: 0, marginBottom: 0, paddingTop: 0, paddingBottom: 0, duration: 0.45, ease: "power3.inOut", onComplete: finish });
      } else {
        finish();
      }
    });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Content"
        title="Services"
        description="The “What we do” cards on the home page and the Services page. Reorder, hide or edit them — changes go live when you save."
        actions={
          <>
            <AdminLink href="/admin/sections/services" variant="secondary">
              Edit heading
            </AdminLink>
            <AdminLink href="/services" external variant="secondary">
              Preview page ↗
            </AdminLink>
            <AdminLink href="/admin/services/new" variant="primary">
              + New service
            </AdminLink>
          </>
        }
      />

      {services.length === 0 ? (
        <GlassPanel className="flex flex-col items-center px-6 py-16 text-center">
          <div className="flex gap-3 text-brand">
            {(["neural", "browser", "database"] as const).map((glyph) => (
              <span key={glyph} className="rounded-2xl border border-line bg-white/80 p-3">
                <ServiceGlyph glyph={glyph} />
              </span>
            ))}
          </div>
          <h2 className="mt-8 text-[1.5rem] font-medium tracking-[-0.03em]">No services yet</h2>
          <p className="mt-2 max-w-[48ch] text-[0.9375rem] leading-[1.6] text-ink-dim">
            The service cards on the home and Services pages stay empty until you add one.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-2.5">
            <AdminLink href="/admin/services/new" variant="primary">
              Add the first service
            </AdminLink>
          </div>
        </GlassPanel>
      ) : (
        <>
          <Notice tone="info" className="mb-4">
            Use the arrows to change the order on the site. Hidden services stay saved but don&apos;t appear publicly.
          </Notice>
          <ol ref={listRef} className="space-y-3">
            {services.map((service, index) => (
              <li
                key={service.id}
                data-service-row
                data-row-id={service.id}
                data-flip-id={service.id}
                className="nx-glass overflow-hidden rounded-[1.4rem]"
              >
                <div className="flex flex-col gap-4 p-4 md:flex-row md:items-center md:gap-5 md:p-5">
                  <div className="flex items-center gap-4 md:w-[45%]">
                    <div className="flex flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => move(index, -1)}
                        disabled={index === 0 || isPending}
                        aria-label={`Move ${service.title} up`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-white/80 text-ink-dim transition-colors hover:border-line-strong hover:text-ink disabled:opacity-30"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => move(index, 1)}
                        disabled={index === services.length - 1 || isPending}
                        aria-label={`Move ${service.title} down`}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-white/80 text-ink-dim transition-colors hover:border-line-strong hover:text-ink disabled:opacity-30"
                      >
                        ↓
                      </button>
                    </div>
                    <span className="w-7 text-center text-eyebrow tabular-nums text-ink-faint">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={cn(
                        "flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-line bg-white",
                        service.published ? "text-brand" : "text-ink-faint"
                      )}
                    >
                      <ServiceGlyph glyph={service.glyph} />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-[1.0625rem] font-medium tracking-[-0.02em] text-ink">{service.title}</h2>
                      <p className="text-[0.75rem] text-ink-faint">
                        Updated <TimeAgo iso={service.updatedAt} /> by {service.updatedBy}
                      </p>
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-[0.875rem] leading-[1.55] text-ink-dim">{service.description}</p>
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {service.tags.slice(0, 4).map((tag) => (
                        <li key={tag} className="rounded-full border border-line bg-white/80 px-2 py-0.5 text-[0.6875rem] text-ink-dim">
                          {tag}
                        </li>
                      ))}
                      {service.tags.length > 4 && (
                        <li className="px-1 text-[0.6875rem] text-ink-faint">+{service.tags.length - 4}</li>
                      )}
                    </ul>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-line pt-3 md:justify-end md:border-0 md:pt-0">
                    <div className="flex items-center gap-2.5">
                      <Badge tone={service.published ? "success" : "warning"}>{service.published ? "Live" : "Hidden"}</Badge>
                      <Switch
                        size="sm"
                        checked={service.published}
                        disabled={pendingId === service.id}
                        label={service.published ? `Hide ${service.title}` : `Publish ${service.title}`}
                        onChange={(next) => togglePublished(service, next)}
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      <Link
                        href={`/admin/services/${service.id}`}
                        className="rounded-full px-3.5 py-2 text-[0.8125rem] font-medium text-brand-deep transition-colors hover:bg-brand/10"
                      >
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setToDelete(service)}
                        aria-label={`Delete ${service.title}`}
                        className="rounded-full px-3 py-2 text-[0.8125rem] font-medium text-ink-faint transition-colors hover:bg-red-50 hover:text-red-600"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title={`Delete “${toDelete?.title ?? ""}”?`}
        description="It will be removed from the site immediately. This can't be undone — hide it instead if you might need it again."
        confirmLabel="Delete service"
        loading={isPending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
