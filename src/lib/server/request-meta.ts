import "server-only";
import { headers } from "next/headers";

/** Client IP and user agent for the current request (best effort behind proxies). */
export function requestMeta(): { ip: string; userAgent: string } {
  const list = headers();
  const forwarded = list.get("x-forwarded-for")?.split(",")[0]?.trim();
  return {
    ip: forwarded || list.get("x-real-ip") || "unknown",
    userAgent: (list.get("user-agent") || "unknown").slice(0, 300),
  };
}
