"use client";

import { useState } from "react";

/** Single-series daily revenue bars with a hover tooltip and an equivalent table for screen readers. */
export default function RevenueChart({ days, currency }: { days: { date: string; label: string; cents: number; orders: number }[]; currency: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(...days.map((d) => d.cents), 1);
  const fmt = (c: number) => `${currency}${/[A-Za-z.]$/.test(currency) ? " " : ""}${(c / 100).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  const h = hover != null ? days[hover] : null;

  return (
    <div>
      <div className="relative">
        <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-stone-200" />
        <span className="absolute right-0 top-0 -translate-y-full pb-1 text-[11px] text-stone-400">{fmt(max)}</span>
        <div className="flex h-44 items-end gap-[2px] border-b border-stone-300" aria-hidden="true" onMouseLeave={() => setHover(null)}>
          {days.map((d, i) => (
            <div key={d.date} className="relative flex h-full flex-1 cursor-default items-end justify-center" onMouseEnter={() => setHover(i)}>
              <div
                className={`w-full max-w-[28px] rounded-t-[4px] transition-colors ${hover === i ? "bg-stone-900" : "bg-stone-700/80"}`}
                style={{ height: d.cents > 0 ? `${Math.max(2, (d.cents / max) * 100)}%` : "2px", opacity: d.cents > 0 ? 1 : 0.25 }}
              />
            </div>
          ))}
        </div>
        {h && (
          <div
            className="pointer-events-none absolute -top-2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-stone-900 px-3 py-2 text-xs text-white shadow-lg"
            style={{ left: `${((hover! + 0.5) / days.length) * 100}%` }}
          >
            <p className="font-medium">{h.label}</p>
            <p className="text-stone-300">{fmt(h.cents)} · {h.orders} {h.orders === 1 ? "order" : "orders"}</p>
          </div>
        )}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-stone-500" aria-hidden="true">
        <span>{days[0]?.label}</span>
        <span>{days[days.length - 1]?.label}</span>
      </div>
      <table className="sr-only">
        <caption>Revenue per day</caption>
        <thead><tr><th>Date</th><th>Revenue</th><th>Orders</th></tr></thead>
        <tbody>{days.map((d) => <tr key={d.date}><td>{d.label}</td><td>{fmt(d.cents)}</td><td>{d.orders}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
