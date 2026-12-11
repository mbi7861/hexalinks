"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import Logo from "@/components/brand/Logo";
import { logoutAction } from "@/app/admin/actions/auth";
import { Badge, StatusDot } from "./ui";
import { gsap } from "@/lib/gsap";
import { cn } from "@/lib/utils";

export interface ShellAdmin {
  name: string;
  email: string;
}

export interface ShellEnvironment {
  mode: "Local" | "Production";
  database: string;
  connected: boolean;
}

const NAV = [
  {
    href: "/admin",
    label: "Dashboard",
    icon: "M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm10 0h6v-9h-6v9Zm0-16v5h6V4h-6Z",
  },
  {
    href: "/admin/enquiries",
    label: "Enquiries",
    icon: "M4 6h16v12H4zM4 7l8 6 8-6",
  },
  {
    href: "/admin/services",
    label: "Services",
    icon: "M4 6h16M4 12h16M4 18h10",
  },
  {
    href: "/admin/projects",
    label: "Projects",
    icon: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z",
  },
  {
    href: "/admin/journal",
    label: "Journal",
    icon: "M4 20h4L18.5 9.5a2.83 2.83 0 0 0-4-4L4 16v4ZM13.5 6.5l4 4",
  },
  {
    href: "/admin/sections/stack",
    label: "Capabilities & tech",
    icon: "M8 7 3 12l5 5M16 7l5 5-5 5M13.5 5l-3 14",
  },
  {
    href: "/admin/sections/ai",
    label: "Why Hexalinks",
    icon: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Zm6.5 11 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z",
  },
  {
    href: "/admin/sections/process",
    label: "How we work",
    icon: "M4 6h4v4H4zM10 8h10M4 14h4v4H4zM10 16h10M6 10v4",
  },
  {
    href: "/admin/sections/industries",
    label: "Industries",
    icon: "M4 20V9l6-4v15M10 20V11h10v9M3 20h18M14 14h2M14 17h2",
  },
  {
    href: "/admin/sections/team",
    label: "Team",
    icon: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9a6 6 0 0 1 12 0M16.5 11a3 3 0 1 0 0-6M21 20a5 5 0 0 0-4-4.9",
  },
  {
    href: "/admin/sections/principles",
    label: "About habits",
    icon: "M5 5h14v14H5zM9 9h6M9 12h6M9 15h4",
  },
  {
    href: "/admin/account",
    label: "Account",
    icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0",
  },
];

function isActive(pathname: string, href: string) {
  return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
}

