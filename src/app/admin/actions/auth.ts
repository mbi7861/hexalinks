"use server";

import { redirect } from "next/navigation";
import { ObjectId, type WithId } from "mongodb";
import { ADMIN_ROLE, collections, type EmailCodeDoc } from "@/lib/server/db/collections";
import { hashPassword, verifyAgainstDummy, verifyPassword } from "@/lib/server/auth/password-hash";
import { createSession, destroyCurrentSession, getCurrentAdmin, requireAdmin, revokeSessions } from "@/lib/server/auth/session";
import {
  clearLoginFailures,
  loginLockStatus,
  recordLoginFailure,
  recordSetupFailure,
  setupLockStatus,
} from "@/lib/server/auth/rate-limit";
import {
  CodeError,
  adminExists,
  archiveUnapprovedAdmins,
  configuredAdminEmail,
  isApprovedAdmin,
  consumeChallenge,
  currentDeviceTokenHash,
  isTrustedDevice,
  issueCode,
  markVerified,
  maskEmail,
  resendCode,
  trustThisDevice,
  verifiedSetup,
  verifyCode,
} from "@/lib/server/auth/setup";
import { EmailNotConfiguredError } from "@/lib/server/email";
import { logActivity } from "@/lib/server/activity";
import { requestMeta } from "@/lib/server/request-meta";
import { safeAdminRedirect } from "@/lib/auth/constants";
import {
  changePasswordSchema,
  emailCodeSchema,
  fieldErrors,
  loginSchema,
  setupAccountSchema,
  setupEmailSchema,
  verifyCodeSchema,
  type ActionResult,
} from "@/lib/validation/admin";

const DATABASE_DOWN = "Can't reach the database right now. Check the connection and try again.";
const ADMIN_EXISTS = "The admin account already exists. Sign in instead.";
const SETUP_EXPIRED = "This setup expired. Start again with your email.";
const NOT_APPROVED =
  "This admin account was never approved with the code sent to the setup inbox, so it can't sign in. Create the admin account again at /admin/setup.";
const lockMessage = (minutes: number) => `Too many attempts. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.`;

/** Turns known errors into admin-facing messages; logs the rest. */
function failure(error: unknown, context: string): { ok: false; message: string } {
  if (error instanceof CodeError || error instanceof EmailNotConfiguredError) return { ok: false, message: error.message };
  console.error(`[admin] ${context}:`, error);
  return { ok: false, message: DATABASE_DOWN };
}

/* ─────────────────────────────────── Setup ────────────────────────────────── */

/**
 * Step 1 — the admin's own email (new-device sign-in codes will go there).
 * The one-time setup code goes to ADMIN_EMAIL, never to the typed address.
 */
export async function requestSetupCodeAction(input: unknown): Promise<ActionResult<{ sentTo: string }>> {
  const parsed = setupEmailSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Enter a valid email.", errors: fieldErrors(parsed.error) };

  const setupInbox = configuredAdminEmail();
  if (!setupInbox) {
    return { ok: false, message: "Setup isn't configured: set ADMIN_EMAIL in the server environment." };
  }

  const { ip } = requestMeta();
  try {
    if (await adminExists()) return { ok: false, message: ADMIN_EXISTS };
    const lock = await setupLockStatus(ip);
    if (lock.locked) return { ok: false, message: lockMessage(lock.retryInMinutes) };

    await issueCode({ purpose: "setup", email: setupInbox, accountEmail: parsed.data.email });
    return { ok: true, data: { sentTo: maskEmail(setupInbox) } };
  } catch (error) {
    return failure(error, "setup code request failed");
  }
}

/** Step 2 — check the emailed code. */
export async function verifySetupCodeAction(input: unknown): Promise<ActionResult> {
  const parsed = emailCodeSchema.safeParse((input as { code?: unknown } | null)?.code);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message, errors: { code: parsed.error.issues[0].message } };

  const { ip } = requestMeta();
  try {
    if (await adminExists()) return { ok: false, message: ADMIN_EXISTS };
    const lock = await setupLockStatus(ip);
    if (lock.locked) return { ok: false, message: lockMessage(lock.retryInMinutes) };

    try {
      const doc = await verifyCode("setup", parsed.data);
      await markVerified(doc);
      return { ok: true };
    } catch (error) {
      if (error instanceof CodeError) {
        await recordSetupFailure(ip);
        return { ok: false, message: error.message, errors: { code: error.message } };
      }
      throw error;
    }
  } catch (error) {
    return failure(error, "setup code check failed");
  }
}

