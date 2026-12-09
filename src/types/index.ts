export type Availability = "in_stock" | "out_of_stock" | "preorder";

export interface CategoryRef {
  id: string;
  name: string;
  slug: string;
}

export interface Category extends CategoryRef {
  description: string;
  image: string;
  sortOrder: number;
  showInNav: boolean;
  showOnHome: boolean;
  productCount?: number;
}

/** Product as sent to the browser. Money is always integer cents. */
export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  salePriceCents: number | null;
  category: CategoryRef;
  images: string[];
  sizes: string[];
  colors: string[];
  availability: Availability;
  published: boolean;
  featured: boolean;
  createdAt: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  unitPriceCents: number;
  quantity: number;
  size: string;
  color: string;
}

export interface QuoteLine extends CartItem {
  available: boolean;
  lineTotalCents: number;
  problem?: string;
}

export interface Quote {
  lines: QuoteLine[];
  subtotalCents: number;
  shippingCents: number;
  taxCents: number;
  totalCents: number;
}
