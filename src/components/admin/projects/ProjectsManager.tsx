"use client";

import Image from "next/image";
import Link from "next/link";
import { useLayoutEffect, useRef, useState, useTransition } from "react";
import { Flip } from "gsap/Flip";
import ConfirmDialog from "../ConfirmDialog";
import PageHeader from "../PageHeader";
import { useToast } from "../Toaster";
import { AdminLink, Badge, GlassPanel, Notice, Switch, TimeAgo } from "../ui";
import { deleteProjectAction, reorderProjectsAction, setProjectFlagAction } from "@/app/admin/actions/projects";
import { ATTRIBUTION_LABELS, PROJECT_CATEGORY_LABELS, projectPath } from "@/data/portfolio";
import type { ProjectRecord } from "@/lib/server/projects-repo";
import { gsap, MQ, prefersReducedMotion, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") gsap.registerPlugin(Flip);

const canPreview = (src: string) => /^https:\/\//.test(src) || src.startsWith("/");

export default function ProjectsManager({ initial }: { initial: ProjectRecord[] }) {
  const { toast } = useToast();
  const [projects, setProjects] = useState(initial);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<ProjectRecord | null>(null);
  const [isPending, startTransition] = useTransition();
  const listRef = useRef<HTMLOListElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);

  // Keep in sync when the server sends fresh data (router.refresh()).
  const [lastInitial, setLastInitial] = useState(initial);
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setProjects(initial);
  }

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo("[data-project-row]", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.04, ease: "nx.expo", delay: 0.15 });
      });
    },
    { scope: listRef }
  );

  useLayoutEffect(() => {
    if (!flipState.current) return;
    Flip.from(flipState.current, { duration: prefersReducedMotion() ? 0 : 0.7, ease: "nx.expo", absolute: false });
    flipState.current = null;
  }, [projects]);

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= projects.length || isPending) return;
    const previous = projects;
    const next = [...projects];
    [next[index], next[target]] = [next[target], next[index]];
    if (listRef.current) flipState.current = Flip.getState(listRef.current.querySelectorAll("[data-project-row]"));
    setProjects(next);
    startTransition(async () => {
      const result = await reorderProjectsAction(next.map((project) => project.id));
      if (!result.ok) {
        setProjects(previous);
        toast({ tone: "error", title: "Order not saved", description: result.message });
      } else toast({ tone: "success", title: result.message ?? "Order saved" });
    });
  };

  const toggle = (project: ProjectRecord, flag: "published" | "featured", value: boolean) => {
    setPendingId(project.id);
    setProjects((current) => current.map((item) => (item.id === project.id ? { ...item, [flag]: value } : item)));
    startTransition(async () => {
      const result = await setProjectFlagAction(project.id, flag, value);
      setPendingId(null);
      if (!result.ok) {
        setProjects((current) => current.map((item) => (item.id === project.id ? { ...item, [flag]: !value } : item)));
        toast({ tone: "error", title: "Not changed", description: result.message });
      } else toast({ tone: "success", title: result.message ?? "Updated" });
    });
  };

  const confirmDelete = () => {
    const project = toDelete;
    if (!project) return;
    startTransition(async () => {
      const result = await deleteProjectAction(project.id);
      setToDelete(null);
      if (!result.ok) {
        toast({ tone: "error", title: "Not deleted", description: result.message });
        return;
      }
      setProjects((current) => current.filter((item) => item.id !== project.id));
      toast({ tone: "success", title: result.message ?? "Deleted" });
    });
  };

  const live = projects.filter((project) => project.published).length;
  const featured = projects.filter((project) => project.featured).length;

  return (
    <div>
      <PageHeader
        eyebrow="Content"
        title="Projects"
        description="Case studies on the Work page and home page. Each one has its own page at /portfolio/…"
        actions={
          <>
            <AdminLink href="/projects" external variant="secondary">
              Preview Work ↗
            </AdminLink>
            <AdminLink href="/admin/projects/new" variant="primary">
              + New project
            </AdminLink>
          </>
        }
      />

      {projects.length === 0 ? (
        <GlassPanel className="flex flex-col items-center px-6 py-16 text-center">
          <h2 className="text-[1.5rem] font-medium tracking-[-0.03em]">No projects yet</h2>
          <p className="mt-2 max-w-[48ch] text-[0.9375rem] leading-[1.6] text-ink-dim">
            The Work page and the home &ldquo;Selected work&rdquo; section stay empty until you add a case study.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-2.5">
            <AdminLink href="/admin/projects/new" variant="primary">
              Add the first project
            </AdminLink>
          </div>
        </GlassPanel>
      ) : (
        <>
          <Notice tone="info" className="mb-4">
            {live} live · {featured} featured on the home page (up to 2 show large). Use the arrows to set the order on the site.
          </Notice>
          <ol ref={listRef} className="space-y-3">
            {projects.map((project, index) => (
              <li key={project.id} data-project-row data-flip-id={project.id} className="nx-glass overflow-hidden rounded-[1.4rem]">
                <div className="flex flex-col gap-4 p-4 md:flex-row md:items-center md:gap-5">
                  <div className="flex min-w-0 items-center gap-4 md:w-[48%]">
                    <div className="flex flex-col gap-1">
                      {([-1, 1] as const).map((direction) => (
                        <button
                          key={direction}
                          type="button"
                          onClick={() => move(index, direction)}
                          disabled={isPending || (direction === -1 ? index === 0 : index === projects.length - 1)}
                          aria-label={`Move ${project.title} ${direction === -1 ? "up" : "down"}`}
                          className="flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-white/80 text-ink-dim transition-colors hover:border-line-strong hover:text-ink disabled:opacity-30"
                        >
                          {direction === -1 ? "↑" : "↓"}
                        </button>
                      ))}
                    </div>
                    <span className="w-7 text-center text-eyebrow tabular-nums text-ink-faint">{String(index + 1).padStart(2, "0")}</span>
                    <span className={cn("relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-paper-2", !project.published && "opacity-50")}>
                      {canPreview(project.cover.src) && <Image src={project.cover.src} alt="" fill unoptimized sizes="96px" className="object-cover" />}
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-[1.0625rem] font-medium tracking-[-0.02em] text-ink">{project.title}</h2>
                      <p className="truncate text-[0.8125rem] text-ink-dim">
                        {PROJECT_CATEGORY_LABELS[project.category]} · {project.year} · {ATTRIBUTION_LABELS[project.attribution]}
                      </p>
                      <p className="text-[0.75rem] text-ink-faint">
                        Updated <TimeAgo iso={project.updatedAt} />
                      </p>
                    </div>
                  </div>

                  <p className="line-clamp-2 min-w-0 flex-1 text-[0.875rem] leading-[1.55] text-ink-dim">{project.summary}</p>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 md:flex-nowrap md:justify-end md:border-0 md:pt-0">
                    <label className="flex items-center gap-2 text-[0.75rem] text-ink-dim">
                      <Switch
                        size="sm"
                        checked={project.featured}
                        disabled={pendingId === project.id}
                        label={project.featured ? `Unfeature ${project.title}` : `Feature ${project.title}`}
                        onChange={(value) => toggle(project, "featured", value)}
                      />
                      Featured
                    </label>
                    <div className="flex items-center gap-2">
                      <Badge tone={project.published ? "success" : "warning"}>{project.published ? "Live" : "Hidden"}</Badge>
                      <Switch
                        size="sm"
                        checked={project.published}
                        disabled={pendingId === project.id}
                        label={project.published ? `Hide ${project.title}` : `Publish ${project.title}`}
                        onChange={(value) => toggle(project, "published", value)}
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      {project.published && (
                        <a
                          href={projectPath(project.slug)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-full px-3 py-2 text-[0.8125rem] font-medium text-ink-dim transition-colors hover:bg-ink/5 hover:text-ink"
                        >
                          View
                        </a>
                      )}
                      <Link href={`/admin/projects/${project.id}`} className="rounded-full px-3.5 py-2 text-[0.8125rem] font-medium text-brand-deep transition-colors hover:bg-brand/10">
                        Edit
                      </Link>
                      <button
                        type="button"
                        onClick={() => setToDelete(project)}
                        aria-label={`Delete ${project.title}`}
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
        description="Its case study page stops working immediately. This can't be undone — hide it instead if you might need it again."
        confirmLabel="Delete project"
        loading={isPending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
