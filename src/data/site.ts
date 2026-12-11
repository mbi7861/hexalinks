/**
 * Hexalinks — single source of truth for company + contact facts.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ACCURACY RULE
 * Only put values in here that the owner has confirmed. Anything unconfirmed
 * stays as an empty string — the UI hides any field that is empty rather than
 * render a placeholder. Never invent an address, headcount, load count, client
 * name or award.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export interface ContactInfo {
  /** Public inbox (confirmed by the owner). Empty = the UI hides the email row. */
  email: string;
  /** Public number in display form (confirmed by the owner). Empty = hidden. */
  phone: string;
  /** Digits only with country code, no "+" — used to build the wa.me link. Empty = hidden. */
  whatsapp: string;
  /** Short location line shown in the footer / menu. */
  location: string;
  /** Street and postcode. Empty = location line only everywhere. */
  streetAddress: string;
  postalCode: string;
  /** Company LinkedIn page. Empty = hidden. */
  linkedin: string;
}

export const CONTACT_INFO: ContactInfo = {
  email: "dispatch@hexalinks.co",
  phone: "+1 (314) 414-4155",
  whatsapp: "",
  location: "New York, NY — serving carriers across the United States",
  streetAddress: "30 W. 26th Street, Sixth Floor",
  postalCode: "10010",
  linkedin: "",
};

export const COMPANY = {
  name: "Hexalinks",
  shortName: "Hexalinks",
  positioning: "Dispatch, Fleet Operations, Back Office",
  industry: "Truck Dispatch & Fleet Back-Office",
  /** Year founded — empty until confirmed (hidden where empty). */
  founded: "",
  city: "New York",
  region: "NY",
  country: "United States",
  countryCode: "US",
  /** Shown as "Working hours" — empty until confirmed (hidden where empty). */
  timezone: "",
  /** Must match a team member's name so the schema links to their Person. Empty = omitted. */
  founder: "",
  /** Where clients are, as schema.org places. */
  areaServed: [{ type: "Country", name: "United States" }],
  url: "https://hexalinks.co",
  /** Short descriptor used in metadata + the footer. */
  summary:
    "Truck dispatching, fleet operations and transportation back-office support for owner-operators and growing fleets.",
  /** Longer descriptor. */
  about:
    "Hexalinks provides comprehensive fleet management, dispatching and transportation back-office solutions designed to help trucking companies operate more efficiently and profitably. Our team handles the day-to-day operational work of a fleet — load sourcing and booking, rate negotiation, driver coordination, route planning, broker communication, paperwork, invoicing, billing and payment follow-ups — so carriers can focus on sustainable growth.",
} as const;

/** "City, Country" when the city is confirmed, otherwise just the country. */
export const basedIn = COMPANY.city ? `${COMPANY.city}, ${COMPANY.region}` : COMPANY.country;

export interface SocialLink {
  label: string;
  href: string;
}

/** Only links that have been verified to exist and belong to Hexalinks. */
export const SOCIAL_LINKS: SocialLink[] = [{ label: "LinkedIn", href: CONTACT_INFO.linkedin }].filter((link) => link.href);

/** Typical first-response window. Change or blank this if it isn't accurate. */
export const RESPONSE_WINDOW = "We reply to every carrier enquiry within one business day.";

/** Convenience helpers — components use these so empty values never render. */
export const hasEmail = CONTACT_INFO.email.length > 0;
export const hasPhone = CONTACT_INFO.phone.length > 0;
export const hasWhatsApp = CONTACT_INFO.whatsapp.length > 0;

/** tel: link target, digits only. */
export const phoneHref = `tel:${CONTACT_INFO.phone.replace(/[^\d+]/g, "")}`;

/** Full street address when confirmed, otherwise the location line. US format: "Street, City, ST 10010, United States". */
export const fullAddress = CONTACT_INFO.streetAddress
  ? `${CONTACT_INFO.streetAddress}, ${COMPANY.city}, ${COMPANY.region} ${CONTACT_INFO.postalCode}, ${COMPANY.country}`
  : CONTACT_INFO.location;
