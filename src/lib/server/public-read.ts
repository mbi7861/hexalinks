import "server-only";
import { unstable_cache } from "next/cache";
import { isDatabaseConfigured } from "@/lib/server/mongodb";

interface PublicReadOptions<T> {
  /** Log prefix, e.g. "projects". */
  label: string;
  /** Cache key. Bump it when the cached shape changes, so a persisted data cache never serves the old one. */
  key: string[];
  tags: string[];
  revalidate: number;
  /** Shown when the database isn't configured, or is down before anything has been cached. */
  fallback: T;
}

/** Skip the database for a minute after a failure, so a page burst doesn't queue timeouts. */
const RETRY_AFTER_MS = 60_000;
let lastFailureAt = 0;

/**
 * A cached, tagged public-site read that never caches a failure. `load` errors are thrown inside
 * unstable_cache, so Next keeps serving the last good value and retries in the background; the
 * fallback is only returned (uncached) when there is no good value yet.
 */
export function publicRead<T>(load: () => Promise<T>, { label, key, tags, revalidate, fallback }: PublicReadOptions<T>) {
  const cached = unstable_cache(
    async () => {
      if (Date.now() - lastFailureAt < RETRY_AFTER_MS) throw new Error("database failed less than a minute ago");
      try {
        return await load();
      } catch (error) {
        lastFailureAt = Date.now();
        throw error;
      }
    },
    key,
    { tags, revalidate }
  );

  return async (): Promise<T> => {
    if (!isDatabaseConfigured()) return fallback;
    try {
      return await cached();
    } catch (error) {
      console.error(`[${label}] database read failed; showing the fallback:`, error);
      return fallback;
    }
  };
}
