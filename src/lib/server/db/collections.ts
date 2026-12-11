import "server-only";
import type { Collection, ObjectId } from "mongodb";
import type { Project } from "@/data/portfolio";
import type { Post } from "@/data/journal";
import { getDb } from "@/lib/server/mongodb";
import type { OfferingGlyph, ServicePage } from "@/data/offerings";
import { LOGIN_WINDOW_MINUTES } from "@/lib/auth/constants";

/* ───────────────────────────────── Documents ──────────────────────────────── */

// Declared without `_id`: MongoDB adds it on insert; reads return WithId<…>.

/** The panel has exactly one admin — enforced by a unique index on `role`. */
export const ADMIN_ROLE = "owner" as const;

export interface AdminDoc {
  role: typeof ADMIN_ROLE;
  /** Sign-in name, lowercase. */
  username: string;
  /** Verified at setup; sign-in codes for new devices go here. */
  email: string;
  name: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
  passwordChangedAt: Date;
  lastLoginAt?: Date;
  /**
   * Proof that the setup inbox (ADMIN_EMAIL) approved this account: the setup
   * code sent there was entered. Sign-in is refused without it.
   */
  approval?: { by: string; approvedAt: Date };
}

/** An admin moved out of `admins` because it was never approved by the setup inbox. */
export interface UnapprovedAdminDoc extends AdminDoc {
  archivedAt: Date;
  reason: string;
}

export interface SessionDoc {
  /** sha256 of the cookie token — the token itself is never stored. */
  tokenHash: string;
  adminId: ObjectId;
  createdAt: Date;
  expiresAt: Date;
  lastSeenAt: Date;
  ip: string;
  userAgent: string;
}

/**
 * A 6-digit code emailed for setup or for signing in from a new device. The
 * hash mixes in a random challenge held only in the requesting browser's
 * cookie, so the code works only there — and a database leak can't be
 * brute-forced back into working codes.
 */
export interface EmailCodeDoc {
  /**
   * setup — one-time code to ADMIN_EMAIL approving creation of the admin account
   * login — code for a new device, sent to the admin's own email
   */
  purpose: "setup" | "login";
  challengeHash: string;
  codeHash: string;
  /** Where the code was sent. */
  email: string;
  /** Setup only: the admin's own email, typed on the setup page. */
  accountEmail?: string;
  adminId?: ObjectId;
  attempts: number;
  verifiedAt?: Date;
  lastSentAt: Date;
  ip: string;
  createdAt: Date;
  expiresAt: Date;
}

/** A browser that completed an email code check — skips the code for 30 days. */
export interface TrustedDeviceDoc {
  adminId: ObjectId;
  tokenHash: string;
  label: string;
  ip: string;
  createdAt: Date;
  lastUsedAt: Date;
  expiresAt: Date;
}

export interface LoginAttemptDoc {
  key: string;
  createdAt: Date;
}

export interface ServiceDoc {
  slug: string;
  title: string;
  description: string;
  glyph: OfferingGlyph;
  tags: string[];
  href: string;
  published: boolean;
  order: number;
  /** The service's own page, once one has been saved. */
  page?: ServicePageDoc;
  createdAt: Date;
  updatedAt: Date;
  updatedBy: string;
}

export interface ServicePageDoc extends ServicePage {
  /** When the page content was last saved — the sitemap lastmod. */
  editedAt: Date;
}

export interface ActivityDoc {
  at: Date;
  adminEmail: string;
  action: string;
  target: string;
}

/* ──────────────────────────────── Collections ─────────────────────────────── */

/**
 * One editable page section per document (e.g. _id "ai"). `content` is
 * validated with zod on every write and again on every read.
 */
export interface SectionDoc {
  _id: string;
  content: unknown;
  updatedAt: Date;
  updatedBy: string;
}

/** A portfolio case study (fields documented in src/data/portfolio.ts). */
export interface ProjectDoc extends Omit<Project, "editedAt"> {
  order: number;
  createdAt: Date;
  updatedAt: Date;
  /** Last editor save — not publish/feature toggles or reordering. Drives the sitemap lastmod. */
  editedAt?: Date;
  updatedBy: string;
}

/** A Journal article (fields documented in src/data/journal.ts); publishedAt stored as a Date. */
export interface PostDoc extends Omit<Post, "publishedAt"> {
  publishedAt: Date;
  createdAt: Date;
  updatedAt: Date;
  updatedBy: string;
  /**
   * When the article itself was last saved (not publish/feature toggles) —
   * the public dateModified. Missing on articles never re-saved since it was added.
   */
  editedAt?: Date;
}

