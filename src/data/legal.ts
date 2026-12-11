import { CONTACT_INFO } from "@/data/site";
/**
 * Legal pages: Privacy Policy, Cookie Policy, Terms & Conditions.
 *
 * Written to match what the site actually does (checked against the code):
 * no analytics or advertising trackers, no cookies on the public site, a
 * contact form delivered by email, admin-only strictly necessary cookies, a
 * sound preference in localStorage, and third-party media (YouTube on click,
 * an external image CDN). Update these texts — and `updated` — whenever that
 * changes. They are a clear, honest baseline, not legal advice.
 */

export const LEGAL_EMAIL = CONTACT_INFO.email;
export const LEGAL_UPDATED = "December 12, 2026";

export type LegalBlock = { type: "p"; text: string } | { type: "list"; items: string[] } | { type: "table"; head: string[]; rows: string[][] };

export interface LegalSection {
  id: string;
  title: string;
  blocks: LegalBlock[];
}

export interface LegalDocument {
  path: "/privacy" | "/cookies" | "/terms";
  title: string;
  /** Short label for cross-links and the footer. */
  label: string;
  /** Page-hero headline, two lines; the last word of line two gets the brand gradient. */
  headline: [string, string];
  description: string;
  summary: string;
  /** Key points shown as a quick overview under the title. */
  highlights: { term: string; detail: string }[];
  sections: LegalSection[];
}

const p = (text: string): LegalBlock => ({ type: "p", text });
const list = (...items: string[]): LegalBlock => ({ type: "list", items });

