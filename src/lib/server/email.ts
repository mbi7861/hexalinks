import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { COMPANY } from "@/data/site";

/**
 * Outgoing email for the admin panel (verification codes), over SMTP — works
 * with the cPanel mailbox on the hosting account, Gmail, Outlook, etc.
 *
 *   SMTP_HOST, SMTP_PORT (465 or 587), SMTP_USER, SMTP_PASS, MAIL_FROM
 *
 * Local development without SMTP: the code is printed in the dev-server
 * terminal instead. Production refuses to run without SMTP.
 */

export class EmailNotConfiguredError extends Error {
  constructor() {
    super("Email isn't configured on the server (SMTP_HOST, SMTP_USER, SMTP_PASS).");
    this.name = "EmailNotConfiguredError";
  }
}

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char);

export function isEmailConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

let transporter: Transporter | null = null;

function getTransporter(): Transporter {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT || 465);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

const PURPOSE_COPY = {
  setup: {
    subject: "Your admin setup code",
    intro: "Someone is creating the admin account for the website. Use this code to approve it.",
    outro: "Didn't start this? Ignore this email — without this code the account can't be created.",
  },
  login: {
    subject: "Your sign-in code",
    intro: "Someone signed in to the admin panel with your password from a new device. Enter this code to confirm it's you.",
    outro: "Didn't just sign in? Your password may be known to someone else — change it from the admin Account page.",
  },
} as const;

export async function sendAdminCode({
  to,
  code,
  purpose,
  minutes,
  accountEmail,
}: {
  to: string;
  code: string;
  purpose: keyof typeof PURPOSE_COPY;
  minutes: number;
  /** Setup: the admin email being registered, shown so the inbox owner knows what they approve. */
  accountEmail?: string;
}): Promise<void> {
  const copy = PURPOSE_COPY[purpose];
  const detail = accountEmail ? `Admin account email: ${accountEmail}` : "";

  if (!isEmailConfigured()) {
    if (process.env.NODE_ENV === "production") throw new EmailNotConfiguredError();
    console.info(`\n[admin] ${purpose} code for ${to}: ${code}  (SMTP not configured — shown here in development only)\n`);
    return;
  }

  const spaced = code.split("").join(" ");
  await getTransporter().sendMail({
    from: process.env.MAIL_FROM || `${COMPANY.name} Admin <${process.env.SMTP_USER}>`,
    to,
    subject: `${code} — ${copy.subject}`,
    text: `${copy.intro}\n${detail ? `${detail}\n` : ""}\n${code}\n\nThe code expires in ${minutes} minutes and works once.\n\n${copy.outro}\n`,
    html: `<!doctype html><html><body style="margin:0;background:#F7F7F5;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#242424">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:460px;background:#ffffff;border-radius:20px;border:1px solid rgba(36,36,36,0.08);padding:36px">
<tr><td style="font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#B5121B;font-weight:600">${COMPANY.name} · Admin</td></tr>
<tr><td style="padding-top:18px;font-size:22px;font-weight:600;letter-spacing:-0.3px">${copy.subject}</td></tr>
<tr><td style="padding-top:10px;font-size:15px;line-height:1.6;color:#5E5E5E">${copy.intro}</td></tr>${
      detail
        ? `<tr><td style="padding-top:8px;font-size:15px;line-height:1.6;color:#242424"><strong>${escapeHtml(detail)}</strong></td></tr>`
        : ""
    }
<tr><td align="center" style="padding:28px 0"><div style="display:inline-block;padding:18px 28px;border-radius:14px;background:linear-gradient(100deg,#B5121B,#E51B23);color:#ffffff;font-size:32px;font-weight:600;letter-spacing:6px;font-family:Menlo,Consolas,monospace">${spaced}</div></td></tr>
<tr><td style="font-size:14px;line-height:1.6;color:#5E5E5E">Expires in <strong style="color:#242424">${minutes} minutes</strong> and works once.</td></tr>
<tr><td style="padding-top:22px;border-top:1px solid rgba(36,36,36,0.08);margin-top:22px;font-size:13px;line-height:1.6;color:#8C8C8C">${copy.outro}</td></tr>
</table></td></tr></table></body></html>`,
  });
}

/* ────────────────────────────── Contact enquiries ─────────────────────────── */

/** Where contact-form enquiries go: CONTACT_TO_EMAIL, else the SMTP mailbox itself. */
export function enquiryInbox(): string | null {
  return process.env.CONTACT_TO_EMAIL?.trim() || process.env.SMTP_USER?.trim() || null;
}

/**
 * Emails a contact-form enquiry to the business inbox. Sent from the SMTP
 * mailbox (so SPF/DKIM pass) with Reply-To set to the visitor, so replying in
 * the inbox answers them directly. Every visitor-supplied value is escaped.
 */
