"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useProductStore } from "@/store/productStore";
import { UploadCloud, X } from "lucide-react";

export default function AddProductPage() {
  const router = useRouter();
  const { addProduct } = useProductStore();
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [images, setImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  
  // Form fields
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("Men's Clothing");
  const [sizesStr, setSizesStr] = useState("S, M, L");
  const [colorsStr, setColorsStr] = useState("Black, White");
  const [inStock, setInStock] = useState(true);
  const [featured, setFeatured] = useState(false);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const filesArray = Array.from(e.target.files);
      setImages(prev => [...prev, ...filesArray]);
      
      const newPreviews = filesArray.map(file => URL.createObjectURL(file));
      setImagePreviews(prev => [...prev, ...newPreviews]);
    }
  };

  const removeImage = (index: number) => {
    setImages(prev => prev.filter((_, i) => i !== index));
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("description", description);
      formData.append("price", price);
      formData.append("category", category);
      
      const sizesArray = sizesStr.split(",").map(s => s.trim()).filter(Boolean);
      const colorsArray = colorsStr.split(",").map(c => c.trim()).filter(Boolean);
      
      formData.append("sizes", JSON.stringify(sizesArray));
      formData.append("colors", JSON.stringify(colorsArray));
      formData.append("inStock", inStock.toString());
      formData.append("featured", featured.toString());
      
      images.forEach(img => {
        formData.append("images", img);
      });

      await addProduct(formData);
      router.push("/admin/products");
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-neutral-900">Add New Product</h1>
        <p className="text-neutral-500 mt-1">Fill in the details to add a new product to your catalog.</p>
      </div>

      {error && (
        <div className="bg-red-50 text-red-600 p-4 rounded-lg mb-8 border border-red-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-sm space-y-6">
          <h2 className="text-xl font-bold text-neutral-900 border-b border-neutral-100 pb-4">Basic Details</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-neutral-700">Product Name</label>
              <input 
                type="text" 
                required 
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full px-4 py-2 bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:bg-white transition-all"
                placeholder="e.g. Classic Oxford Shirt"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-neutral-700">Price ($)</label>
              <input 
                type="number" 
                step="0.01" 
                min="0"
                required 
                value={price}
                onChange={e => setPrice(e.target.value)}
                className="w-full px-4 py-2 bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:bg-white transition-all"
                placeholder="e.g. 49.99"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-neutral-700">Description</label>
            <textarea 
              required 
              rows={4}
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full px-4 py-2 bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:bg-white transition-all"
              placeholder="Describe the product..."
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-neutral-700">Category</label>
              <select 
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="w-full px-4 py-2 bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:bg-white transition-all cursor-pointer"
              >
                <option value="Men's Clothing">Men's Clothing</option>
                <option value="Women's Clothing">Women's Clothing</option>
                <option value="Jeans">Jeans</option>
                <option value="Functions & Formal Wear">Functions & Formal Wear</option>
              </select>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-sm space-y-6">
          <h2 className="text-xl font-bold text-neutral-900 border-b border-neutral-100 pb-4">Variants & Status</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-neutral-700">Sizes (comma separated)</label>
              <input 
                type="text" 
                value={sizesStr}
                onChange={e => setSizesStr(e.target.value)}
                className="w-full px-4 py-2 bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:bg-white transition-all"
                placeholder="S, M, L, XL"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-neutral-700">Colors (comma separated)</label>
              <input 
                type="text" 
                value={colorsStr}
                onChange={e => setColorsStr(e.target.value)}
                className="w-full px-4 py-2 bg-neutral-50 border border-neutral-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-neutral-900 focus:bg-white transition-all"
                placeholder="Black, White, Navy"
              />
            </div>
          </div>

          <div className="flex gap-8 pt-4">
            <label className="flex items-center gap-3 cursor-pointer">
              <input 
                type="checkbox" 
                checked={inStock}
                onChange={e => setInStock(e.target.checked)}
                className="w-5 h-5 accent-neutral-900 rounded cursor-pointer"
              />
              <span className="text-sm font-medium text-neutral-700">In Stock</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input 
                type="checkbox" 
                checked={featured}
                onChange={e => setFeatured(e.target.checked)}
                className="w-5 h-5 accent-neutral-900 rounded cursor-pointer"
              />
              <span className="text-sm font-medium text-neutral-700">Featured (Show on Home)</span>
            </label>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-sm space-y-6">
          <h2 className="text-xl font-bold text-neutral-900 border-b border-neutral-100 pb-4">Product Images</h2>
          
          <div className="space-y-4">
            <div className="flex items-center justify-center w-full">
              <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-neutral-300 border-dashed rounded-xl cursor-pointer bg-neutral-50 hover:bg-neutral-100 transition-colors">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <UploadCloud className="w-10 h-10 mb-3 text-neutral-400" />
                  <p className="mb-2 text-sm text-neutral-500 font-medium">
                    <span className="text-neutral-900 font-semibold">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-neutral-500">PNG, JPG, WEBP (Max 5MB)</p>
                </div>
                <input 
                  type="file" 
                  className="hidden" 
                  multiple 
                  accept="image/*"
                  onChange={handleImageChange}
                />
              </label>
            </div>
            
            {imagePreviews.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4">
                {imagePreviews.map((preview, idx) => (
                  <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-neutral-200">
                    <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                    <button 
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="absolute top-2 right-2 bg-white/80 p-1.5 rounded-full hover:bg-red-50 hover:text-red-600 transition-colors shadow-sm"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-4 pt-4">
          <button 
            type="button"
            onClick={() => router.back()}
            className="px-6 py-3 font-medium text-neutral-700 bg-white border border-neutral-200 rounded-lg hover:bg-neutral-50 transition-colors"
          >
            Cancel
          </button>
          <button 
            type="submit"
            disabled={isSubmitting}
            className={`px-8 py-3 font-medium text-white rounded-lg transition-colors ${
              isSubmitting ? "bg-neutral-400 cursor-not-allowed" : "bg-neutral-900 hover:bg-neutral-800"
            }`}
          >
            {isSubmitting ? "Saving Product..." : "Save Product"}
          </button>
        </div>
      </form>
    </div>
  );
}
