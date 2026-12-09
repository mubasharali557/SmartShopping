import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem } from "@/types";

interface CartState {
  items: CartItem[];
  addItem: (item: CartItem) => void;
  removeItem: (productId: string, size: string, color: string) => void;
  updateQuantity: (productId: string, size: string, color: string, quantity: number) => void;
  /** Replace stored names/prices/images with the server's current values. */
  syncLines: (lines: Pick<CartItem, "productId" | "size" | "color" | "name" | "slug" | "image" | "unitPriceCents">[]) => void;
  clearCart: () => void;
}

const same = (a: Pick<CartItem, "productId" | "size" | "color">, id: string, size: string, color: string) =>
  a.productId === id && a.size === size && a.color === color;

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      addItem: (item) =>
        set((state) => {
          const existing = state.items.find((i) => same(i, item.productId, item.size, item.color));
          if (existing) {
            return {
              items: state.items.map((i) =>
                i === existing ? { ...i, ...item, quantity: Math.min(99, i.quantity + item.quantity) } : i,
              ),
            };
          }
          return { items: [...state.items, item] };
        }),
      removeItem: (id, size, color) => set((state) => ({ items: state.items.filter((i) => !same(i, id, size, color)) })),
      updateQuantity: (id, size, color, quantity) =>
        set((state) => ({
          items: state.items.map((i) => (same(i, id, size, color) ? { ...i, quantity: Math.max(1, Math.min(99, quantity)) } : i)),
        })),
      syncLines: (lines) =>
        set((state) => ({
          items: state.items.map((i) => {
            const fresh = lines.find((l) => same(l, i.productId, i.size, i.color));
            return fresh && fresh.slug ? { ...i, name: fresh.name, slug: fresh.slug, image: fresh.image, unitPriceCents: fresh.unitPriceCents } : i;
          }),
        })),
      clearCart: () => set({ items: [] }),
    }),
    {
      name: "smartshopping-cart",
      version: 2,
    },
  ),
);

export const selectItemCount = (state: CartState) => state.items.reduce((n, i) => n + i.quantity, 0);
