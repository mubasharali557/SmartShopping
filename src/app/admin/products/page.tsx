"use client";

import { useProductStore } from "@/store/productStore";
import { useEffect, useState } from "react";
import Link from "next/link";
import { PlusCircle, Edit, Trash2 } from "lucide-react";

export default function AdminProductsPage() {
  const { products, fetchProducts, deleteProduct, isLoading } = useProductStore();
  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this product?")) {
      setIsDeleting(id);
      try {
        await deleteProduct(id);
      } catch (error) {
        alert("Failed to delete product");
      } finally {
        setIsDeleting(null);
      }
    }
  };

  if (isLoading && products.length === 0) {
    return <div className="p-8 text-neutral-600">Loading products...</div>;
  }

  return (
    <div className="p-8 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900">Manage Products</h1>
          <p className="text-neutral-500 mt-1">View, edit, and remove products from your store.</p>
        </div>
        <Link 
          href="/admin/add-product" 
          className="flex items-center gap-2 bg-neutral-900 text-white px-5 py-2.5 rounded-lg hover:bg-neutral-800 transition-colors font-medium"
        >
          <PlusCircle size={18} />
          Add Product
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-neutral-50 text-neutral-500 text-sm">
                <th className="px-6 py-4 font-medium border-b border-neutral-200">Product</th>
                <th className="px-6 py-4 font-medium border-b border-neutral-200">Category</th>
                <th className="px-6 py-4 font-medium border-b border-neutral-200">Price</th>
                <th className="px-6 py-4 font-medium border-b border-neutral-200">Status</th>
                <th className="px-6 py-4 font-medium border-b border-neutral-200 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {products.map(product => (
                <tr key={product.id} className="border-b border-neutral-100 hover:bg-neutral-50 transition-colors">
                  <td className="px-6 py-4 flex items-center gap-3">
                    <img src={product.images[0]} alt={product.name} className="w-12 h-12 rounded-md object-cover bg-neutral-100 border border-neutral-200" />
                    <div>
                      <p className="font-medium text-neutral-900">{product.name}</p>
                      <p className="text-xs text-neutral-400">ID: {product.id}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-neutral-600">{product.category}</td>
                  <td className="px-6 py-4 text-neutral-900 font-medium">${product.price.toFixed(2)}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${product.inStock ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {product.inStock ? 'In Stock' : 'Out of Stock'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link 
                        href={`/admin/edit-product/${product.id}`}
                        className="p-2 text-neutral-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Edit Product"
                      >
                        <Edit size={18} />
                      </Link>
                      <button 
                        onClick={() => handleDelete(product.id)}
                        disabled={isDeleting === product.id}
                        className={`p-2 rounded-lg transition-colors ${
                          isDeleting === product.id 
                            ? 'text-neutral-300 cursor-not-allowed' 
                            : 'text-neutral-400 hover:text-red-600 hover:bg-red-50'
                        }`}
                        title="Delete Product"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-neutral-500">
                    <p className="mb-4">No products found.</p>
                    <Link href="/admin/add-product" className="text-blue-600 font-medium hover:underline">
                      Add your first product
                    </Link>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
