import "server-only";
import { collections } from "@/lib/server/db/collections";
import { CODE_MAX_SENDS, CODE_MAX_WRONG_GUESSES, LOGIN_MAX_FAILURES, LOGIN_WINDOW_MINUTES } from "@/lib/auth/constants";

/**
 * Sign-in throttling, stored in MongoDB so it holds across restarts and
 * processes. Failures are counted per email and per IP; either one reaching
 * the limit locks sign-in until the oldest failure leaves the window.
 * A TTL index clears old attempts automatically.
 */

const windowMs = LOGIN_WINDOW_MINUTES * 60 * 1000;
const keysFor = (email: string, ip: string) => [`email:${email}`, `ip:${ip}`];

type LockStatus = { locked: boolean; retryInMinutes: number };

/** Locked when any key has `max` records inside the window. */
async function lockStatus(keys: string[], max: number): Promise<LockStatus> {
  const { loginAttempts } = await collections();
  const since = new Date(Date.now() - windowMs);

  for (const key of keys) {
    const recent = await loginAttempts
      .find({ key, createdAt: { $gt: since } }, { projection: { createdAt: 1 } })
      .sort({ createdAt: 1 })
      .limit(max)
      .toArray();

    if (recent.length >= max) {
      const unlockAt = recent[0].createdAt.getTime() + windowMs;
      return { locked: true, retryInMinutes: Math.max(1, Math.ceil((unlockAt - Date.now()) / 60000)) };
    }
  }
  return { locked: false, retryInMinutes: 0 };
}

async function record(keys: string[]): Promise<void> {
  const { loginAttempts } = await collections();
  const createdAt = new Date();
  await loginAttempts.insertMany(keys.map((key) => ({ key, createdAt })));
}

export function loginLockStatus(email: string, ip: string): Promise<LockStatus> {
  return lockStatus(keysFor(email, ip), LOGIN_MAX_FAILURES);
}

export function recordLoginFailure(email: string, ip: string): Promise<void> {
  return record(keysFor(email, ip));
}

export async function clearLoginFailures(email: string): Promise<void> {
  const { loginAttempts } = await collections();
  await loginAttempts.deleteMany({ key: `email:${email}` });
}

/* ──────────────────────────────── Setup guesses ───────────────────────────── */

const setupKey = (ip: string) => `setup:${ip}`;

export function setupLockStatus(ip: string): Promise<LockStatus> {
  return lockStatus([setupKey(ip)], LOGIN_MAX_FAILURES);
}

export function recordSetupFailure(ip: string): Promise<void> {
  return record([setupKey(ip)]);
}

/* ──────────────────────────────── Emailed codes ───────────────────────────── */

// Keyed by the admin's email as well as the IP: codes only ever go to that one
// address, so spreading requests over many IPs doesn't buy more sends or guesses.
const sendKeys = (email: string, ip: string) => [`code-send:${email}`, `code-send-ip:${ip}`];
const guessKey = (email: string) => `code-guess:${email}`;

export function codeSendStatus(email: string, ip: string): Promise<LockStatus> {
  return lockStatus(sendKeys(email, ip), CODE_MAX_SENDS);
}

export function recordCodeSend(email: string, ip: string): Promise<void> {
  return record(sendKeys(email, ip));
}

export function codeGuessStatus(email: string): Promise<LockStatus> {
  return lockStatus([guessKey(email)], CODE_MAX_WRONG_GUESSES);
}

export function recordWrongCode(email: string): Promise<void> {
  return record([guessKey(email)]);
}
