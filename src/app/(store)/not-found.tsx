import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-site flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="eyebrow mb-3">404</p>
      <h1 className="heading-lg mb-3">We couldn&apos;t find that page</h1>
      <p className="mb-8 max-w-md text-ink-muted">The product may have been removed, or the link is incorrect.</p>
      <div className="flex gap-3">
        <Link href="/shop" className="btn-primary">Browse the shop</Link>
        <Link href="/" className="btn-outline">Home</Link>
      </div>
    </div>
  );
}
