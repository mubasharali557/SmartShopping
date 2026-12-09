"use client";

import { useState } from "react";
import { Eye, EyeOff, Loader2, Lock } from "lucide-react";

export default function LoginForm({ next, storeName }: { next: string; storeName: string }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      if (res.ok) {
        window.location.href = next;
        return;
      }
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Sign in failed.");
    } catch {
      setError("Network error. Please try again.");
    }
    setLoading(false);
  };

  const input =
    "w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm focus:border-stone-900 focus:outline-none focus:ring-1 focus:ring-stone-900";

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-100 px-4 font-sans">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-stone-900 text-white"><Lock size={22} /></div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">{storeName} Admin</h1>
          <p className="mt-1 text-sm text-stone-500">Sign in to manage your store.</p>
        </div>
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          {error && <p className="rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700" role="alert">{error}</p>}
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-stone-700">Username</span>
            <input className={input} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" required autoFocus />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-stone-700">Password</span>
            <div className="relative">
              <input className={`${input} pr-10`} type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-0 px-3 text-stone-400 hover:text-stone-700" aria-label={show ? "Hide password" : "Show password"}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>
          <button type="submit" disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-lg bg-stone-900 py-2.5 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-60">
            {loading && <Loader2 size={16} className="animate-spin" />} Sign in
          </button>
        </form>
        <p className="mt-6 text-center text-xs text-stone-500">
          <a href="/" className="hover:text-stone-900">&larr; Back to store</a>
        </p>
      </div>
    </div>
  );
}
