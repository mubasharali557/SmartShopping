import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSiteContent, productInclude, serializeProduct } from "@/lib/catalog";
import { PageHeader, btn } from "@/components/admin/ui";
import ProductsTable from "./ProductsTable";

export default async function AdminProductsPage() {
  const [rows, categories, content] = await Promise.all([
    prisma.product.findMany({ orderBy: { createdAt: "desc" }, include: productInclude }),
    prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, slug: true } }),
    getSiteContent(),
  ]);
  return (
    <>
      <PageHeader
        title="Products"
        description={`${rows.length} products in your catalog`}
        actions={<Link href="/admin/products/new" className={btn.primary}><Plus size={16} /> Add product</Link>}
      />
      <ProductsTable products={rows.map(serializeProduct)} categories={categories} currency={content.commerce.currencySymbol} />
    </>
  );
}
