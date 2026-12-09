import type { Metadata } from "next";
import { getSiteContent } from "@/lib/catalog";
import CartView from "./CartView";

export const metadata: Metadata = { title: "Your Cart" };

export default async function CartPage() {
  const { commerce } = await getSiteContent();
  return <CartView currency={commerce.currencySymbol} />;
}
