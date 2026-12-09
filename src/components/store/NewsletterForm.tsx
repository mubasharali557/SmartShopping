"use client";

import { useState } from "react";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setState("loading");
    const res = await fetch("/api/newsletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    if (res?.ok) {
      setState("done");
      setEmail("");
    } else {
      const data = await res?.json().catch(() => null);
      setMessage(data?.error?.replace(/^email: /, "") || "Could not subscribe. Please try again.");
      setState("error");
    }
  };

  if (state === "done") return <p className="text-sm text-white">Thanks for subscribing! Watch your inbox for offers.</p>;

  return (
    <form onSubmit={submit} className="space-y-2">
      <div className="flex overflow-hidden rounded-full border border-white/20 bg-white/5 focus-within:border-white/60">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          aria-label="Email address"
          className="w-full min-w-0 bg-transparent px-5 py-3 text-sm text-white outline-none placeholder:text-white/40"
        />
        <button
          type="submit"
          disabled={state === "loading"}
          className="m-1 shrink-0 rounded-full bg-white px-5 text-sm font-medium text-ink transition hover:bg-sand disabled:opacity-60"
        >
          {state === "loading" ? "..." : "Join"}
        </button>
      </div>
      {state === "error" && <p className="text-xs text-red-300">{message}</p>}
    </form>
  );
}
