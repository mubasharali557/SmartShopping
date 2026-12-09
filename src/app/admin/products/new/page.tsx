import { prisma } from "@/lib/db";
import { getSiteContent } from "@/lib/catalog";
import { PageHeader } from "@/components/admin/ui";
import ProductForm from "@/components/admin/ProductForm";

export default async function NewProductPage() {
  const [categories, content] = await Promise.all([
    prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, slug: true } }),
    getSiteContent(),
  ]);
  return (
    <>
      <PageHeader title="Add product" back={{ href: "/admin/products", label: "Products" }} />
      <ProductForm categories={categories} currency={content.commerce.currencySymbol} />
    </>
  );
}
