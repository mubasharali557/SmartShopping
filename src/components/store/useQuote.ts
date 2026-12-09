"use client";

import { useEffect, useState } from "react";
import type { CartItem, Quote } from "@/types";
import { useCartStore } from "@/store/cartStore";

/** Asks the server to price the cart; keeps the local cart's names/prices in sync with it. */
export function useQuote(items: CartItem[]) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState("");
  const syncLines = useCartStore((s) => s.syncLines);
  const key = items.map((i) => `${i.productId}|${i.size}|${i.color}|${i.quantity}`).join(",");

  useEffect(() => {
    if (items.length === 0) {
      setQuote(null);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/cart/quote", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: items.map(({ productId, quantity, size, color }) => ({ productId, quantity, size, color })) }),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error();
        const data: Quote = await res.json();
        setQuote(data);
        setError("");
        syncLines(data.lines);
      } catch (e) {
        if ((e as Error).name !== "AbortError") setError("Could not refresh prices. Please reload the page.");
      }
    }, 150);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { quote, error };
}
