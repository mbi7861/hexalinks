import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { isDatabaseConfigured, pingDatabase } from "@/lib/server/mongodb";

/**
 * GET /api/health?key=<HEALTH_CHECK_KEY> — is the backend up and can it reach MongoDB?
 *
 * Without the right key (or with none configured) it's an ordinary 404, so
 * nobody can use it to learn there's a database behind the site. Deliberately
 * terse even then: no hostnames, database names or error details.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

function authorised(request: NextRequest): boolean {
  const expected = process.env.HEALTH_CHECK_KEY?.trim();
  const given = request.nextUrl.searchParams.get("key") ?? request.headers.get("x-health-key") ?? "";
  if (!expected || expected.length < 16) return false;
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: NextRequest) {
  if (!authorised(request)) return new NextResponse("Not found", { status: 404, headers: NO_STORE });

  if (!isDatabaseConfigured()) {
    return NextResponse.json({ ok: false, database: "not_configured" }, { status: 503, headers: NO_STORE });
  }

  try {
    const { latencyMs } = await pingDatabase();
    return NextResponse.json({ ok: true, database: "connected", latencyMs }, { headers: NO_STORE });
  } catch (error) {
    console.error("[health] MongoDB ping failed:", error);
    return NextResponse.json({ ok: false, database: "unreachable" }, { status: 503, headers: NO_STORE });
  }
}
