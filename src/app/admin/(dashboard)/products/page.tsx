import React from "react";
import { getProductsList } from "@/actions/product";
import ProductsListDashboard from "@/components/admin/ProductsListDashboard";

export const metadata = {
  title: "Products Inventory Catalog - Admin Console",
  description: "Track prices, stocks, and search listed products across all sellers.",
};

// Ensure dynamic rendering to fetch fresh entries
export const dynamic = "force-dynamic";

export default async function ManageProductsPage() {
  const products = await getProductsList();

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 2xl:space-y-8 font-sans">
      <ProductsListDashboard initialProducts={products} portalType="admin" />
    </div>
  );
}
