import JsonLd from "@/components/seo/JsonLd";
import LegalPage from "@/components/legal/LegalPage";
import { legalDocuments, termsAndConditions } from "@/data/legal";
import { createMetadata } from "@/lib/metadata";
import { schemaGraph, webPageSchema } from "@/lib/seo";

export const metadata = createMetadata({
  title: termsAndConditions.title,
  description: termsAndConditions.description,
  path: termsAndConditions.path,
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={schemaGraph(
          ...webPageSchema({
            path: termsAndConditions.path,
            name: termsAndConditions.title,
            description: termsAndConditions.description,
            crumbs: [{ name: termsAndConditions.title, path: termsAndConditions.path }],
          })
        )}
      />
      <LegalPage doc={termsAndConditions} others={legalDocuments
          .filter((doc) => doc.path !== termsAndConditions.path)
          .map(({ path, title, description }) => ({ path, title, description }))} />
    </>
  );
}
