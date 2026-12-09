import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { EmptyState, PageHeader } from "@/components/admin/ui";

export default async function SubscribersPage() {
  const subscribers = await prisma.subscriber.findMany({ orderBy: { createdAt: "desc" }, take: 1000 });
  return (
    <>
      <PageHeader title="Subscribers" description={`${subscribers.length} people signed up through the newsletter form in the footer.`} />
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        {subscribers.length === 0 ? (
          <div className="p-6"><EmptyState title="No subscribers yet" /></div>
        ) : (
          <ul className="divide-y divide-stone-100 text-sm">
            {subscribers.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-4 px-5 py-3">
                <a href={`mailto:${s.email}`} className="truncate hover:underline">{s.email}</a>
                <span className="shrink-0 text-stone-500">{formatDate(s.createdAt)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
