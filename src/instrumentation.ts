/**
 * Runs once when the Next.js server boots (enabled by
 * `experimental.instrumentationHook` in next.config.mjs).
 *
 * On the live server it submits the sitemap to IndexNow once per deploy, so
 * search and AI answer engines hear about new pages without anyone doing it by
 * hand. It runs automatically under Passenger (cPanel sets PASSENGER_APP_ENV),
 * never on a local `npm start`. INDEXNOW_AUTO=true forces it on for other
 * hosts; INDEXNOW_AUTO=false turns it off. On Vercel (serverless) this can't
 * run — deploys are pinged by .github/workflows/indexnow.yml instead.
 */
export async function register() {
  // The import must sit inside this exact check: Next compiles this file for
  // the edge runtime too, and only drops Node-only code guarded this way.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const auto = process.env.INDEXNOW_AUTO;
    const onLiveHost = process.env.PASSENGER_APP_ENV === "production";
    const enabled =
      process.env.NODE_ENV === "production" &&
      process.env.SEO_BLOCK_INDEXING !== "true" &&
      auto !== "false" &&
      (auto === "true" || onLiveHost);

    if (enabled) {
      const { scheduleIndexNowPing } = await import("@/lib/indexnow-on-boot");
      scheduleIndexNowPing();
    }
  }
}
