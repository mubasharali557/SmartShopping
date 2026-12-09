"use client";

/** fetch wrapper for admin APIs: JSON in/out, throws Error(message) on failure. */
export async function api<T = unknown>(url: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const { json, headers, ...rest } = init;
  const res = await fetch(url, {
    ...rest,
    headers: json !== undefined ? { "Content-Type": "application/json", ...headers } : headers,
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });
  if (res.status === 401) {
    window.location.href = `/admin-login?next=${encodeURIComponent(window.location.pathname)}`;
    throw new Error("Your session has expired. Please sign in again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

export async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const { url } = await api<{ url: string }>("/api/admin/uploads", { method: "POST", body });
  return url;
}

type ToastKind = "success" | "error";
export function toast(message: string, kind: ToastKind = "success") {
  window.dispatchEvent(new CustomEvent("admin-toast", { detail: { message, kind } }));
}
