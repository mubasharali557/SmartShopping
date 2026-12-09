// Re-mounts on every navigation, giving each admin page a short fade-in.
export default function AdminTemplate({ children }: { children: React.ReactNode }) {
  return <div className="animate-page-in">{children}</div>;
}
