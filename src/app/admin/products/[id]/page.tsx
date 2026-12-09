import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSiteContent, productInclude, serializeProduct } from "@/lib/catalog";
import { PageHeader } from "@/components/admin/ui";
import ProductForm from "@/components/admin/ProductForm";

export default async function EditProductPage({ params }: { params: { id: string } }) {
  const [row, categories, content] = await Promise.all([
    prisma.product.findUnique({ where: { id: params.id }, include: productInclude }),
    prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, slug: true } }),
    getSiteContent(),
  ]);
  if (!row) notFound();
  const product = serializeProduct(row);
  return (
    <>
      <PageHeader title={product.name} description="Changes appear on the store as soon as you save." back={{ href: "/admin/products", label: "Products" }} />
      <ProductForm key={product.id} product={product} categories={categories} currency={content.commerce.currencySymbol} />
    </>
  );
}
