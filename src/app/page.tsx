import React from "react";
import { getAllCategories } from "@/actions/category";
import { getAllBrands } from "@/actions/brand";
import { getProductsList } from "@/actions/product";
import { getApprovedVendors } from "@/actions/vendor";
import { getActiveBanners } from "@/actions/banner";
import { getUserSession } from "@/actions/auth";
import CustomerHomepage from "@/components/customer/CustomerHomepage";

export const metadata = {
  title: "GourmetHub - Premium Food Ordering & Delivery",
  description: "Browse gourmet dishes, choose from top local restaurants, and order fresh food online.",
};

export const dynamic = "force-dynamic";

export default async function IndexPage() {
  // Fetch active marketplace catalog items, active banners, and user session in parallel
  const [categories, brands, allProducts, vendors, session, bannersList] = await Promise.all([
    getAllCategories(),
    getAllBrands(),
    getProductsList(),
    getApprovedVendors(),
    getUserSession(),
    getActiveBanners()
  ]);

  // Filter only active product items for marketplace display
  const activeProducts = allProducts.filter(p => p.status === "ACTIVE");

  return (
    <CustomerHomepage 
      categories={categories}
      brands={brands}
      products={activeProducts}
      vendors={vendors}
      session={session}
      initialBanners={bannersList}
    />
  );
}