export async function resendSetupCodeAction(): Promise<ActionResult> {
  try {
    if (await adminExists()) return { ok: false, message: ADMIN_EXISTS };
    await resendCode("setup");
    return { ok: true, message: "A new code is on its way." };
  } catch (error) {
    return failure(error, "setup code resend failed");
  }
}

/** Step 3 — name, username and password. Creates the admin with the email from step 1 and signs in. */
export async function completeSetupAction(input: unknown): Promise<ActionResult> {
  const parsed = setupAccountSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the highlighted fields.", errors: fieldErrors(parsed.error) };
  const { name, username, password } = parsed.data;

  try {
    if (await adminExists()) return { ok: false, message: ADMIN_EXISTS };
    const setup = await verifiedSetup();
    if (!setup?.accountEmail) return { ok: false, message: SETUP_EXPIRED };

    const failed = await createAdmin(setup, {
      name,
      username,
      email: setup.accountEmail,
      passwordHash: await hashPassword(password),
    });
    if (failed) return failed;
  } catch (error) {
    return failure(error, "setup failed");
  }

  redirect("/admin");
}

/** Creates the one admin account, signs this browser in and trusts it. Returns a failure, or null. */
async function createAdmin(
  setup: WithId<EmailCodeDoc>,
  account: { name: string; email: string; username: string; passwordHash: string }
): Promise<{ ok: false; message: string } | null> {
  const now = new Date();
  const { admins } = await collections();
  // An account that skipped the setup inbox's approval gives way to this approved one (kept in admins_unapproved).
  const archived = await archiveUnapprovedAdmins();
  let adminId: ObjectId;
  try {
    ({ insertedId: adminId } = await admins.insertOne({
      role: ADMIN_ROLE,
      ...account,
      createdAt: now,
      updatedAt: now,
      passwordChangedAt: now,
      lastLoginAt: now,
      approval: { by: setup.email.toLowerCase(), approvedAt: setup.verifiedAt ?? now },
    }));
  } catch (error) {
    // Unique index on `role`: another setup won the race.
    if ((error as { code?: number }).code === 11000) return { ok: false, message: ADMIN_EXISTS };
    throw error;
  }

  await consumeChallenge(setup);
  await createSession(adminId);
  // This browser just entered the setup code — trust it.
  await trustThisDevice(adminId);
  await logActivity(account.email, "Created the admin account", `${account.username} · approved by ${setup.email}`);
  if (archived > 0) await logActivity(account.email, "Replaced an unapproved admin account", `${archived} moved to admins_unapproved`);
  return null;
}

/* ─────────────────────────────────── Sign in ──────────────────────────────── */

/**
 * Step 1 — username/email + password. A trusted device goes straight in;
 * otherwise a code is emailed and the form asks for it.
 */
export async function loginAction(input: unknown, next?: string): Promise<ActionResult<{ sentTo: string }>> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Enter your username and password.", errors: fieldErrors(parsed.error) };
  const { identifier, password } = parsed.data;
  const { ip } = requestMeta();

  let signedIn = false;
  try {
    const lock = await loginLockStatus(identifier, ip);
    if (lock.locked) return { ok: false, message: lockMessage(lock.retryInMinutes) };

    const { admins } = await collections();
    const admin = await admins.findOne(identifier.includes("@") ? { email: identifier } : { username: identifier });
    const passwordOk = admin ? await verifyPassword(password, admin.passwordHash) : await verifyAgainstDummy(password);

    if (!admin || !passwordOk) {
      await recordLoginFailure(identifier, ip);
      return { ok: false, message: "Incorrect username or password." };
    }

    await clearLoginFailures(identifier);

    // Only an account the setup inbox approved may sign in — checked after the password so it reveals nothing to guessers.
    if (!isApprovedAdmin(admin)) {
      await logActivity(admin.email, "Blocked sign-in: account not approved by the setup inbox", ip);
      return { ok: false, message: NOT_APPROVED };
    }

    if (await isTrustedDevice(admin._id)) {
      await admins.updateOne({ _id: admin._id }, { $set: { lastLoginAt: new Date() } });
      await createSession(admin._id);
      await logActivity(admin.email, "Signed in", ip);
      signedIn = true;
    } else {
      await issueCode({ purpose: "login", email: admin.email, adminId: admin._id });
      return { ok: true, data: { sentTo: maskEmail(admin.email) } };
    }
  } catch (error) {
    return failure(error, "sign-in failed");
  }

  if (signedIn) redirect(safeAdminRedirect(next));
  return { ok: false, message: DATABASE_DOWN };
}