export const privacyPolicy: LegalDocument = {
  path: "/privacy",
  title: "Privacy Policy",
  label: "Privacy",
  headline: ["Your information,", "handled honestly."],
  description: "How Hexalinks collects, uses and protects personal information sent through hexalinks.co. No analytics or ad trackers, and never sold.",
  summary:
    "We collect what you send us through the contact form — with the time, time zone and approximate location it came from — use it to reply to you, and never sell it. The public site runs no analytics or advertising trackers.",
  highlights: [
    { term: "What we collect", detail: "Your enquiry, plus its time, time zone and IP-based location" },
    { term: "Trackers", detail: "None — no analytics or ads" },
    { term: "Selling data", detail: "Never" },
    { term: "Your rights", detail: "Access, correct or delete — just email us" },
  ],
  sections: [
    {
      id: "who-we-are",
      title: "Who we are",
      blocks: [
        p(
          "Hexalinks (“Hexalinks”, “we”, “us”) is a truck dispatch and fleet back-office company serving carriers in the United States. We are responsible for the personal information collected through hexalinks.co (the “site”)."
        ),
        p(`For anything about this policy or your information, email ${LEGAL_EMAIL}.`),
      ],
    },
    {
      id: "information-we-collect",
      title: "Information we collect",
      blocks: [
        p("When you send an enquiry through the contact form, we receive:"),
        list(
          "Your name and email address (required)",
          "Your company name and phone number (optional)",
          "The services you're interested in and a budget range (optional)",
          "The project details you write in the message"
        ),
        p(
          "With each enquiry we also record the time it was sent, your device's time zone (reported by your browser), your IP address, and the approximate location that IP address suggests (city, region and country). This helps us reply at a sensible time for you and spot abuse."
        ),
        p(
          "When you visit the site, our hosting provider automatically records standard technical information in server logs — such as your IP address, browser type, the page requested and the time of the request. This is used to keep the site running and secure."
        ),
        p("We do not use analytics tools, advertising networks, tracking pixels or fingerprinting on the site."),
      ],
    },
    {
      id: "how-we-use-it",
      title: "How we use your information",
      blocks: [
        list(
          "To read and reply to your enquiry, and to discuss a possible project with you",
          "To prepare a proposal or agreement if you ask us to",
          "To keep the site secure — for example, limiting repeated form submissions from the same connection",
          "To meet legal, accounting or regulatory obligations"
        ),
        p("We don't send marketing emails unless you ask us to, and we never sell or rent personal information."),
      ],
    },
    {
      id: "legal-basis",
      title: "Legal basis",
      blocks: [
        p(
          "Where data-protection laws such as the GDPR apply, we rely on: your request (taking steps at your request before entering into a contract) to answer enquiries; our legitimate interests to keep the site secure and operate our business; and legal obligation where the law requires us to keep records."
        ),
      ],
    },
    {
      id: "how-enquiries-are-handled",
      title: "How enquiries are handled",
      blocks: [
        p(
          "Each enquiry is saved in our secure database and delivered by email to our business inbox, both over encrypted connections, so it isn't lost if one of them fails. Only authorised people at Hexalinks can read enquiries, through our password- and code-protected admin panel. Enquiries are not added to a mailing list."
        ),
        p(
          "Every enquiry passes two automated spam checks (a hidden form field and how quickly the form was sent). Anything that fails both is discarded; anything that fails one is kept and marked for a person to review. No other automated decisions are made about you."
        ),
      ],
    },
    {
      id: "sharing",
      title: "Who we share it with",
      blocks: [
        p("We share information only with service providers that help us run the site and our business, and only as needed:"),
        list(
          "Our web hosting and business email provider, which hosts the site and our inbox",
          "Our cloud database provider, which stores the site's content and the enquiries you send",
          "YouTube, only if you choose to play an embedded video (see our Cookie Policy)",
          "IP geolocation services (ipinfo.io, with ipwho.is as a backup), which receive your IP address when you send an enquiry so we can see its approximate location",
          "The content delivery network that serves project images and videos, which receives your IP address when your browser loads them"
        ),
        p("We may also disclose information if required by law, or to protect our rights, users or the public."),
      ],
    },
    {
      id: "international-transfers",
      title: "International transfers",
      blocks: [
        p(
          "Our providers may process information outside the United States, including in other countries whose data-protection laws differ from yours. Where that happens we rely on providers that apply appropriate security and contractual safeguards."
        ),
      ],
    },
    {
      id: "retention",
      title: "How long we keep it",
      blocks: [
        list(
          "Enquiries in our database: deleted automatically 24 months after they're sent, or sooner if you ask",
          "Enquiry emails in our inbox: kept for as long as needed to respond and follow up — normally up to 24 months — unless we start working together, in which case project records are kept for as long as the law and our agreement require",
          "Server logs: according to our hosting provider's standard retention",
          "Form rate-limiting data: held briefly in memory and discarded within minutes"
        ),
      ],
    },
    {
      id: "security",
      title: "Security",
      blocks: [
        p(
          "The site is served over HTTPS, email is sent over encrypted connections, and access to our systems is restricted to authorised people with strong authentication. No method of transmission or storage is completely secure, but we work to protect your information and will act promptly if something goes wrong."
        ),
      ],
    },
    {
      id: "your-rights",
      title: "Your rights",
      blocks: [
        p("Depending on where you live, you may have the right to:"),
        list(
          "Ask for a copy of the personal information we hold about you",
          "Ask us to correct or delete it",
          "Object to or restrict how we use it",
          "Withdraw consent where we rely on it",
          "Complain to your local data-protection authority"
        ),
        p(`To exercise any of these, email ${LEGAL_EMAIL}. We'll reply within 30 days, and may ask you to confirm your identity first. Using these rights is free.`),
        p("We don't sell or share personal information for advertising, so there is nothing to opt out of."),
      ],
    },
    {
      id: "breaches",
      title: "If something goes wrong",
      blocks: [
        p(
          "If a security incident affects your personal information in a way that puts you at risk, we'll tell you without undue delay and explain what happened and what we're doing about it, as the law requires."
        ),
      ],
    },
    {
      id: "children",
      title: "Children",
      blocks: [p("The site is intended for businesses and is not directed at children under 16. We don't knowingly collect their information.")],
    },
    {
      id: "changes",
      title: "Changes to this policy",
      blocks: [p("If we change how we handle personal information, we'll update this page and the “Last updated” date above.")],
    },
  ],
};

