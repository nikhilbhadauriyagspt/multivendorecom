import React from "react";
import { getAllCategories } from "@/actions/category";
import { getAllBrands } from "@/actions/brand";
import AddProductForm from "@/components/admin/AddProductForm";

export const metadata = {
  title: "Add Product - Vendor Dashboard",
  description: "List a new food dish under matching categories in the marketplace.",
};

// Force dynamic fetch
export const dynamic = "force-dynamic";

export default async function VendorAddProductPage() {
  // Fetch categories and brands in parallel
  const [categories, brands] = await Promise.all([
    getAllCategories(),
    getAllBrands()
  ]);

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 2xl:space-y-8 font-sans">
      <div>
        <h1 className="text-xl 2xl:text-2xl font-bold text-slate-800 tracking-tight">Add New Product</h1>
        <p className="text-slate-400 text-xs 2xl:text-sm mt-0.5">List a new dish, configure portion sizes, prices, and upload gallery photos.</p>
      </div>

      <AddProductForm categories={categories} initialBrands={brands} />
    </div>
  );
}
