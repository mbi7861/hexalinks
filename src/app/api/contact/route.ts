import { NextResponse } from "next/server";
import { emptyInquiry, formatInquiry, hasErrors, labelForBudget, labelForService, validateInquiry } from "@/lib/inquiry";
import { enquiryInbox, isEmailConfigured, sendContactEnquiry } from "@/lib/server/email";
import { recordDelivery, saveEnquiry } from "@/lib/server/enquiries-repo";
import { isDatabaseConfigured } from "@/lib/server/mongodb";
import type { InquiryPayload } from "@/data/inquiry";
import { COMPANY } from "@/data/site";

/**
 * Contact endpoint.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * DELIVERY IS NOT FAKED.
 *
 * The route forwards an enquiry through whichever transport is configured, and
 * returns HTTP 503 `not_configured` when none is. It never returns success for
 * a message it did not actually deliver — the form surfaces that state to the
 * visitor instead of quietly swallowing their enquiry.
 *
 * Transports, in order of preference (see `.env.example`):
 *
 *   1. SMTP — SMTP_HOST/SMTP_USER/SMTP_PASS (the same mailbox the admin panel
 *      uses). Enquiries go to CONTACT_TO_EMAIL, or the SMTP mailbox itself,
 *      with Reply-To set to the visitor.
 *
 *   2. CONTACT_WEBHOOK_URL
 *      Any endpoint that accepts a JSON POST — Slack incoming webhook, Zapier,
 *      Make, n8n, an internal CRM hook.
 *
 *   3. RESEND_API_KEY + CONTACT_TO_EMAIL  (optionally CONTACT_FROM_EMAIL)
 *      Sends the enquiry as an email through the Resend REST API.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Best-effort in-process throttle. Swap for a shared store behind >1 instance. */
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 5;
const attempts = new Map<string, number[]>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (attempts.get(key) ?? []).filter(
    (time) => now - time < RATE_LIMIT_WINDOW_MS
  );
  recent.push(now);
  attempts.set(key, recent);

  // Keep the map from growing without bound on a long-lived server.
  if (attempts.size > 5000) attempts.clear();

  return recent.length > RATE_LIMIT_MAX;
}

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
}

/** Faster than this from the form appearing to submit is almost certainly automated. */
const MIN_HUMAN_MS = 3000;

const isPrivateIp = (ip: string) =>
  ip === "unknown" || ip === "::1" || ip.startsWith("127.") || ip.startsWith("10.") || ip.startsWith("192.168.") ||
  /^172\.(1[6-9]|2\d|3[01])\./.test(ip) || /^f[cd]/i.test(ip) || ip.startsWith("::ffff:127.");

const countryName = (code?: string) => {
  if (!code) return undefined;
  try {
    return new Intl.DisplayNames(["en"], { type: "region" }).of(code.toUpperCase()) ?? code;
  } catch {
    return code;
  }
};

/**
 * Approximate location for an IP — city, region, country — plus the time zone
 * the IP suggests. ipinfo.io first (IPINFO_TOKEN raises its free limit), then
 * ipwho.is as a backup; each over HTTPS with a short timeout. Best effort: an
 * enquiry is never delayed or lost because a lookup failed. Disclosed in the
 * Privacy Policy.
 */