export const cookiePolicy: LegalDocument = {
  path: "/cookies",
  title: "Cookie Policy",
  label: "Cookies",
  headline: ["No trackers.", "Nothing to accept."],
  description: "Which cookies and browser storage hexalinks.co uses: no tracking, two settings saved in your browser, and YouTube cookies only if you play a video.",
  summary:
    "The public site sets no cookies and uses no tracking. Two small settings can be saved in your browser — your sound choice and that you've seen the cookie notice — and third-party cookies can only appear if you choose to play a YouTube video.",
  highlights: [
    { term: "Cookies for visitors", detail: "None" },
    { term: "Analytics & ads", detail: "None" },
    { term: "Saved in your browser", detail: "Sound setting and notice dismissal" },
    { term: "Consent banner", detail: "Not needed — nothing optional is set" },
  ],
  sections: [
    {
      id: "what-cookies-are",
      title: "What cookies are",
      blocks: [
        p(
          "Cookies are small text files a website stores in your browser. Similar technologies, such as localStorage, let a site remember a setting on your device. This policy covers both."
        ),
      ],
    },
    {
      id: "public-site",
      title: "Visiting the public site",
      blocks: [
        p("Browsing hexalinks.co does not set any cookies. We don't use analytics, advertising, social-media or tracking cookies."),
        p("Two small settings can be saved in your browser's localStorage so the site remembers them:"),
        {
          type: "table",
          head: ["Name", "Type", "Purpose", "Duration"],
          rows: [
            ["nx-sound", "localStorage", "Remembers whether interface sounds are on or off", "Until you clear your browser data"],
            ["nx-cookie-notice", "localStorage", "Remembers that you dismissed this site's cookie notice", "Until you clear your browser data"],
          ],
        },
        p("These never leave your device and aren't used to identify you. The cookie notice is informational only — there are no optional cookies to accept or reject."),
      ],
    },
    {
      id: "admin-area",
      title: "The admin area",
      blocks: [
        p(
          "The admin panel is only for authorised Hexalinks staff. When they sign in, it uses strictly necessary cookies that keep the account secure. These are limited to the /admin area, can't be read by JavaScript, and are never set for regular visitors:"
        ),
        {
          type: "table",
          head: ["Name", "Purpose", "Duration"],
          rows: [
            ["nx_admin_session", "Keeps an administrator signed in", "Up to 12 hours"],
            ["nx_admin_challenge", "Links an emailed verification code to the browser that requested it", "Up to 15 minutes"],
            ["nx_admin_device", "Remembers a device the administrator chose to trust", "Up to 30 days"],
          ],
        },
      ],
    },
    {
      id: "third-party-content",
      title: "Third-party content",
      blocks: [
        p(
          "Some case studies include YouTube videos. They load only when you press play, through YouTube's privacy-enhanced mode (youtube-nocookie.com). Once a video plays, YouTube may set its own cookies under Google's privacy policy."
        ),
        p(
          "Project images and videos are served from an external content delivery network. Loading them sends your browser's standard request information (such as your IP address) to that provider, but no cookies are set by us."
        ),
      ],
    },
    {
      id: "managing",
      title: "Managing cookies and storage",
      blocks: [
        p(
          "You can delete cookies and site data at any time in your browser settings, or block them entirely. Doing so won't affect how the public site works — you'd only need to turn sounds on again."
        ),
      ],
    },
    {
      id: "changes",
      title: "Changes to this policy",
      blocks: [
        p(
          "If we ever add cookies that aren't strictly necessary — for example analytics — we'll update this page first and ask for your consent where the law requires it."
        ),
      ],
    },
  ],
};

