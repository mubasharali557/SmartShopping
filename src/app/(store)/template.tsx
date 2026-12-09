// Re-mounts on every navigation, giving each storefront page a short fade-in.
export default function StoreTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}
