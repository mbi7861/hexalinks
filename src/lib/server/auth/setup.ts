import "server-only";
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { ObjectId, WithId } from "mongodb";
import { collections, type AdminDoc, type EmailCodeDoc } from "@/lib/server/db/collections";
import { sendAdminCode } from "@/lib/server/email";
import { requestMeta } from "@/lib/server/request-meta";
import { codeGuessStatus, codeSendStatus, recordCodeSend, recordWrongCode } from "@/lib/server/auth/rate-limit";
import {
  ADMIN_COOKIE_PATH,
  CHALLENGE_COOKIE,
  CODE_MAX_ATTEMPTS,
  CODE_RESEND_SECONDS,
  DEVICE_COOKIE,
  LOGIN_CODE_MINUTES,
  SETUP_CODE_MINUTES,
  TRUSTED_DEVICE_DAYS,
} from "@/lib/auth/constants";

/**
 * Emailed verification codes and trusted devices.
 *
 * A code is always bound to a random challenge stored in an httpOnly cookie in
 * the browser that asked for it: the code only works there, it expires, and
 * MongoDB stores only hashes. Sends and wrong guesses are also capped per admin
 * email (see rate-limit.ts), so new codes or new IPs don't buy more guesses.
 */

type Purpose = EmailCodeDoc["purpose"];

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const newCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");
const codeHash = (challenge: string, code: string) => sha256(`${challenge}:${code}`);

const cookieOptions = (expires: Date) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: ADMIN_COOKIE_PATH,
  expires,
});

export class CodeError extends Error {}

const minutesText = (minutes: number) => `${minutes} minute${minutes === 1 ? "" : "s"}`;

/** The setup inbox: the one-time code to create the admin account goes only here. */
export function configuredAdminEmail(): string | null {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  return email && email.includes("@") ? email : null;
}

/**
 * True only when the setup inbox approved this account (its setup code was
 * entered). An account created any other way can't sign in or keep a session.
 */
export function isApprovedAdmin(admin: Pick<AdminDoc, "approval">): boolean {
  const inbox = configuredAdminEmail();
  return Boolean(inbox && admin.approval?.approvedAt && admin.approval.by?.toLowerCase() === inbox);
}

/** An approved admin exists. Unapproved accounts don't count, so setup stays open for a real one. */
export async function adminExists(): Promise<boolean> {
  const inbox = configuredAdminEmail();
  if (!inbox) return false;
  const { admins } = await collections();
  return (await admins.countDocuments({ "approval.by": inbox, "approval.approvedAt": { $exists: true } }, { limit: 1 })) > 0;
}

/**
 * Moves admins that were never approved by the setup inbox into
 * `admins_unapproved` (kept, not deleted) and ends their sessions and trusted
 * devices. Runs only when an approved setup creates the real admin.
 */
export async function archiveUnapprovedAdmins(): Promise<number> {
  const { admins, unapprovedAdmins, sessions, devices } = await collections();
  let moved = 0;
  for (const admin of await admins.find({}).toArray()) {
    if (isApprovedAdmin(admin)) continue;
    await unapprovedAdmins.insertOne({ ...admin, archivedAt: new Date(), reason: "Not approved by the setup inbox" });
    await sessions.deleteMany({ adminId: admin._id });
    await devices.deleteMany({ adminId: admin._id });
    await admins.deleteOne({ _id: admin._id });
    moved++;
  }
  return moved;
}

/** Mask for display: t•••••••@gmail.com */
export function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  return `${name.slice(0, 1)}${"•".repeat(Math.max(3, name.length - 1))}@${domain}`;
}

/**
 * Creates a challenge bound to this browser and emails a code to `email`.
 * Setup codes go to ADMIN_EMAIL and carry the account email being registered.
 */
