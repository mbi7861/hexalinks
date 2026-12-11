import {
  MESSAGE_MAX_LENGTH,
  MESSAGE_MIN_LENGTH,
  budgetOptions,
  serviceOptions,
  type InquiryPayload,
} from "@/data/inquiry";

export type InquiryField = keyof InquiryPayload;
export type InquiryErrors = Partial<Record<InquiryField, string>>;

/** Pragmatic address check — the real validation is the reply landing. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

/** Rejects the obvious free-mail domains for a "work email" field. */
const CONSUMER_DOMAINS = new Set([
  "gmail.com",
  "yahoo.com",
  "hotmail.com",
  "outlook.com",
  "icloud.com",
]);

export function emptyInquiry(): InquiryPayload {
  return {
    name: "",
    email: "",
    company: "",
    phone: "",
    services: [],
    budget: "",
    message: "",
  };
}

/**
 * Single validation pass shared by the browser and the API route, so the client
 * can never submit something the server would reject for a different reason.
 * `soft` warnings (a personal email address) never block submission.
 */
export function validateInquiry(payload: InquiryPayload): InquiryErrors {
  const errors: InquiryErrors = {};

  const name = payload.name.trim();
  if (!name) {
    errors.name = "Please tell us your name.";
  } else if (name.length < 2) {
    errors.name = "That looks too short — please enter your full name.";
  }

  const email = payload.email.trim();
  if (!email) {
    errors.email = "We need an email address to reply to.";
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "That doesn't look like a valid email address.";
  }

  if (payload.phone.trim() && payload.phone.trim().replace(/[^\d]/g, "").length < 7) {
    errors.phone = "Please enter a complete phone number, or leave this blank.";
  }

  const validServices = new Set(serviceOptions.map((option) => option.value));
  if (payload.services.some((service) => !validServices.has(service))) {
    errors.services = "One of the selected options isn't recognised.";
  }

  const validBudgets = new Set(budgetOptions.map((option) => option.value));
  if (payload.budget && !validBudgets.has(payload.budget)) {
    errors.budget = "Please choose one of the listed fleet sizes.";
  }

  const message = payload.message.trim();
  if (!message) {
    errors.message = "Please tell us a little about your operation.";
  } else if (message.length < MESSAGE_MIN_LENGTH) {
    errors.message = `A few more details would help — at least ${MESSAGE_MIN_LENGTH} characters.`;
  } else if (message.length > MESSAGE_MAX_LENGTH) {
    errors.message = `Please keep this under ${MESSAGE_MAX_LENGTH} characters.`;
  }

  return errors;
}

/** Non-blocking hint shown under the email field. */
export function emailHint(email: string): string | null {
  const domain = email.trim().split("@")[1]?.toLowerCase();
  if (domain && CONSUMER_DOMAINS.has(domain)) {
    return "A work email helps us route your enquiry — a personal one is fine too.";
  }
  return null;
}

export function hasErrors(errors: InquiryErrors): boolean {
  return Object.keys(errors).length > 0;
}

/** Human-readable labels, used for the email body and the copy-to-clipboard fallback. */
export function labelForService(value: string): string {
  return serviceOptions.find((option) => option.value === value)?.label ?? value;
}

export function labelForBudget(value: string): string {
  return budgetOptions.find((option) => option.value === value)?.label ?? value;
}

/** Plain-text rendering of an enquiry — used for delivery and for the fallback. */
export function formatInquiry(payload: InquiryPayload): string {
  const lines = [
    `Name:     ${payload.name.trim()}`,
    `Email:    ${payload.email.trim()}`,
  ];
  if (payload.company.trim()) lines.push(`Company:  ${payload.company.trim()}`);
  if (payload.phone.trim()) lines.push(`Phone:    ${payload.phone.trim()}`);
  if (payload.services.length > 0) {
    lines.push(`Services: ${payload.services.map(labelForService).join(", ")}`);
  }
  if (payload.budget) lines.push(`Fleet:    ${labelForBudget(payload.budget)}`);
  lines.push("", "Details:", payload.message.trim());
  return lines.join("\n");
}
