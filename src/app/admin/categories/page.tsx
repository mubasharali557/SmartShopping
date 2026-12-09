import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import CategoriesManager from "./CategoriesManager";

export default async function AdminCategoriesPage() {
  const rows = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  const categories = rows.map(({ _count, createdAt: _c, updatedAt: _u, ...c }) => ({ ...c, productCount: _count.products }));
  return (
    <>
      <PageHeader title="Categories" description="Categories appear in the store menu, home page and shop filters." />
      <CategoriesManager categories={categories} />
    </>
  );
}