export async function issueCode({
  purpose,
  email,
  adminId,
  accountEmail,
}: {
  purpose: Purpose;
  email: string;
  adminId?: ObjectId;
  accountEmail?: string;
}): Promise<void> {
  const minutes = purpose === "setup" ? SETUP_CODE_MINUTES : LOGIN_CODE_MINUTES;
  const { emailCodes } = await collections();
  const { ip } = requestMeta();

  // Throttle how many codes one address (or one IP) can trigger.
  const sends = await codeSendStatus(email, ip);
  if (sends.locked) throw new CodeError(`Too many codes requested. Try again in ${minutesText(sends.retryInMinutes)}.`);

  const challenge = randomBytes(32).toString("base64url");
  const code = newCode();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + minutes * 60 * 1000);
  // One live code per purpose + address.
  await emailCodes.deleteMany({ purpose, email });
  await emailCodes.insertOne({
    purpose,
    challengeHash: sha256(challenge),
    codeHash: codeHash(challenge, code),
    email,
    ...(accountEmail ? { accountEmail } : {}),
    ...(adminId ? { adminId } : {}),
    attempts: 0,
    lastSentAt: now,
    ip,
    createdAt: now,
    expiresAt,
  });
  cookies().set(CHALLENGE_COOKIE, challenge, cookieOptions(expiresAt));
  await recordCodeSend(email, ip);
  await sendAdminCode({ to: email, code, purpose, minutes, accountEmail });
}

async function currentChallenge(purpose: Purpose): Promise<{ challenge: string; doc: WithId<EmailCodeDoc> } | null> {
  const challenge = cookies().get(CHALLENGE_COOKIE)?.value;
  if (!challenge || challenge.length > 128) return null;
  const { emailCodes } = await collections();
  const doc = await emailCodes.findOne({ challengeHash: sha256(challenge), purpose, expiresAt: { $gt: new Date() } });
  return doc ? { challenge, doc } : null;
}

/** Checks a code against this browser's challenge. Throws CodeError with a user-facing message. */
export async function verifyCode(purpose: Purpose, code: string): Promise<WithId<EmailCodeDoc>> {
  const current = await currentChallenge(purpose);
  if (!current) throw new CodeError("That code has expired. Request a new one.");
  const { challenge, doc } = current;
  const { emailCodes } = await collections();

  const guesses = await codeGuessStatus(doc.email);
  if (guesses.locked) throw new CodeError(`Too many wrong codes. Try again in ${minutesText(guesses.retryInMinutes)}.`);

  if (doc.attempts >= CODE_MAX_ATTEMPTS) {
    await emailCodes.deleteOne({ _id: doc._id });
    throw new CodeError("Too many wrong codes. Request a new one.");
  }

  const expected = Buffer.from(doc.codeHash, "hex");
  const actual = Buffer.from(codeHash(challenge, code), "hex");
  if (!timingSafeEqual(expected, actual)) {
    await emailCodes.updateOne({ _id: doc._id }, { $inc: { attempts: 1 } });
    await recordWrongCode(doc.email);
    const left = CODE_MAX_ATTEMPTS - doc.attempts - 1;
    throw new CodeError(left > 0 ? `That code isn't right. ${left} attempt${left === 1 ? "" : "s"} left.` : "Too many wrong codes. Request a new one.");
  }

  return doc;
}

/** Marks the setup challenge as verified and gives the user time to finish the form. */
export async function markVerified(doc: WithId<EmailCodeDoc>): Promise<void> {
  const { emailCodes } = await collections();
  const expiresAt = new Date(Date.now() + SETUP_CODE_MINUTES * 60 * 1000);
  await emailCodes.updateOne({ _id: doc._id }, { $set: { verifiedAt: new Date(), expiresAt } });
  const challenge = cookies().get(CHALLENGE_COOKIE)?.value;
  if (challenge) cookies().set(CHALLENGE_COOKIE, challenge, cookieOptions(expiresAt));
}

/** This browser's setup that is waiting for its code, if any. */
export async function pendingSetup(): Promise<WithId<EmailCodeDoc> | null> {
  return (await currentChallenge("setup"))?.doc ?? null;
}

