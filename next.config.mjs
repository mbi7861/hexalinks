/** @type {import('next').NextConfig} */
const nextConfig = {
  // Self-contained Node server in .next/standalone for Passenger/cPanel; Vercel (VERCEL=1) uses its own output.
  output: process.env.VERCEL ? undefined : "standalone",
  compress: true,
  poweredByHeader: false,
  // Runs src/instrumentation.ts, which submits the sitemap to IndexNow once per deploy.
  experimental: { instrumentationHook: true },

  // Resized AVIF/WebP for project, team and article images on the site's CDN.
  // Keep in sync with optimizable() in src/components/portfolio/Media.tsx.
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 31536000,
  },

  async headers() {
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      // Only the directives that can't break Next's inline scripts or the CDN media; a full
      // script/style policy would need per-request nonces.
      { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'; form-action 'self'" },
    ];
    if (process.env.NODE_ENV === "production") {
      // After the first visit, browsers only ever talk to the site over HTTPS.
      security.push({ key: "Strict-Transport-Security", value: "max-age=31536000" });
    }
    return [{ source: "/:path*", headers: security }];
  },

  // Old URLs → their final pages. Config redirects answer with a Location header; a prerendered
  // page calling permanentRedirect() was served as a bare 308 with no Location (seen on /portfolio).
  async redirects() {
    return [
      // The case-study list is the Work page.
      { source: "/portfolio", destination: "/projects", permanent: true },
      // Case studies moved to /portfolio/[slug].
      { source: "/projects/:slug", destination: "/portfolio/:slug", permanent: true },
      // The old template service pages. Real service pages live at /services/[slug]; keep this list in
      // sync with RETIRED_SERVICE_SLUGS in src/data/offerings.ts, which stops a page from reusing one.
      { source: "/services/:slug(brand-identity|ux-ui-design|custom-development)", destination: "/services", permanent: true },
    ];
  },

  async rewrites() {
    return [
      // Browsers and crawlers still ask for /favicon.ico directly; serve the
      // generated 48px brand icon (src/app/icon.tsx) instead of a 404.
      { source: "/favicon.ico", destination: "/icon" },
    ];
  },
};

export default nextConfig;