async function locate(ip: string): Promise<{ location: string; timeZone?: string; ip: string }> {
  // Local development: the request comes from localhost, so look up this
  // machine's own public connection instead — the email then looks like production.
  if (isPrivateIp(ip) && process.env.NODE_ENV === "development") {
    try {
      const response = await fetch("https://ipinfo.io/json", { signal: AbortSignal.timeout(2500), cache: "no-store" });
      const data = (await response.json()) as { ip?: string };
      if (data.ip && !isPrivateIp(data.ip)) {
        const found = await locate(data.ip);
        return { ...found, ip: `${data.ip} (your connection — local test)` };
      }
    } catch {
      // Fall through to "local network".
    }
  }
  if (isPrivateIp(ip)) return { location: "Local network (not a public address)", ip };

  const lookups: (() => Promise<{ city?: string; region?: string; country?: string; timeZone?: string } | null>)[] = [
    async () => {
      const token = process.env.IPINFO_TOKEN ? `?token=${encodeURIComponent(process.env.IPINFO_TOKEN)}` : "";
      const response = await fetch(`https://ipinfo.io/${encodeURIComponent(ip)}/json${token}`, { signal: AbortSignal.timeout(2500), cache: "no-store" });
      if (!response.ok) return null;
      const data = (await response.json()) as { city?: string; region?: string; country?: string; timezone?: string; bogon?: boolean };
      return data.bogon ? null : { city: data.city, region: data.region, country: countryName(data.country), timeZone: data.timezone };
    },
    async () => {
      const response = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, { signal: AbortSignal.timeout(2500), cache: "no-store" });
      if (!response.ok) return null;
      const data = (await response.json()) as { success?: boolean; city?: string; region?: string; country?: string; timezone?: { id?: string } };
      return data.success ? { city: data.city, region: data.region, country: data.country, timeZone: data.timezone?.id } : null;
    },
  ];

  for (const lookup of lookups) {
    try {
      const found = await lookup();
      const parts = found ? [found.city, found.region, found.country].filter((part): part is string => Boolean(part?.trim())) : [];
      if (found && parts.length) return { location: `${Array.from(new Set(parts)).join(", ")} (approximate, from IP)`, timeZone: found.timeZone, ip };
    } catch {
      // Try the next service.
    }
  }
  return { location: "Unknown", ip };
}

/** The visitor's local time, if their browser sent a valid IANA time zone. */
function visitorClock(timeZone: string, now: Date): { timeZone: string; localTime: string } {
  try {
    if (!timeZone || timeZone.length > 64) throw new Error("no zone");
    const localTime = now.toLocaleString("en-US", { timeZone, dateStyle: "medium", timeStyle: "short" });
    const offset = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "shortOffset" }).formatToParts(now).find((part) => part.type === "timeZoneName")?.value;
    return { timeZone: offset ? `${timeZone} (${offset})` : timeZone, localTime };
  } catch {
    return { timeZone: "Not shared", localTime: "Not shared" };
  }
}

function coerce(input: unknown): InquiryPayload & { website?: string; elapsedMs?: number; timeZone?: string } {
  const raw = (input ?? {}) as Record<string, unknown>;
  const text = (value: unknown) => (typeof value === "string" ? value : "");

  return {
    ...emptyInquiry(),
    name: text(raw.name),
    email: text(raw.email),
    company: text(raw.company),
    phone: text(raw.phone),
    budget: text(raw.budget),
    message: text(raw.message),
    services: Array.isArray(raw.services) ? raw.services.filter((s): s is string => typeof s === "string") : [],
    website: text(raw.website),
    elapsedMs: typeof raw.elapsedMs === "number" && Number.isFinite(raw.elapsedMs) ? raw.elapsedMs : undefined,
    timeZone: text(raw.timeZone),
  };
}

type Visitor = { ip: string; location: string; timeZone: string; localTime: string };

function enquiryFields(payload: InquiryPayload) {
  return [
    ...(payload.company.trim() ? [{ label: "Company", value: payload.company.trim() }] : []),
    ...(payload.phone.trim() ? [{ label: "Phone", value: payload.phone.trim() }] : []),
    ...(payload.services.length ? [{ label: "Services", value: payload.services.map(labelForService).join(", ") }] : []),
    ...(payload.budget ? [{ label: "Fleet size", value: labelForBudget(payload.budget) }] : []),
  ];
}

async function deliverViaSmtp(payload: InquiryPayload, flag: string | undefined, visitor: Visitor, receivedAt: Date) {
  await sendContactEnquiry({
    name: payload.name.trim(),
    email: payload.email.trim(),
    company: payload.company.trim(),
    fields: enquiryFields(payload),
    message: payload.message.trim(),
    text: formatInquiry(payload),
    receivedAt,
    flag,
    visitor,
  });
}

async function deliverViaWebhook(url: string, payload: InquiryPayload) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      source: `${COMPANY.name} website — /contact`,
      receivedAt: new Date().toISOString(),
      text: formatInquiry(payload),
      ...payload,
    }),
  });

  if (!response.ok) {
    throw new Error(`Webhook responded ${response.status}`);
  }
}

