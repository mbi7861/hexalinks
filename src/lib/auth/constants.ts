/**
 * Admin auth constants. No Node APIs here — middleware (edge runtime) imports
 * this file too.
 */

export const ADMIN_SESSION_COOKIE = "nx_admin_session";

/** Cookie is scoped to the admin area only. */
export const ADMIN_COOKIE_PATH = "/admin";

/** Absolute session lifetime. */
export const SESSION_TTL_HOURS = 12;

/** Failed sign-ins allowed per email and per IP inside the window before locking. */
export const LOGIN_MAX_FAILURES = 5;
export const LOGIN_WINDOW_MINUTES = 15;

/** Cookie binding an emailed code to the browser that requested it. */
export const CHALLENGE_COOKIE = "nx_admin_challenge";
/** Cookie marking a browser that has passed an email code check. */
export const DEVICE_COOKIE = "nx_admin_device";

export const SETUP_CODE_MINUTES = 15;
export const LOGIN_CODE_MINUTES = 10;
/** Wrong guesses allowed per emailed code before it's burned. */
export const CODE_MAX_ATTEMPTS = 5;
/** Minimum gap between resends, and max sends per window. */
export const CODE_RESEND_SECONDS = 60;
export const CODE_MAX_SENDS = 5;
/**
 * Wrong codes allowed per admin email inside the login window, across every
 * code, browser and IP — the real cap on guessing (rotating IPs doesn't help).
 */
export const CODE_MAX_WRONG_GUESSES = 5;
export const TRUSTED_DEVICE_DAYS = 30;

/** Admin routes that don't require a session. */
export const PUBLIC_ADMIN_PATHS = ["/admin/login", "/admin/setup"];

/** Only same-site admin paths are allowed as a post-login destination. */
export function safeAdminRedirect(target: string | null | undefined): string {
  if (!target || !target.startsWith("/admin") || target.startsWith("//") || target.includes("\\")) {
    return "/admin";
  }
  return PUBLIC_ADMIN_PATHS.some((path) => target.startsWith(path)) ? "/admin" : target;
}
