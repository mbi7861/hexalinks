"use client";

import Link from "next/link";
import { useMemo, useRef, useState, useTransition } from "react";
import PostCover from "@/components/blog/PostCover";
import ConfirmDialog from "../ConfirmDialog";
import PageHeader from "../PageHeader";
import { useToast } from "../Toaster";
import { AdminLink, Badge, GlassPanel, Switch, TimeAgo } from "../ui";
import { deletePostAction, setPostFlagAction } from "@/app/admin/actions/journal";
import { formatPostDate, postPath, today } from "@/data/journal";
import type { PostListItem } from "@/lib/server/journal-repo";
import { gsap, MQ, useGSAP } from "@/lib/gsap";
import { cn } from "@/lib/utils";

const PAGE = 20;

type View = "all" | "live" | "scheduled" | "drafts";

const statusOf = (post: Pick<PostListItem, "published" | "publishedAt">, day: string) =>
  !post.published ? "drafts" : post.publishedAt > day ? "scheduled" : "live";

const STATUS = {
  live: { label: "Live", tone: "success" },
  scheduled: { label: "Scheduled", tone: "brand" },
  drafts: { label: "Draft", tone: "warning" },
} as const;

export default function JournalManager({ initial }: { initial: PostListItem[] }) {
  const { toast } = useToast();
  const [posts, setPosts] = useState(initial);
  const [view, setView] = useState<View>("all");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<PostListItem | null>(null);
  const [isPending, startTransition] = useTransition();
  const listRef = useRef<HTMLDivElement>(null);
  const day = today();

  const [lastInitial, setLastInitial] = useState(initial);
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setPosts(initial);
  }

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MQ.motion, () => {
        gsap.fromTo("[data-post-row]", { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.8, stagger: 0.035, ease: "nx.expo", delay: 0.15 });
      });
    },
    { scope: listRef }
  );

  const counts = useMemo(() => {
    const result = { all: posts.length, live: 0, scheduled: 0, drafts: 0 };
    for (const post of posts) result[statusOf(post, day)]++;
    return result;
  }, [posts, day]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter(
      (post) =>
        (view === "all" || statusOf(post, day) === view) &&
        (!q || `${post.title} ${post.slug} ${post.topic} ${post.tags.join(" ")} ${post.author.name}`.toLowerCase().includes(q))
    );
  }, [posts, view, query, day]);

  const toggle = (post: PostListItem, flag: "published" | "featured", value: boolean) => {
    setPendingId(post.id);
    setPosts((current) => current.map((item) => (item.id === post.id ? { ...item, [flag]: value } : item)));
    startTransition(async () => {
      const result = await setPostFlagAction(post.id, flag, value);
      setPendingId(null);
      if (!result.ok) {
        setPosts((current) => current.map((item) => (item.id === post.id ? { ...item, [flag]: !value } : item)));
        toast({ tone: "error", title: "Not changed", description: result.message });
      } else toast({ tone: "success", title: result.message ?? "Updated" });
    });
  };

  const confirmDelete = () => {
    const post = toDelete;
    if (!post) return;
    startTransition(async () => {
      const result = await deletePostAction(post.id);
      setToDelete(null);
      if (!result.ok) {
        toast({ tone: "error", title: "Not deleted", description: result.message });
        return;
      }
      setPosts((current) => current.filter((item) => item.id !== post.id));
      toast({ tone: "success", title: result.message ?? "Deleted" });
    });
  };

  const tabs: { value: View; label: string }[] = [
    { value: "all", label: "All" },
    { value: "live", label: "Live" },
    { value: "scheduled", label: "Scheduled" },
    { value: "drafts", label: "Drafts" },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Content"
        title="Journal"
        description="Articles on /blog — write as many as you like. Drafts stay private; a published article with a future date goes live on that day."
        actions={
          <>
            <AdminLink href="/blog" external variant="secondary">
              Preview Journal ↗
            </AdminLink>
            <AdminLink href="/admin/journal/new" variant="primary">
              + New article
            </AdminLink>
          </>
        }
      />

      {posts.length === 0 ? (
        <GlassPanel className="flex flex-col items-center px-6 py-16 text-center">
          <span aria-hidden="true" className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-sweep text-white shadow-[0_18px_40px_-18px_rgba(181,18,27,0.9)]">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 20h4L18.5 9.5a2.83 2.83 0 0 0-4-4L4 16v4ZM13.5 6.5l4 4" />
            </svg>
          </span>
          <h2 className="mt-6 text-[1.5rem] font-medium tracking-[-0.03em]">No articles yet</h2>
          <p className="mt-2 max-w-[52ch] text-[0.9375rem] leading-[1.6] text-ink-dim">
            The Journal shows a &ldquo;first articles soon&rdquo; message until you publish one. You can paste a draft from a doc and it&apos;s split into headings, lists and paragraphs for you.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-2.5">
            <AdminLink href="/admin/journal/new" variant="primary">
              Write the first article
            </AdminLink>
          </div>
        </GlassPanel>
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div role="tablist" aria-label="Filter articles" className="nx-glass flex w-fit flex-wrap gap-1 rounded-2xl p-1">
              {tabs.map((tab) => {
                const active = view === tab.value;
                return (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setView(tab.value);
                      setShown(PAGE);
                    }}
                    className={cn(
                      "flex items-center gap-2 rounded-xl px-3.5 py-2 text-[0.875rem] font-medium transition-colors duration-300",
                      active ? "bg-brand-deep text-white shadow-[0_10px_24px_-14px_rgba(181,18,27,0.8)]" : "text-ink-dim hover:bg-white/70 hover:text-ink"
                    )}
                  >
                    {tab.label}
                    <span className={cn("rounded-full px-1.5 py-0.5 text-[0.6875rem] tabular-nums", active ? "bg-white/20" : "bg-ink/[0.06]")}>{counts[tab.value]}</span>
                  </button>
                );
              })}
            </div>
            <label className="relative block w-full md:w-72">
              <span className="sr-only">Search articles</span>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-faint">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setShown(PAGE);
                }}
                placeholder="Search title, topic, tag…"
                className="h-11 w-full rounded-2xl border border-line bg-white/85 pl-11 pr-4 text-[0.9375rem] text-ink placeholder:text-ink-faint focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15"
              />
            </label>
          </div>

          <div ref={listRef}>
            {filtered.length === 0 ? (
              <GlassPanel className="px-6 py-12 text-center text-[0.9375rem] text-ink-dim">{query ? <>No articles match &ldquo;{query}&rdquo;.</> : "Nothing here yet."}</GlassPanel>
            ) : (
              <ol className="space-y-3">
                {filtered.slice(0, shown).map((post) => {
                  const status = statusOf(post, day);
                  return (
                    <li key={post.id} data-post-row className="nx-glass overflow-hidden rounded-[1.4rem]">
                      <div className="flex flex-col gap-4 p-4 md:flex-row md:items-center md:gap-5">
                        <Link href={`/admin/journal/${post.id}`} className="group flex min-w-0 flex-1 items-center gap-4">
                          <PostCover post={post} thumb className={cn("h-16 w-24 shrink-0 rounded-xl border border-line", status === "drafts" && "opacity-60")} />
                          <div className="min-w-0">
                            <h2 className="truncate text-[1.0625rem] font-medium tracking-[-0.02em] text-ink transition-colors group-hover:text-brand-deep">{post.title}</h2>
                            <p className="truncate text-[0.8125rem] text-ink-dim">
                              {post.topic} · {post.minutes} min read · {status === "drafts" ? "Draft" : status === "scheduled" ? `Goes live ${formatPostDate(post.publishedAt)}` : formatPostDate(post.publishedAt)}
                            </p>
                            <p className="truncate text-[0.75rem] text-ink-faint">
                              /blog/{post.slug} · Updated <TimeAgo iso={post.updatedAt} />
                            </p>
                          </div>
                        </Link>

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 md:flex-nowrap md:justify-end md:border-0 md:pt-0">
                          <label className="flex items-center gap-2 text-[0.75rem] text-ink-dim">
                            <Switch size="sm" checked={post.featured} disabled={pendingId === post.id} label={post.featured ? `Unfeature ${post.title}` : `Feature ${post.title}`} onChange={(value) => toggle(post, "featured", value)} />
                            Featured
                          </label>
                          <div className="flex items-center gap-2">
                            <Badge tone={STATUS[status].tone}>{STATUS[status].label}</Badge>
                            <Switch size="sm" checked={post.published} disabled={pendingId === post.id} label={post.published ? `Unpublish ${post.title}` : `Publish ${post.title}`} onChange={(value) => toggle(post, "published", value)} />
                          </div>
                          <div className="flex items-center gap-1">
                            {status === "live" && (
                              <a href={postPath(post.slug)} target="_blank" rel="noopener noreferrer" className="rounded-full px-3 py-2 text-[0.8125rem] font-medium text-ink-dim transition-colors hover:bg-ink/5 hover:text-ink">
                                View
                              </a>
                            )}
                            <Link href={`/admin/journal/${post.id}`} className="rounded-full px-3.5 py-2 text-[0.8125rem] font-medium text-brand-deep transition-colors hover:bg-brand/10">
                              Edit
                            </Link>
                            <button
                              type="button"
                              onClick={() => setToDelete(post)}
                              aria-label={`Delete ${post.title}`}
                              className="rounded-full px-3 py-2 text-[0.8125rem] font-medium text-ink-faint transition-colors hover:bg-red-50 hover:text-red-600"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}

            {filtered.length > shown && (
              <div className="mt-6 flex justify-center">
                <button type="button" onClick={() => setShown((count) => count + PAGE)} className="nx-glass rounded-full px-5 py-2.5 text-[0.875rem] font-medium text-ink transition-colors hover:text-brand-deep">
                  Show more <span className="text-ink-faint">· {shown} of {filtered.length}</span>
                </button>
              </div>
            )}
          </div>
        </>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title={`Delete “${toDelete?.title ?? ""}”?`}
        description="Its page on the Journal stops working immediately. This can't be undone — unpublish it instead if you might want it back."
        confirmLabel="Delete article"
        loading={isPending}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}