async function deliverViaResend(payload: InquiryPayload) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM_EMAIL || "Website <onboarding@resend.dev>",
      to: [process.env.CONTACT_TO_EMAIL],
      reply_to: payload.email.trim(),
      subject: `New carrier enquiry — ${payload.name.trim()}`,
      text: formatInquiry(payload),
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Resend responded ${response.status} ${detail}`.trim());
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, code: "bad_request", message: "Expected a JSON body." },
      { status: 400 }
    );
  }

  const payload = coerce(body);

  // Spam signals. A filled trap alone isn't proof — browser autofill can fill
  // hidden fields — and speed alone isn't either. Only when both agree is the
  // message dropped (with a quiet success, so a bot learns nothing). With one
  // signal, it's delivered flagged, so a real person's enquiry is never lost.
  const trapFilled = Boolean(payload.website?.trim());
  const tooFast = payload.elapsedMs !== undefined && payload.elapsedMs < MIN_HUMAN_MS;
  if (trapFilled && tooFast) {
    console.warn(`[contact] dropped as spam (trap filled, sent after ${payload.elapsedMs}ms)`);
    return NextResponse.json({ ok: true }, { status: 200 });
  }
  const flag = trapFilled || tooFast ? "Possible spam" : undefined;

  const inquiry: InquiryPayload = {
    name: payload.name,
    email: payload.email,
    company: payload.company,
    phone: payload.phone,
    services: payload.services,
    budget: payload.budget,
    message: payload.message,
  };

  const errors = validateInquiry(inquiry);
  if (hasErrors(errors)) {
    return NextResponse.json(
      { ok: false, code: "invalid", message: "Some fields need attention.", errors },
      { status: 422 }
    );
  }

  if (isRateLimited(clientKey(request))) {
    return NextResponse.json(
      {
        ok: false,
        code: "rate_limited",
        message: "That's a few messages in a short window. Please try again shortly.",
      },
      { status: 429 }
    );
  }

  const canUseSmtp = isEmailConfigured() && Boolean(enquiryInbox());
  const webhookUrl = process.env.CONTACT_WEBHOOK_URL;
  const canUseResend = Boolean(process.env.RESEND_API_KEY && process.env.CONTACT_TO_EMAIL);

  const canStore = isDatabaseConfigured();

  if (!canUseSmtp && !webhookUrl && !canUseResend && !canStore) {
    // No transport configured. Say so plainly rather than faking a success.
    return NextResponse.json(
      {
        ok: false,
        code: "not_configured",
        message:
          "This form isn't connected to an inbox yet, so your message was not sent.",
      },
      { status: 503 }
    );
  }

  // Where and when it came from — shared by the saved copy and the email.
  const receivedAt = new Date();
  const located = await locate(clientKey(request));
  const visitor: Visitor = {
    ip: located.ip,
    location: located.location,
    // The browser's own time zone is best; the IP's is the fallback.
    ...visitorClock(payload.timeZone || located.timeZone || "", receivedAt),
  };

  // 1. Save first, so the lead survives whatever happens to the email.
  let savedId: string | null = null;
  if (canStore) {
    try {
      savedId = await saveEnquiry({
        name: inquiry.name.trim(),
        email: inquiry.email.trim(),
        company: inquiry.company.trim(),
        phone: inquiry.phone.trim(),
        services: inquiry.services.map(labelForService),
        budget: inquiry.budget ? labelForBudget(inquiry.budget) : "",
        message: inquiry.message.trim(),
        visitor,
        flagged: Boolean(flag),
      });
    } catch (error) {
      console.error("[contact] saving the enquiry failed:", error);
    }
  }

  // 2. Then notify the inbox.
  let emailed = false;
  let deliveryError: string | undefined;
  if (canUseSmtp || webhookUrl || canUseResend) {
    try {
      if (canUseSmtp) {
        await deliverViaSmtp(inquiry, flag, visitor, receivedAt);
      } else if (webhookUrl) {
        await deliverViaWebhook(webhookUrl, inquiry);
      } else {
        await deliverViaResend(inquiry);
      }
      emailed = true;
    } catch (error) {
      deliveryError = error instanceof Error ? error.message : "Delivery failed";
      console.error("[contact] delivery failed:", error);
    }
  } else {
    deliveryError = "No email delivery configured";
  }

  if (savedId) {
    await recordDelivery(savedId, emailed, deliveryError).catch((error) => console.error("[contact] recording delivery failed:", error));
  }

  // Only a total failure — not saved and not delivered — is reported to the visitor.
  if (!savedId && !emailed) {
    return NextResponse.json(
      {
        ok: false,
        code: "delivery_failed",
        message: "We couldn't deliver your message. Please try again.",
      },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true }, { status: 200 });
}
