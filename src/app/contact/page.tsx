import { createMetadata } from "@/lib/metadata";
import { schemaGraph, webPageSchema } from "@/lib/seo";
import JsonLd from "@/components/seo/JsonLd";
import PageHero from "@/components/experience/PageHero";
import { basedIn } from "@/data/site";
import ContactForm from "@/components/contact/ContactForm";
import ContactDetails from "@/components/contact/ContactDetails";

const TITLE = "Contact Hexalinks | Get a Truck Dispatcher";
const DESCRIPTION =
  "Talk to Hexalinks about truck dispatching, fleet operations and back-office support. Call (314) 414-4155 or email dispatch@hexalinks.co.";

export const metadata = createMetadata({
  absoluteTitle: TITLE,
  description: DESCRIPTION,
  path: "/contact",
});

export default function ContactPage() {
  return (
    <main data-surface="brand" className="relative overflow-x-clip text-ink">
      <JsonLd
        data={schemaGraph(
          ...webPageSchema({
            path: "/contact",
            name: TITLE,
            description: DESCRIPTION,
            type: "ContactPage",
            crumbs: [{ name: "Contact", path: "/contact" }],
          })
        )}
      />
      <PageHero
        compact
        id="contact-hero-heading"
        eyebrow={`Contact · ${basedIn}`}
        lines={[
          "Let's grow",
          <>
            your fleet <span className="nx-gradient-text">together.</span>
          </>,
        ]}
        lead="Tell us about your trucks, your lanes and where you need help. We'll put together the dispatch and back-office support that fits your operation."
      />

      <section className="pb-section" aria-labelledby="enquiry-heading">
        <div className="mx-auto max-w-shell px-gutter">
          <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-7">
              <h2 id="enquiry-heading" className="sr-only">
                Carrier enquiry form
              </h2>
              <ContactForm />
            </div>

            <div className="lg:col-span-5">
              <ContactDetails />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
