"use client";

import { useProductStore } from "@/store/productStore";
import { useEffect } from "react";
import { Package, DollarSign, Activity } from "lucide-react";

export default function AdminDashboard() {
  const { products, fetchProducts, isLoading } = useProductStore();

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const totalProducts = products.length;
  const inStockProducts = products.filter(p => p.inStock).length;
  const avgPrice = totalProducts > 0 
    ? (products.reduce((acc, p) => acc + p.price, 0) / totalProducts).toFixed(2) 
    : "0.00";

  if (isLoading) {
    return <div className="p-8 text-neutral-600">Loading dashboard...</div>;
  }

  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-neutral-900">Dashboard Overview</h1>
        <p className="text-neutral-500 mt-1">Welcome back. Here is what's happening with your store today.</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-sm flex items-center space-x-4">
          <div className="p-4 bg-blue-50 text-blue-600 rounded-lg">
            <Package size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-500">Total Products</p>
            <p className="text-2xl font-bold text-neutral-900">{totalProducts}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-sm flex items-center space-x-4">
          <div className="p-4 bg-green-50 text-green-600 rounded-lg">
            <Activity size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-500">In Stock</p>
            <p className="text-2xl font-bold text-neutral-900">{inStockProducts}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-sm flex items-center space-x-4">
          <div className="p-4 bg-purple-50 text-purple-600 rounded-lg">
            <DollarSign size={24} />
          </div>
          <div>
            <p className="text-sm font-medium text-neutral-500">Avg. Price</p>
            <p className="text-2xl font-bold text-neutral-900">${avgPrice}</p>
          </div>
        </div>
      </div>

      {/* Recent Products */}
      <div className="bg-white rounded-xl border border-neutral-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-neutral-200">
          <h2 className="text-lg font-bold text-neutral-900">Recent Products</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-neutral-50 text-neutral-500 text-sm">
                <th className="px-6 py-4 font-medium border-b border-neutral-200">Product</th>
                <th className="px-6 py-4 font-medium border-b border-neutral-200">Category</th>
                <th className="px-6 py-4 font-medium border-b border-neutral-200">Price</th>
                <th className="px-6 py-4 font-medium border-b border-neutral-200">Status</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {products.slice(-5).reverse().map(product => (
                <tr key={product.id} className="border-b border-neutral-100 hover:bg-neutral-50 transition-colors">
                  <td className="px-6 py-4 flex items-center gap-3">
                    <img src={product.images[0]} alt={product.name} className="w-10 h-10 rounded object-cover bg-neutral-100" />
                    <span className="font-medium text-neutral-900">{product.name}</span>
                  </td>
                  <td className="px-6 py-4 text-neutral-600">{product.category}</td>
                  <td className="px-6 py-4 text-neutral-900 font-medium">${product.price.toFixed(2)}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${product.inStock ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {product.inStock ? 'In Stock' : 'Out of Stock'}
                    </span>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-neutral-500">No products found. Add some!</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
