import { servicePagePath, type Offering, type ServicePage } from "@/data/offerings";
import type { PostBlock } from "@/data/journal";

/**
 * STATIC services — used while the site runs without a database (see .env).
 * services-repo.ts returns these as its fallback, so the home page, /services
 * and /services/<slug> all render from this file. Edit freely.
 */

interface StaticService {
  title: string;
  description: string;
  glyph: Offering["glyph"];
  tags: string[];
  page: Omit<ServicePage, "published" | "projects" | "posts">;
}

const list = (items: string[]): PostBlock => ({ type: "list", style: "bullet", items });
const p = (text: string): PostBlock => ({ type: "paragraph", text });
const h = (text: string): PostBlock => ({ type: "heading", text, level: 2 });

const scopeNote: PostBlock = {
  type: "callout",
  tone: "info",
  title: "Flexible scope",
  text: "Take this service on its own or combine it with dispatch, fleet operations and back-office support. We agree the scope with every carrier up front.",
};

export const STATIC_SERVICES: StaticService[] = [
  {
    title: "Truck Dispatching",
    description: "Load sourcing, booking and rate negotiation that keeps your trucks loaded on the lanes you want.",
    glyph: "truck",
    tags: ["Load boards", "Rate negotiation", "Broker communication", "Backhauls"],
    page: {
      slug: "truck-dispatching",
      heading: "Truck Dispatching Services",
      intro:
        "Finding profitable freight and keeping trucks moving is the core of every trucking business. Our dispatchers search the load boards, negotiate with brokers and book loads that fit your equipment, lanes and home-time plans.",
      blocks: [
        h("What's included"),
        list([
          "Load sourcing through DAT, Truckstop and other load boards",
          "Load booking and confirmation",
          "Rate negotiation with brokers",
          "Lane planning and market research",
          "Deadhead mileage optimization",
          "Pickup and delivery scheduling",
          "Load tracking and status updates",
          "Rate confirmation management",
          "Detention, layover and TONU requests",
          "Reload planning and backhaul coordination",
          "Dedicated and contract freight coordination",
        ]),
        h("How a load moves with us"),
        p(
          "We search available freight, evaluate the rate against your requirements and negotiate with the broker. You approve the load before anything is booked. Once it's confirmed we send pickup and delivery instructions to the driver, track progress and collect the paperwork when it delivers."
        ),
        scopeNote,
      ],
      enquiry: "dispatch",
      seoTitle: "Truck Dispatching Services for Owner-Operators & Fleets | Hexalinks",
      seoDescription:
        "Hexalinks truck dispatchers source loads, negotiate rates with brokers and keep your trucks moving — for owner-operators, small fleets and growing carriers.",
    },
  },
  {
    title: "Fleet Operations Management",
    description: "Day-to-day fleet coordination, utilization tracking and maintenance scheduling for growing carriers.",
    glyph: "route",
    tags: ["Fleet scheduling", "Utilization", "Maintenance", "Reporting"],
    page: {
      slug: "fleet-operations-management",
      heading: "Fleet Operations Management",
      intro:
        "We manage the operational side of your fleet — trucks, trailers, drivers and schedules — so productivity goes up and downtime goes down.",
      blocks: [
        h("Fleet operations"),
        list([
          "Daily fleet operations management",
          "Driver dispatch coordination",
          "Truck and trailer utilization monitoring",
          "Fleet scheduling and planning",
          "Truck location and status monitoring",
          "Mileage and productivity tracking",
          "Fleet performance reporting",
          "Operational cost tracking",
          "Fleet expansion and onboarding support",
        ]),
        h("Maintenance & equipment coordination"),
        list([
          "Preventive maintenance scheduling",
          "Oil change and service reminders",
          "Tire maintenance tracking",
          "Repair and breakdown coordination",
          "Vendor and repair-shop coordination",
          "Equipment registration and renewal reminders",
          "Maintenance history and expense records",
          "Equipment downtime reporting",
        ]),
        scopeNote,
      ],
      enquiry: "fleet",
      seoTitle: "Fleet Operations Management for Trucking Companies | Hexalinks",
      seoDescription:
        "Outsourced fleet operations: scheduling, utilization tracking, maintenance coordination and performance reporting for trucking fleets of any size.",
    },
  },
  {
    title: "Transportation Back Office",
    description: "Carrier packets, broker setup, BOLs, PODs and the daily admin that keeps a trucking company organized.",
    glyph: "document",
    tags: ["Carrier packets", "Broker setup", "BOL & POD", "Weekly reports"],
    page: {
      slug: "transportation-back-office",
      heading: "Transportation Back-Office Support",
      intro:
        "Administrative support that keeps trucking companies organized and running smoothly — without building a full in-house office.",
      blocks: [
        h("Back-office support"),
        list([
          "Daily administrative operations",
          "Broker and carrier setup",
          "Carrier packet preparation and processing",
          "Document collection and verification",
          "Rate confirmation processing",
          "BOL and POD management",
          "Document organization and record keeping",
          "Email and phone communication with brokers and customers",
          "Weekly operational reports",
        ]),
        h("Broker & carrier management"),
        list([
          "Broker relationship management",
          "Broker onboarding and setup",
          "Broker credit and payment-term checks",
          "Load confirmation verification",
          "Factoring company coordination",
          "Claims and dispute documentation support",
        ]),
        scopeNote,
      ],
      enquiry: "backoffice",
      seoTitle: "Trucking Back-Office Support & Carrier Admin | Hexalinks",
      seoDescription:
        "Outsourced trucking back office: carrier packets, broker setup, rate confirmations, BOL/POD management and weekly operational reporting.",
    },
  },
  {
    title: "Billing, Invoicing & Collections",
    description: "Freight invoices out on time, payments followed up and revenue reported every week.",
    glyph: "invoice",
    tags: ["Freight invoicing", "Factoring", "Payment follow-up", "Revenue per mile"],
    page: {
      slug: "billing-invoicing-collections",
      heading: "Trucking Billing, Invoicing & Collections",
      intro:
        "Delivered loads only count when they're paid. We prepare and submit invoices, chase outstanding payments and give you a clear weekly picture of revenue.",
      blocks: [
        h("What's included"),
        list([
          "Freight invoice preparation",
          "Invoice submission to brokers or factoring companies",
          "POD and BOL verification",
          "Outstanding invoice tracking and payment follow-ups",
          "Detention and layover billing",
          "Lumper reimbursement documentation",
          "Accounts receivable support and accounts payable coordination",
          "Expense, fuel and operational cost reporting",
          "Weekly revenue reports and revenue-per-mile calculations",
          "Basic profitability reporting",
        ]),
        scopeNote,
      ],
      enquiry: "billing",
      seoTitle: "Trucking Invoicing, Billing & Payment Follow-Up | Hexalinks",
      seoDescription:
        "Freight invoicing, factoring submissions, detention billing and payment follow-ups, with weekly revenue reports for carriers.",
    },
  },
  {
    title: "Driver Management & Recruitment",
    description: "Driver coordination, onboarding and recruiting support, from daily load assignments to home-time planning.",
    glyph: "people",
    tags: ["Driver coordination", "HOS & ELD", "Onboarding", "Recruiting"],
    page: {
      slug: "driver-management",
      heading: "Driver Management & Recruitment Support",
      intro:
        "Good drivers stay where communication is clear and plans are reliable. We coordinate your drivers day to day and help you bring new ones on board.",
      blocks: [
        h("Driver coordination"),
        list([
          "Daily load assignment",
          "Pickup and delivery coordination",
          "Driver communication and support",
          "Driver schedule management and home-time planning",
          "Hours of Service (HOS) monitoring support",
          "ELD and GPS status coordination",
          "Delivery confirmation",
          "Driver performance tracking and issue resolution",
        ]),
        h("Recruitment & onboarding"),
        list([
          "Driver recruitment assistance",
          "Candidate screening coordination",
          "Driver application processing",
          "Onboarding coordination and employment documentation",
          "Driver qualification file organization",
          "Driver availability tracking",
        ]),
        scopeNote,
      ],
      enquiry: "drivers",
      seoTitle: "Driver Coordination & Recruitment for Trucking Fleets | Hexalinks",
      seoDescription:
        "Daily driver coordination, HOS and ELD monitoring support, home-time planning and driver recruitment and onboarding for trucking fleets.",
    },
  },
  {
    title: "Safety & Compliance Admin",
    description: "Document tracking, renewal reminders and audit preparation, so nothing expires on your watch.",
    glyph: "shield",
    tags: ["DQ files", "Renewal reminders", "DOT records", "Audit prep"],
    page: {
      slug: "safety-compliance-admin",
      heading: "Safety & Compliance Administrative Support",
      intro:
        "Missed renewals and missing records cost money. We keep your compliance paperwork organized and remind you before anything expires.",
      blocks: [
        h("What's included"),
        list([
          "Driver qualification file documentation assistance",
          "License and insurance document tracking",
          "Registration and permit expiration reminders",
          "Medical certificate expiration tracking",
          "Vehicle inspection record organization",
          "ELD documentation coordination",
          "DOT compliance record management support",
          "Safety documentation organization",
          "Audit preparation assistance",
        ]),
        {
          type: "callout",
          tone: "warning",
          title: "Administrative support only",
          text: "These are administrative and coordination services. They don't replace a carrier's own legal compliance obligations or qualified safety personnel.",
        },
      ],
      enquiry: "compliance",
      seoTitle: "Trucking Safety & Compliance Admin Support | Hexalinks",
      seoDescription:
        "DQ file assistance, license, insurance and permit renewal tracking, DOT record organization and audit preparation for carriers.",
    },
  },
];

/** The services as the public site's offering cards. */
export const STATIC_OFFERINGS: Offering[] = STATIC_SERVICES.map((service, index) => ({
  index: String(index + 1).padStart(2, "0"),
  title: service.title,
  description: service.description,
  glyph: service.glyph,
  tags: service.tags,
  page: servicePagePath(service.page.slug),
}));

/** The services' own pages, in display order. */
export const STATIC_SERVICE_PAGES = STATIC_SERVICES.map((service) => ({
  ...service.page,
  published: true,
  projects: [] as string[],
  posts: [] as string[],
  title: service.title,
  description: service.description,
  tags: service.tags,
  editedAt: "2026-12-12",
}));