export async function sendContactEnquiry({
  name,
  email,
  company,
  fields,
  message,
  text,
  receivedAt,
  flag,
  visitor,
}: {
  name: string;
  email: string;
  company: string;
  /** Prefix for the subject, e.g. "Possible spam". */
  flag?: string;
  /** Where and when it was sent from. */
  visitor?: { ip: string; location: string; timeZone: string; localTime: string };
  /** Labelled details shown above the message, e.g. Phone, Services, Budget. */
  fields: { label: string; value: string }[];
  message: string;
  /** Plain-text version of the whole enquiry. */
  text: string;
  receivedAt: Date;
}): Promise<void> {
  const to = enquiryInbox();
  if (!isEmailConfigured() || !to) throw new EmailNotConfiguredError();

  const oneLine = (value: string, max: number) => value.replace(/[\r\n]+/g, " ").trim().slice(0, max);
  const when = receivedAt.toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" });
  const subject = `${flag ? `[${flag}] ` : ""}New enquiry — ${oneLine(name, 80)}${company.trim() ? ` (${oneLine(company, 80)})` : ""}`;

  const visitorRows = visitor
    ? [
        { label: "Sent", value: `${when} (ET)` },
        { label: "Their local time", value: visitor.localTime },
        { label: "Time zone", value: visitor.timeZone },
        { label: "Location", value: visitor.location },
        { label: "IP address", value: visitor.ip },
      ]
    : [];
  const visitorText = visitorRows.length
    ? `\n\nVisitor details\n${visitorRows.map((row) => `${`${row.label}:`.padEnd(18)}${row.value}`).join("\n")}`
    : "";
  const visitorHtml = visitorRows
    .map(
      (row) =>
        `<tr><td style="padding:7px 0;width:140px;font-size:13px;color:#8C8C8C;vertical-align:top">${escapeHtml(row.label)}</td><td style="padding:7px 0;font-size:14px;color:#242424">${escapeHtml(row.value)}</td></tr>`
    )
    .join("");

  const rows = [{ label: "Name", value: name }, { label: "Email", value: email }, ...fields]
    .map(
      (field) =>
        `<tr><td style="padding:10px 0;border-bottom:1px solid rgba(36,36,36,0.06);width:120px;font-size:13px;color:#8C8C8C;vertical-align:top">${escapeHtml(field.label)}</td><td style="padding:10px 0;border-bottom:1px solid rgba(36,36,36,0.06);font-size:15px;color:#242424">${escapeHtml(field.value)}</td></tr>`
    )
    .join("");

  await getTransporter().sendMail({
    from: { name: `${COMPANY.name} Website`, address: process.env.SMTP_USER as string },
    to,
    replyTo: { name: oneLine(name, 80), address: email.trim() },
    subject,
    text: `${text}${visitorText}\n\n—\nSent from the contact form on ${COMPANY.url}/contact · ${when} (ET).\nReply to this email to answer ${oneLine(name, 80)} directly.\n`,
    html: `<!doctype html><html><body style="margin:0;background:#F7F7F5;font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#242424">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:20px;border:1px solid rgba(36,36,36,0.08);padding:36px">
<tr><td style="font-size:13px;letter-spacing:2px;text-transform:uppercase;color:#B5121B;font-weight:600">${COMPANY.name} · New enquiry</td></tr>
<tr><td style="padding-top:14px;font-size:24px;font-weight:600;letter-spacing:-0.4px">${escapeHtml(oneLine(name, 80))}${company.trim() ? `<span style="color:#8C8C8C;font-weight:500"> · ${escapeHtml(oneLine(company, 80))}</span>` : ""}</td></tr>
<tr><td style="padding-top:22px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table></td></tr>
<tr><td style="padding-top:24px;font-size:13px;color:#8C8C8C;text-transform:uppercase;letter-spacing:1.5px">Details</td></tr>
<tr><td style="padding-top:10px;font-size:15px;line-height:1.7;color:#242424;white-space:pre-wrap">${escapeHtml(message)}</td></tr>${
      visitorHtml
        ? `<tr><td style="padding-top:28px;font-size:13px;color:#8C8C8C;text-transform:uppercase;letter-spacing:1.5px">Visitor details</td></tr>
<tr><td style="padding-top:8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F7F5;border-radius:12px;padding:10px 16px">${visitorHtml}</table></td></tr>`
        : ""
    }
<tr><td style="padding-top:28px;border-top:1px solid rgba(36,36,36,0.08);font-size:13px;line-height:1.6;color:#8C8C8C">Sent from the contact form on ${escapeHtml(COMPANY.url)}/contact · ${escapeHtml(when)} (ET). Reply to this email to answer them directly.</td></tr>
</table></td></tr></table></body></html>`,
  });
}