/** This browser's approved setup: the code sent to the current setup inbox was entered. */
export async function verifiedSetup(): Promise<WithId<EmailCodeDoc> | null> {
  const current = await currentChallenge("setup");
  const inbox = configuredAdminEmail();
  const doc = current?.doc;
  return doc?.verifiedAt && doc.accountEmail && inbox && doc.email.toLowerCase() === inbox ? doc : null;
}

/** Resend the current code (new code, same challenge). */
export async function resendCode(purpose: Purpose): Promise<void> {
  const current = await currentChallenge(purpose);
  if (!current) throw new CodeError("That request expired. Start again.");
  const { challenge, doc } = current;
  const secondsSince = (Date.now() - doc.lastSentAt.getTime()) / 1000;
  if (secondsSince < CODE_RESEND_SECONDS) {
    throw new CodeError(`Wait ${Math.ceil(CODE_RESEND_SECONDS - secondsSince)} seconds before requesting another code.`);
  }
  const { ip } = requestMeta();
  const sends = await codeSendStatus(doc.email, ip);
  if (sends.locked) throw new CodeError(`Too many codes requested. Try again in ${minutesText(sends.retryInMinutes)}.`);

  const code = newCode();
  const { emailCodes } = await collections();
  await recordCodeSend(doc.email, ip);
  await emailCodes.updateOne(
    { _id: doc._id },
    { $set: { codeHash: codeHash(challenge, code), attempts: 0, lastSentAt: new Date() } }
  );
  await sendAdminCode({
    to: doc.email,
    code,
    purpose,
    minutes: Math.max(1, Math.round((doc.expiresAt.getTime() - Date.now()) / 60000)),
    accountEmail: doc.accountEmail,
  });
}

export async function consumeChallenge(doc: WithId<EmailCodeDoc>): Promise<void> {
  const { emailCodes } = await collections();
  await emailCodes.deleteOne({ _id: doc._id });
  cookies().set(CHALLENGE_COOKIE, "", { path: ADMIN_COOKIE_PATH, maxAge: 0 });
}

/* ────────────────────────────────── Trusted devices ───────────────────────── */

function deviceLabel(userAgent: string): string {
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /Chrome\//.test(userAgent)
      ? "Chrome"
      : /Firefox\//.test(userAgent)
        ? "Firefox"
        : /Safari\//.test(userAgent)
          ? "Safari"
          : "Browser";
  const os = /iPhone|iPad/.test(userAgent)
    ? "iOS"
    : /Android/.test(userAgent)
      ? "Android"
      : /Mac OS X/.test(userAgent)
        ? "macOS"
        : /Windows/.test(userAgent)
          ? "Windows"
          : /Linux/.test(userAgent)
            ? "Linux"
            : "Unknown OS";
  return `${browser} on ${os}`;
}

export async function trustThisDevice(adminId: ObjectId): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + TRUSTED_DEVICE_DAYS * 24 * 60 * 60 * 1000);
  const { ip, userAgent } = requestMeta();
  const { devices } = await collections();
  await devices.insertOne({
    adminId,
    tokenHash: sha256(token),
    label: deviceLabel(userAgent),
    ip,
    createdAt: now,
    lastUsedAt: now,
    expiresAt,
  });
  cookies().set(DEVICE_COOKIE, token, cookieOptions(expiresAt));
}

/** True when this browser holds a valid trusted-device cookie for the admin. */
export async function isTrustedDevice(adminId: ObjectId): Promise<boolean> {
  const token = cookies().get(DEVICE_COOKIE)?.value;
  if (!token || token.length > 128) return false;
  const { devices } = await collections();
  const device = await devices.findOneAndUpdate(
    { tokenHash: sha256(token), adminId, expiresAt: { $gt: new Date() } },
    { $set: { lastUsedAt: new Date() } }
  );
  return Boolean(device);
}

export function currentDeviceTokenHash(): string | null {
  const token = cookies().get(DEVICE_COOKIE)?.value;
  return token ? sha256(token) : null;
}
