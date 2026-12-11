/**
 * Contact-form configuration.
 *
 * Fleet-size bands and service options live here so they can be adjusted without
 * touching the form. Set `SHOW_BUDGET_FIELD` to false to drop the budget
 * question entirely.
 */

export const SHOW_BUDGET_FIELD = true;

export interface InquiryOption {
  value: string;
  label: string;
}

export const serviceOptions: InquiryOption[] = [
  { value: "dispatch", label: "Truck Dispatching" },
  { value: "fleet", label: "Fleet Operations" },
  { value: "backoffice", label: "Back Office" },
  { value: "billing", label: "Billing & Invoicing" },
  { value: "drivers", label: "Driver Management" },
  { value: "compliance", label: "Compliance Admin" },
  { value: "other", label: "Other" },
];

/**
 * Fleet size. Stored in the payload's `budget` field (kept for API compatibility);
 * shown everywhere as "Fleet size".
 */
export const budgetOptions: InquiryOption[] = [
  { value: "1", label: "1 truck" },
  { value: "2-5", label: "2–5 trucks" },
  { value: "6-20", label: "6–20 trucks" },
  { value: "21-100", label: "21–100 trucks" },
  { value: "100-plus", label: "100+ trucks" },
];

/** Payload posted to /api/contact. */
export interface InquiryPayload {
  name: string;
  email: string;
  company: string;
  phone: string;
  services: string[];
  budget: string;
  message: string;
}

export const MESSAGE_MIN_LENGTH = 20;
export const MESSAGE_MAX_LENGTH = 4000;