/** Step 2 — the emailed code for a new device. */
export async function verifyLoginCodeAction(input: unknown, next?: string): Promise<ActionResult> {
  const parsed = verifyCodeSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Enter the 6-digit code from the email.", errors: fieldErrors(parsed.error) };
  const { ip } = requestMeta();

  try {
    let doc;
    try {
      doc = await verifyCode("login", parsed.data.code);
    } catch (error) {
      if (error instanceof CodeError) return { ok: false, message: error.message, errors: { code: error.message } };
      throw error;
    }
    if (!doc.adminId) return { ok: false, message: "That request expired. Sign in again." };

    const { admins } = await collections();
    const admin = await admins.findOne({ _id: doc.adminId });
    if (!admin || !isApprovedAdmin(admin)) {
      await consumeChallenge(doc);
      return { ok: false, message: NOT_APPROVED };
    }
    await consumeChallenge(doc);
    await admins.updateOne({ _id: doc.adminId }, { $set: { lastLoginAt: new Date() } });
    await createSession(doc.adminId);
    if (parsed.data.trustDevice) await trustThisDevice(doc.adminId);
    await logActivity(doc.email, parsed.data.trustDevice ? "Signed in and trusted a new device" : "Signed in from a new device", ip);
  } catch (error) {
    return failure(error, "sign-in code check failed");
  }

  redirect(safeAdminRedirect(next));
}

export async function resendLoginCodeAction(): Promise<ActionResult> {
  try {
    await resendCode("login");
    return { ok: true, message: "A new code is on its way." };
  } catch (error) {
    return failure(error, "sign-in code resend failed");
  }
}

/* ─────────────────────────────────── Sign out ─────────────────────────────── */

export async function logoutAction(): Promise<void> {
  const admin = await getCurrentAdmin();
  await destroyCurrentSession();
  if (admin) await logActivity(admin.email, "Signed out", "");
  redirect("/admin/login");
}

/* ──────────────────────────────── Account security ────────────────────────── */

export async function changePasswordAction(input: unknown): Promise<ActionResult> {
  const current = await requireAdmin();
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Check the highlighted fields.", errors: fieldErrors(parsed.error) };

  try {
    const { admins, devices } = await collections();
    const adminId = new ObjectId(current.id);
    const admin = await admins.findOne({ _id: adminId });
    if (!admin || !(await verifyPassword(parsed.data.current, admin.passwordHash))) {
      return { ok: false, message: "Current password is incorrect.", errors: { current: "Incorrect password." } };
    }

    const now = new Date();
    await admins.updateOne(
      { _id: adminId },
      { $set: { passwordHash: await hashPassword(parsed.data.password), passwordChangedAt: now, updatedAt: now } }
    );
    // A password change revokes every other session and every other trusted device.
    const revoked = await revokeSessions(adminId, new ObjectId(current.sessionId));
    const keep = currentDeviceTokenHash();
    await devices.deleteMany(keep ? { adminId, tokenHash: { $ne: keep } } : { adminId });
    await logActivity(current.email, "Changed password", `${revoked} other session(s) signed out`);
    return {
      ok: true,
      message: "Password updated. Other devices were signed out and will need an email code next time.",
    };
  } catch (error) {
    return failure(error, "password change failed");
  }
}

export async function signOutOtherSessionsAction(): Promise<ActionResult> {
  const current = await requireAdmin();
  try {
    const revoked = await revokeSessions(new ObjectId(current.id), new ObjectId(current.sessionId));
    await logActivity(current.email, "Signed out other sessions", `${revoked} session(s)`);
    return { ok: true, message: revoked > 0 ? `Signed out ${revoked} other session(s).` : "No other active sessions." };
  } catch (error) {
    return failure(error, "revoke sessions failed");
  }
}

export async function forgetDeviceAction(deviceId: string): Promise<ActionResult> {
  const current = await requireAdmin();
  if (typeof deviceId !== "string" || !/^[a-f0-9]{24}$/i.test(deviceId)) return { ok: false, message: "Invalid device." };
  try {
    const { devices } = await collections();
    const result = await devices.findOneAndDelete({ _id: new ObjectId(deviceId), adminId: new ObjectId(current.id) });
    if (!result) return { ok: false, message: "That device was already removed." };
    await logActivity(current.email, "Removed a trusted device", result.label);
    return { ok: true, message: `${result.label} will need an email code next time.` };
  } catch (error) {
    return failure(error, "forget device failed");
  }
}
