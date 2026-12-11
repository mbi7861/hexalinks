import "server-only";
import { cache } from "react";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ObjectId } from "mongodb";
import { collections } from "@/lib/server/db/collections";
import { isApprovedAdmin } from "@/lib/server/auth/setup";
import { requestMeta } from "@/lib/server/request-meta";
import { ADMIN_COOKIE_PATH, ADMIN_SESSION_COOKIE, SESSION_TTL_HOURS } from "@/lib/auth/constants";

/**
 * Admin sessions.
 *
 * The browser holds a random 256-bit token in an httpOnly, SameSite=Strict
 * cookie scoped to /admin. MongoDB stores only its sha256, with a TTL index
 * that removes expired sessions — so a database leak doesn't leak sessions,
 * and signing out (or changing password) revokes access immediately.
 */

export interface CurrentAdmin {
  id: string;
  username: string;
  email: string;
  name: string;
  sessionId: string;
  lastLoginAt: string | null;
}

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function createSession(adminId: ObjectId): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_HOURS * 60 * 60 * 1000);
  const { ip, userAgent } = requestMeta();

  const { sessions } = await collections();
  await sessions.insertOne({
    tokenHash: hashToken(token),
    adminId,
    createdAt: now,
    expiresAt,
    lastSeenAt: now,
    ip,
    userAgent,
  });

  cookies().set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: ADMIN_COOKIE_PATH,
    expires: expiresAt,
  });
}

/** The signed-in admin for this request, or null. Cached per request. */
export const getCurrentAdmin = cache(async (): Promise<CurrentAdmin | null> => {
  const token = cookies().get(ADMIN_SESSION_COOKIE)?.value;
  if (!token || token.length > 128) return null;

  try {
    const { sessions, admins } = await collections();
    const session = await sessions.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } });
    if (!session) return null;

    const admin = await admins.findOne({ _id: session.adminId });
    // A session is only valid for an account the setup inbox approved.
    if (!admin || !isApprovedAdmin(admin)) return null;

    // Refresh "last seen" at most every 5 minutes.
    if (Date.now() - session.lastSeenAt.getTime() > 5 * 60 * 1000) {
      void sessions.updateOne({ _id: session._id }, { $set: { lastSeenAt: new Date() } }).catch(() => {});
    }

    return {
      id: admin._id.toHexString(),
      username: admin.username,
      email: admin.email,
      name: admin.name,
      sessionId: session._id.toHexString(),
      lastLoginAt: admin.lastLoginAt?.toISOString() ?? null,
    };
  } catch (error) {
    console.error("[auth] session lookup failed:", error);
    return null;
  }
});

/** Use at the top of every protected page and server action. */
export async function requireAdmin(): Promise<CurrentAdmin> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function destroyCurrentSession(): Promise<void> {
  const token = cookies().get(ADMIN_SESSION_COOKIE)?.value;
  if (token) {
    try {
      const { sessions } = await collections();
      await sessions.deleteOne({ tokenHash: hashToken(token) });
    } catch (error) {
      console.error("[auth] sign-out cleanup failed:", error);
    }
  }
  cookies().set(ADMIN_SESSION_COOKIE, "", { path: ADMIN_COOKIE_PATH, maxAge: 0 });
}

/** Revoke every session for an admin except, optionally, the current one. */
export async function revokeSessions(adminId: ObjectId, keepSessionId?: ObjectId): Promise<number> {
  const { sessions } = await collections();
  const result = await sessions.deleteMany(
    keepSessionId ? { adminId, _id: { $ne: keepSessionId } } : { adminId }
  );
  return result.deletedCount;
}
