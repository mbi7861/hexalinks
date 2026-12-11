import JsonLd from "@/components/seo/JsonLd";
import LegalPage from "@/components/legal/LegalPage";
import { legalDocuments, privacyPolicy } from "@/data/legal";
import { createMetadata } from "@/lib/metadata";
import { schemaGraph, webPageSchema } from "@/lib/seo";

export const metadata = createMetadata({
  title: privacyPolicy.title,
  description: privacyPolicy.description,
  path: privacyPolicy.path,
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={schemaGraph(
          ...webPageSchema({
            path: privacyPolicy.path,
            name: privacyPolicy.title,
            description: privacyPolicy.description,
            crumbs: [{ name: privacyPolicy.title, path: privacyPolicy.path }],
          })
        )}
      />
      <LegalPage doc={privacyPolicy} others={legalDocuments
          .filter((doc) => doc.path !== privacyPolicy.path)
          .map(({ path, title, description }) => ({ path, title, description }))} />
    </>
  );
}
