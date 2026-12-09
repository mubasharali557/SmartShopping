import { getSiteContent } from "@/lib/catalog";
import { PageHeader } from "@/components/admin/ui";
import ContentEditor from "./ContentEditor";

export default async function ContentPage() {
  const content = await getSiteContent();
  return (
    <>
      <PageHeader title="Site content" description="Edit the text, images and store settings shown on your website." />
      <ContentEditor initial={content} />
    </>
  );
}
