import React, { Suspense } from "react";
import { getAllCategories } from "@/actions/category";
import { getAllBrands } from "@/actions/brand";
import { getProductsList } from "@/actions/product";
import { getApprovedVendors } from "@/actions/vendor";
import { getUserSession } from "@/actions/auth";
import ShopPageClient from "@/components/customer/ShopPageClient";

export const metadata = {
  title: "Shop Marketplace Catalog - Filter Brands, Categories & Deals",
  description: "Explore all products on the marketplace, customize filter views, and find the best offers.",
};

export const dynamic = "force-dynamic";

export default async function ShopPage() {
  const [categories, brands, allProducts, vendors, session] = await Promise.all([
    getAllCategories(),
    getAllBrands(),
    getProductsList(),
    getApprovedVendors(),
    getUserSession()
  ]);

  const activeProducts = allProducts.filter(p => p.status === "ACTIVE");

  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-slate-400 font-bold text-xs uppercase tracking-widest animate-pulse">Loading Catalog...</div>
      </div>
    }>
      <ShopPageClient 
        categories={categories}
        brands={brands}
        products={activeProducts}
        vendors={vendors}
        session={session}
      />
    </Suspense>
  );
}
