import React from "react";
import { getProductsList } from "@/actions/product";
import { getUserSession } from "@/actions/auth";
import { getAllCategories } from "@/actions/category";
import { getApprovedVendors, getSystemSettings } from "@/actions/vendor";
import { getUserAddresses } from "@/actions/address";
import CheckoutPageClient from "@/components/customer/CheckoutPageClient";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const session = await getUserSession();

  const [products, categories, vendors, settings, addresses] = await Promise.all([
    getProductsList(),
    getAllCategories(),
    getApprovedVendors(),
    getSystemSettings(),
    session ? getUserAddresses(session.id) : Promise.resolve([])
  ]);

  return (
    <CheckoutPageClient
      session={session}
      categories={categories}
      vendors={vendors}
      products={products}
      settings={settings}
      savedAddresses={addresses}
    />
  );
}
