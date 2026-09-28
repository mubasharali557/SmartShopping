import { create } from 'zustand';
import { Product } from '@/types';

interface ProductState {
  products: Product[];
  isLoading: boolean;
  error: string | null;
  fetchProducts: () => Promise<void>;
  addProduct: (formData: FormData) => Promise<void>;
  updateProduct: (id: string, formData: FormData) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
}

export const useProductStore = create<ProductState>((set, get) => ({
  products: [],
  isLoading: false,
  error: null,
  fetchProducts: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await fetch('/api/products');
      if (!response.ok) throw new Error('Failed to fetch products');
      const data = await response.json();
      set({ products: data, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },
  addProduct: async (formData: FormData) => {
    try {
      const response = await fetch('/api/products', {
        method: 'POST',
        body: formData,
      });
      if (!response.ok) throw new Error('Failed to add product');
      const newProduct = await response.json();
      set((state) => ({ products: [...state.products, newProduct] }));
    } catch (error: any) {
      throw error;
    }
  },
  updateProduct: async (id: string, formData: FormData) => {
    try {
      const response = await fetch(`/api/products/${id}`, {
        method: 'PUT',
        body: formData,
      });
      if (!response.ok) throw new Error('Failed to update product');
      const updatedProduct = await response.json();
      set((state) => ({
        products: state.products.map(p => p.id === id ? updatedProduct : p)
      }));
    } catch (error: any) {
      throw error;
    }
  },
  deleteProduct: async (id: string) => {
    try {
      const response = await fetch(`/api/products/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed to delete product');
      set((state) => ({
        products: state.products.filter(p => p.id !== id)
      }));
    } catch (error: any) {
      throw error;
    }
  }
}));
