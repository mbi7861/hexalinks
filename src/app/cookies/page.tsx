import JsonLd from "@/components/seo/JsonLd";
import LegalPage from "@/components/legal/LegalPage";
import { legalDocuments, cookiePolicy } from "@/data/legal";
import { createMetadata } from "@/lib/metadata";
import { schemaGraph, webPageSchema } from "@/lib/seo";

export const metadata = createMetadata({
  title: cookiePolicy.title,
  description: cookiePolicy.description,
  path: cookiePolicy.path,
});

export default function Page() {
  return (
    <>
      <JsonLd
        data={schemaGraph(
          ...webPageSchema({
            path: cookiePolicy.path,
            name: cookiePolicy.title,
            description: cookiePolicy.description,
            crumbs: [{ name: cookiePolicy.title, path: cookiePolicy.path }],
          })
        )}
      />
      <LegalPage doc={cookiePolicy} others={legalDocuments
          .filter((doc) => doc.path !== cookiePolicy.path)
          .map(({ path, title, description }) => ({ path, title, description }))} />
    </>
  );
}
