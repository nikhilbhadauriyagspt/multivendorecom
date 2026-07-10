import React from "react";
import { getProductsList } from "@/actions/product";
import { getUserSession } from "@/actions/auth";
import { getAllCategories } from "@/actions/category";
import { getApprovedVendors } from "@/actions/vendor";
import WishlistPageClient from "@/components/customer/WishlistPageClient";

export const dynamic = "force-dynamic";

export default async function WishlistPage() {
  const [products, session, categories, vendors] = await Promise.all([
    getProductsList(),
    getUserSession(),
    getAllCategories(),
    getApprovedVendors(),
  ]);

  return (
    <WishlistPageClient
      session={session}
      categories={categories}
      vendors={vendors}
      products={products}
    />
  );
}