export type EnquiryStatus = "new" | "read" | "archived";

/** A contact-form enquiry — kept so a lead survives even if its email fails. */
export interface EnquiryDoc {
  name: string;
  email: string;
  company: string;
  phone: string;
  /** Human labels, e.g. "Mobile Application". */
  services: string[];
  budget: string;
  message: string;
  visitor: { ip: string; location: string; timeZone: string; localTime: string };
  /** One spam signal fired (hidden field filled, or sent implausibly fast). */
  flagged: boolean;
  status: EnquiryStatus;
  delivery: { emailed: boolean; error?: string; at?: Date };
  createdAt: Date;
  updatedAt: Date;
  readAt?: Date;
}

export interface Collections {
  admins: Collection<AdminDoc>;
  unapprovedAdmins: Collection<UnapprovedAdminDoc>;
  sessions: Collection<SessionDoc>;
  loginAttempts: Collection<LoginAttemptDoc>;
  emailCodes: Collection<EmailCodeDoc>;
  devices: Collection<TrustedDeviceDoc>;
  services: Collection<ServiceDoc>;
  activity: Collection<ActivityDoc>;
  sections: Collection<SectionDoc>;
  projects: Collection<ProjectDoc>;
  enquiries: Collection<EnquiryDoc>;
  posts: Collection<PostDoc>;
}

declare global {
  // eslint-disable-next-line no-var
  var __hexalinksIndexes: Promise<void> | undefined;
}

/**
 * Typed collections. Indexes (uniques + TTLs) are created once per server
 * process on first use — idempotent, so it's safe on every deploy.
 */
export async function collections(): Promise<Collections> {
  const db = await getDb();
  const result: Collections = {
    admins: db.collection<AdminDoc>("admins"),
    unapprovedAdmins: db.collection<UnapprovedAdminDoc>("admins_unapproved"),
    sessions: db.collection<SessionDoc>("admin_sessions"),
    loginAttempts: db.collection<LoginAttemptDoc>("admin_login_attempts"),
    emailCodes: db.collection<EmailCodeDoc>("admin_email_codes"),
    devices: db.collection<TrustedDeviceDoc>("admin_trusted_devices"),
    services: db.collection<ServiceDoc>("services"),
    activity: db.collection<ActivityDoc>("admin_activity"),
    sections: db.collection<SectionDoc>("site_sections"),
    projects: db.collection<ProjectDoc>("projects"),
    enquiries: db.collection<EnquiryDoc>("enquiries"),
    posts: db.collection<PostDoc>("posts"),
  };

  if (!globalThis.__hexalinksIndexes) {
    globalThis.__hexalinksIndexes = Promise.all([
      result.admins.createIndex({ email: 1 }, { unique: true }),
      // Single-admin guarantee: a second admin document can never be inserted.
      result.admins.createIndex({ role: 1 }, { unique: true }),
      result.sessions.createIndex({ tokenHash: 1 }, { unique: true }),
      result.sessions.createIndex({ adminId: 1 }),
      // TTL: MongoDB deletes expired sessions on its own.
      result.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      result.loginAttempts.createIndex({ key: 1, createdAt: -1 }),
      result.loginAttempts.createIndex({ createdAt: 1 }, { expireAfterSeconds: LOGIN_WINDOW_MINUTES * 60 }),
      result.admins.createIndex({ username: 1 }, { unique: true }),
      result.emailCodes.createIndex({ challengeHash: 1 }, { unique: true }),
      result.emailCodes.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      result.devices.createIndex({ tokenHash: 1 }, { unique: true }),
      result.devices.createIndex({ adminId: 1 }),
      result.devices.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
      result.services.createIndex({ slug: 1 }, { unique: true }),
      result.services.createIndex({ order: 1 }),
      result.activity.createIndex({ at: -1 }),
      result.projects.createIndex({ slug: 1 }, { unique: true }),
      result.projects.createIndex({ order: 1 }),
      result.enquiries.createIndex({ status: 1, createdAt: -1 }),
      result.posts.createIndex({ slug: 1 }, { unique: true }),
      result.posts.createIndex({ published: 1, publishedAt: -1 }),
      // Privacy Policy: enquiries are deleted automatically after 24 months.
      result.enquiries.createIndex({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 730 }),
      result.activity.createIndex({ at: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 180 }),
    ])
      .then(() => undefined)
      .catch((error: unknown) => {
        globalThis.__hexalinksIndexes = undefined;
        throw error;
      });
  }
  await globalThis.__hexalinksIndexes;

  return result;
}
