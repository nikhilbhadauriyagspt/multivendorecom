import React from "react";
import { getVendorProducts } from "@/actions/product";
import ProductsListDashboard from "@/components/admin/ProductsListDashboard";

export const metadata = {
  title: "My Products - Seller Dashboard",
  description: "Manage your listed inventory, adjust portion prices, and monitor stock status.",
};

export const dynamic = "force-dynamic";

export default async function VendorProductsPage() {
  const products = await getVendorProducts();

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 2xl:space-y-8 font-sans">
      <ProductsListDashboard initialProducts={products} portalType="vendor" />
    </div>
  );
}
