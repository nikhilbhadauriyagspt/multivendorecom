import React from "react";
import { getAllCategories } from "@/actions/category";
import { getAllBrands } from "@/actions/brand";
import AddProductForm from "@/components/admin/AddProductForm";

export const metadata = {
  title: "Add New Product - Admin Console",
  description: "Create new catalog items with dynamic specifications and variants.",
};

// Force dynamic rendering to fetch fresh categories list
export const dynamic = "force-dynamic";

export default async function AddProductPage() {
  // Fetch categories and brands in parallel
  const [categories, brands] = await Promise.all([
    getAllCategories(),
    getAllBrands()
  ]);

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 2xl:space-y-8 font-sans">
      <div>
        <h1 className="text-xl 2xl:text-2xl font-bold text-slate-800 tracking-tight">Add New Product</h1>
        <p className="text-slate-400 text-xs 2xl:text-sm mt-0.5">List a new food dish, specify portions, prices, and upload gallery images.</p>
      </div>

      <AddProductForm categories={categories} initialBrands={brands} />
    </div>
  );
}