export const termsAndConditions: LegalDocument = {
  path: "/terms",
  title: "Terms & Conditions",
  label: "Terms",
  headline: ["Clear terms,", "in plain language."],
  description: "The terms for using hexalinks.co: using the site, our content, enquiries, disclaimers, limitation of liability and governing law (United States).",
  summary:
    "Use the site lawfully, respect our content, and treat it as general information. Project work is always governed by a separate written agreement — sending an enquiry doesn't create a contract.",
  highlights: [
    { term: "Applies to", detail: "Using hexalinks.co" },
    { term: "Project work", detail: "Separate written agreement" },
    { term: "Governing law", detail: "United States" },
    { term: "Questions", detail: LEGAL_EMAIL },
  ],
  sections: [
    {
      id: "agreement",
      title: "Agreement to these terms",
      blocks: [
        p(
          "These terms apply to your use of hexalinks.co (the “site”), operated by Hexalinks (“Hexalinks”, “we”, “us”). By using the site you agree to them. If you don't agree, please don't use the site."
        ),
      ],
    },
    {
      id: "use-of-the-site",
      title: "Using the site",
      blocks: [
        p("You may browse the site and share links to it. You agree not to:"),
        list(
          "Use the site for anything unlawful, fraudulent or harmful",
          "Try to gain unauthorised access to the site, its admin area or its systems, or interfere with how they work",
          "Scrape, copy or harvest content or data in bulk by automated means",
          "Send spam, malware or misleading information through the contact form"
        ),
      ],
    },
    {
      id: "content",
      title: "Our content",
      blocks: [
        p(
          "The site's text, design, graphics, code and branding belong to Hexalinks or its licensors and are protected by intellectual-property laws. You may not reproduce or reuse them without our written permission, except as the law allows."
        ),
        p(
          "Load board, broker, shipper and equipment brand names mentioned on the site belong to their respective owners and are used only to describe our services. Their mention doesn't imply endorsement or partnership."
        ),
      ],
    },
    {
      id: "enquiries-and-services",
      title: "Enquiries and services",
      blocks: [
        p(
          "Information on the site describes what we do in general terms. It isn't an offer, a quote or professional advice. Sending an enquiry doesn't create a contract or any obligation for either side."
        ),
        p("Any project, pricing, timeline or deliverable is agreed in a separate written proposal or contract, and those terms govern that work."),
        p("Please give accurate contact details when you send an enquiry, and don't include confidential or sensitive information you wouldn't want held in our inbox before an agreement is in place."),
      ],
    },
    {
      id: "third-party-links",
      title: "Links and third-party content",
      blocks: [
        p(
          "The site may link to or embed content from other services, such as YouTube or LinkedIn. We don't control them and aren't responsible for their content, availability or privacy practices."
        ),
      ],
    },
    {
      id: "disclaimer",
      title: "Disclaimer",
      blocks: [
        p(
          "We work to keep the site accurate and available, but it is provided “as is” and “as available”. To the extent the law allows, we make no warranties that it will be uninterrupted, error-free or free of harmful components, or that its information is complete or current."
        ),
      ],
    },
    {
      id: "liability",
      title: "Limitation of liability",
      blocks: [
        p(
          "To the extent the law allows, Hexalinks isn't liable for any indirect, incidental or consequential loss, or for loss of profit, data or business, arising from your use of the site. Nothing in these terms limits liability that cannot be limited by law."
        ),
      ],
    },
    {
      id: "privacy",
      title: "Privacy",
      blocks: [p("How we handle personal information is explained in our Privacy Policy and Cookie Policy.")],
    },
    {
      id: "governing-law",
      title: "Governing law",
      blocks: [
        p(
          "These terms are governed by the laws of the United States and the state in which Hexalinks is registered. Any dispute arising from them or from your use of the site will be subject to the courts of that state, unless the law of your country gives you the right to bring proceedings elsewhere."
        ),
      ],
    },
    {
      id: "general",
      title: "General",
      blocks: [
        p(
          "If any part of these terms is found unenforceable, the rest still applies. Not enforcing a term straight away doesn't mean we've waived it. These terms, with our Privacy Policy and Cookie Policy, are the whole agreement about using the site."
        ),
      ],
    },
    {
      id: "changes",
      title: "Changes to these terms",
      blocks: [p("We may update these terms from time to time. The “Last updated” date shows when they last changed; continuing to use the site means you accept the current version.")],
    },
    {
      id: "contact",
      title: "Contact",
      blocks: [p(`Questions about these terms? Email ${LEGAL_EMAIL}.`)],
    },
  ],
};

export const legalDocuments: LegalDocument[] = [privacyPolicy, cookiePolicy, termsAndConditions];