function NavLinks({ pathname, onNavigate, badges = {} }: { pathname: string; onNavigate?: () => void; badges?: Record<string, number> }) {
  const listRef = useRef<HTMLUListElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  // Admin pages render on the server, so the URL changes only once the page arrives. The clicked
  // link lights up straight away instead, and the real pathname takes over when it lands.
  const [pending, setPending] = useState<string | null>(null);
  useEffect(() => setPending(null), [pathname]);
  const current = pending ?? pathname;

  // A single pill glides to whichever link is active.
  useLayoutEffect(() => {
    const list = listRef.current;
    const pill = pillRef.current;
    if (!list || !pill) return;
    // Measure the <li>: each link's offsetParent is its own (relative) list item.
    const active = list.querySelector<HTMLElement>("[aria-current='page']")?.closest("li");
    if (!active) {
      gsap.to(pill, { opacity: 0, duration: 0.2 });
      return;
    }
    gsap.to(pill, { y: active.offsetTop, height: active.offsetHeight, opacity: 1, duration: 0.6, ease: "nx.expo" });
  }, [current]);

  return (
    <ul ref={listRef} className="relative space-y-1">
      <span
        ref={pillRef}
        aria-hidden="true"
        className="absolute inset-x-0 top-0 rounded-xl bg-brand-deep opacity-0 shadow-[0_12px_30px_-14px_rgba(181,18,27,0.8)]"
      />
      {NAV.map((item) => {
        const active = isActive(current, item.href);
        return (
          <li key={item.href} className="relative">
            <Link
              href={item.href}
              onClick={(event) => {
                // Modified clicks open a new tab; this page stays where it is.
                if (!(event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) && !isActive(pathname, item.href)) setPending(item.href);
                onNavigate?.();
              }}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[0.9375rem] font-medium transition-colors duration-300",
                active ? "text-white" : "text-ink-dim hover:bg-white/70 hover:text-ink"
              )}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={item.icon} />
              </svg>
              {item.label}
              {(badges[item.href] ?? 0) > 0 && (
                <span
                  className={cn(
                    "ml-auto min-w-[1.4rem] rounded-full px-1.5 py-0.5 text-center text-[0.6875rem] font-semibold tabular-nums",
                    active ? "bg-white/25 text-white" : "bg-brand text-white"
                  )}
                >
                  {badges[item.href]}
                  <span className="sr-only"> new</span>
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function SidebarFooter({ admin }: { admin: ShellAdmin }) {
  const initials = admin.name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="space-y-3 border-t border-line pt-4">
      <a
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-between rounded-xl px-3.5 py-2 text-[0.875rem] text-ink-dim transition-colors hover:bg-white/70 hover:text-ink"
      >
        View live site <span aria-hidden="true">↗</span>
      </a>
      <div className="flex items-center gap-3 rounded-2xl bg-white/70 p-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-sweep text-[0.75rem] font-semibold text-white">
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[0.8125rem] font-medium text-ink">{admin.name}</p>
          <p className="truncate text-[0.75rem] text-ink-faint">{admin.email}</p>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            aria-label="Sign out"
            title="Sign out"
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-faint transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
}

/**
 * Admin shell: floating glass sidebar on desktop, a top bar with a slide-over
 * menu on small screens, and a status strip showing which environment and
 * database the panel is connected to.
 */
export default function AdminShell({
  admin,
  environment,
  badges,
  children,
}: {
  admin: ShellAdmin;
  environment: ShellEnvironment;
  /** Counts shown beside nav items, keyed by href (e.g. new enquiries). */
  badges?: Record<string, number>;
  children: ReactNode;
}) {
  const pathname = usePathname() ?? "/admin";
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  const status = (
    <div className="flex flex-wrap items-center gap-2">
      <Badge tone={environment.mode === "Production" ? "warning" : "brand"}>{environment.mode}</Badge>
      <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-3 py-1 text-[0.75rem] text-ink-dim">
        <StatusDot tone={environment.connected ? "success" : "danger"} />
        {environment.database} · {environment.connected ? "connected" : "unreachable"}
      </span>
    </div>
  );

  return (
    <div className="relative min-h-[100svh] text-ink">
      {/* ---------- Desktop sidebar ---------- */}
      <aside className="fixed inset-y-4 left-4 z-30 hidden w-[16.5rem] lg:block">
        <div className="nx-glass flex h-full flex-col rounded-[1.6rem] p-4">
          <div className="flex items-center justify-between px-2 pb-6 pt-2">
            <Link href="/admin" aria-label="Admin dashboard">
              <Logo idSuffix="admin-side" />
            </Link>
            <Badge tone="brand">Admin</Badge>
          </div>
          <nav aria-label="Admin" className="flex-1">
            <NavLinks pathname={pathname} badges={badges} />
          </nav>
          <SidebarFooter admin={admin} />
        </div>
      </aside>

      {/* ---------- Mobile top bar + drawer ---------- */}
      <div className="sticky top-0 z-30 px-3 pt-3 lg:hidden">
        <div className="nx-glass flex items-center justify-between rounded-2xl px-3 py-2.5">
          <Link href="/admin" aria-label="Admin dashboard">
            <Logo idSuffix="admin-top" />
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white/80"
          >
            <span aria-hidden="true" className="flex flex-col items-end gap-[5px]">
              <span className="block h-px w-[18px] bg-current" />
              <span className="block h-px w-[12px] bg-current" />
            </span>
          </button>
        </div>
      </div>
      <div
        aria-hidden={!menuOpen}
        onClick={() => setMenuOpen(false)}
        className={cn(
          "fixed inset-0 z-40 bg-ink/20 backdrop-blur-sm transition-opacity duration-500 lg:hidden",
          menuOpen ? "opacity-100" : "pointer-events-none opacity-0"
        )}
      />
      <div
        className={cn(
          "fixed inset-y-3 left-3 z-50 w-[min(85vw,19rem)] transition-transform duration-500 ease-out-expo lg:hidden",
          menuOpen ? "translate-x-0" : "-translate-x-[110%]"
        )}
      >
        <div className="nx-glass-strong flex h-full flex-col rounded-[1.6rem] p-4">
          <div className="flex items-center justify-between px-2 pb-6 pt-2">
            <Logo idSuffix="admin-drawer" />
            <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu" className="text-2xl leading-none text-ink-dim">
              ×
            </button>
          </div>
          <nav aria-label="Admin mobile" className="flex-1">
            <NavLinks pathname={pathname} badges={badges} onNavigate={() => setMenuOpen(false)} />
          </nav>
          <SidebarFooter admin={admin} />
        </div>
      </div>

      {/* ---------- Content ---------- */}
      <div className="px-3 pb-16 pt-4 sm:px-6 lg:pl-[19.5rem] lg:pr-8 lg:pt-8">
        <div className="mx-auto max-w-[1180px]">
          <div className="mb-6 flex justify-end">{status}</div>
          <main id="main">{children}</main>
        </div>
      </div>
    </div>
  );
}
