import Reveal from "@/components/motion/Reveal";
import {
  CONTACT_INFO,
  COMPANY,
  RESPONSE_WINDOW,
  fullAddress,
  hasEmail,
  hasPhone,
  hasWhatsApp,
  phoneHref,
} from "@/data/site";

interface DetailProps {
  term: string;
  children: React.ReactNode;
}

function Detail({ term, children }: DetailProps) {
  return (
    <div className="border-t border-line py-5 first:border-t-0 first:pt-0">
      <dt className="text-eyebrow uppercase text-ink-faint">{term}</dt>
      <dd className="mt-2.5 text-[0.9375rem] leading-[1.55] text-ink">{children}</dd>
    </div>
  );
}

/**
 * Contact side panel. Sticky on desktop so it stays beside a long form.
 *
 * Every row is conditional on a verified value existing in `src/data/site.ts` —
 * an unconfirmed email or phone number simply doesn't render, rather than
 * showing a placeholder a visitor might try to use.
 */
export default function ContactDetails() {
  return (
    <Reveal delay={0.12} className="lg:sticky lg:top-32">
      <div className="nx-card p-7 md:p-8">
        <dl>
          <Detail term="Office">
            <address className="not-italic">
              {CONTACT_INFO.streetAddress ? (
                <>
                  {CONTACT_INFO.streetAddress}
                  <br />
                  {COMPANY.city} {COMPANY.region} {CONTACT_INFO.postalCode}
                  <br />
                  {COMPANY.country}
                </>
              ) : (
                fullAddress
              )}
            </address>
            <span className="mt-1 block text-[0.8125rem] text-ink-dim">Serving carriers across the United States</span>
            {COMPANY.timezone && (
              <span className="mt-1 block text-[0.8125rem] text-ink-dim">Working hours {COMPANY.timezone}</span>
            )}
          </Detail>

          {hasEmail && (
            <Detail term="Email">
              <a href={`mailto:${CONTACT_INFO.email}`} className="nx-underline inline-block [@media(pointer:coarse)]:-my-2.5 [@media(pointer:coarse)]:py-2.5">
                {CONTACT_INFO.email}
              </a>
            </Detail>
          )}

          {hasPhone && (
            <Detail term="Phone">
              <a
                href={phoneHref}
                className="nx-underline inline-block [@media(pointer:coarse)]:-my-2.5 [@media(pointer:coarse)]:py-2.5"
              >
                {CONTACT_INFO.phone}
              </a>
            </Detail>
          )}

          {hasWhatsApp && (
            <Detail term="WhatsApp">
              <a
                href={`https://wa.me/${CONTACT_INFO.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="nx-underline inline-block [@media(pointer:coarse)]:-my-2.5 [@media(pointer:coarse)]:py-2.5"
              >
                Message on WhatsApp ↗
              </a>
            </Detail>
          )}

          {CONTACT_INFO.linkedin && (
            <Detail term="LinkedIn">
              <a
                href={CONTACT_INFO.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="nx-underline inline-block [@media(pointer:coarse)]:-my-2.5 [@media(pointer:coarse)]:py-2.5"
              >
                {COMPANY.name} ↗
              </a>
            </Detail>
          )}

          <Detail term="Response">{RESPONSE_WINDOW}</Detail>
        </dl>
      </div>

      {/* What actually happens after the form is sent. */}
      <div className="mt-4 rounded-[1.25rem] border border-line bg-white p-7 md:p-8">
        <h2 className="text-eyebrow uppercase text-ink-faint">What happens next</h2>
        <ol className="mt-5 space-y-4">
          {[
            "We review your enquiry and call you back, usually within one business day.",
            "A short call about your trucks, equipment, lanes and the support you need.",
            "Onboarding: we collect your MC, insurance and equipment details and start booking loads.",
          ].map((step, i) => (
            <li key={step} className="flex gap-4">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line-strong text-[0.6875rem] tabular-nums text-ink-dim">
                {i + 1}
              </span>
              <span className="text-[0.9375rem] leading-[1.55] text-ink-dim">{step}</span>
            </li>
          ))}
        </ol>
      </div>
    </Reveal>
  );
}
