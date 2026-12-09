import Link from "next/link";
import Navbar from "@/components/store/Navbar";
import Footer from "@/components/store/Footer";
import RevealOnScroll from "@/components/store/RevealOnScroll";
import { getSiteContent, listCategories } from "@/lib/catalog";

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const [content, categories] = await Promise.all([getSiteContent(), listCategories({ nav: true })]);
  const navCategories = categories.map(({ id, name, slug }) => ({ id, name, slug }));
  const { announcement } = content;

  return (
    <div className="flex min-h-screen flex-col">
      {announcement.enabled && announcement.text && (
        <div className="bg-ink px-4 py-2.5 text-center text-xs font-medium tracking-wide text-white sm:text-[13px]">
          {announcement.link ? (
            <Link href={announcement.link} className="hover:underline hover:underline-offset-4">{announcement.text}</Link>
          ) : (
            announcement.text
          )}
        </div>
      )}
      <Navbar storeName={content.storeName} categories={navCategories} />
      <main className="flex-1">{children}</main>
      <Footer content={content} categories={navCategories} />
      <RevealOnScroll />
    </div>
  );
}
