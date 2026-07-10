import React from "react";
import { redirect } from "next/navigation";
import { getUserSession } from "@/actions/auth";
import { getCustomerOrders } from "@/actions/order";
import { getProductsList } from "@/actions/product";
import { getAllCategories } from "@/actions/category";
import { getApprovedVendors } from "@/actions/vendor";
import MyOrdersPageClient from "@/components/customer/MyOrdersPageClient";

export const dynamic = "force-dynamic";

export default async function MyOrdersPage() {
  const session = await getUserSession();
  
  if (!session) {
    redirect("/");
  }

  const [orders, products, categories, vendors] = await Promise.all([
    getCustomerOrders(session.id),
    getProductsList(),
    getAllCategories(),
    getApprovedVendors(),
  ]);

  return (
    <MyOrdersPageClient
      session={session}
      initialOrders={orders}
      categories={categories}
      vendors={vendors}
      products={products}
    />
  );
}
