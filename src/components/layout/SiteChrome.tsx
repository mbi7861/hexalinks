"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import PageBackdrop from "@/components/home/PageBackdrop";
import RouteTransition from "@/components/experience/RouteTransition";
import ScrollProgress from "@/components/experience/ScrollProgress";
import CookieNotice from "./CookieNotice";
import CustomCursor from "./CustomCursor";
import Navbar from "./Navbar";
import Footer from "./Footer";
import type { NavLink } from "@/data/navigation";

/**
 * The public site's chrome — backdrop, navbar, footer, page transitions.
 * The admin panel (/admin) brings its own shell, so it gets none of this.
 */
export default function SiteChrome({ children, serviceLinks }: { children: ReactNode; serviceLinks: NavLink[] }) {
  const pathname = usePathname() ?? "/";

  if (pathname === "/admin" || pathname.startsWith("/admin/")) return <>{children}</>;

  return (
    <>
      {/* Persistent across routes: the WebGL backdrop morphs rather than remounts. */}
      <PageBackdrop />
      <ScrollProgress />
      <CustomCursor />
      <Navbar />
      <div id="main">{children}</div>
      <Footer serviceLinks={serviceLinks} />
      <RouteTransition />
      <CookieNotice />
    </>
  );
}
