import React from "react";
import { getUserSession } from "@/actions/auth";
import { getVendorOrders } from "@/actions/order";
import VendorOrdersDashboard from "@/components/vendor/VendorOrdersDashboard";

export const metadata = {
  title: "Orders Management - Vendor Console",
  description: "Track store sales, update order fulfillment status, and verify client details.",
};

export const dynamic = "force-dynamic";

export default async function VendorOrdersPage() {
  const session = await getUserSession();
  if (!session) return null;

  const ordersList = await getVendorOrders(session.id);

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 2xl:space-y-8 font-sans">
      <div>
        <h1 className="text-xl 2xl:text-2xl font-bold text-slate-800 tracking-tight">Store Orders</h1>
        <p className="text-slate-400 text-xs 2xl:text-sm mt-0.5">Manage your order preparation stages and update delivery status.</p>
      </div>

      <VendorOrdersDashboard initialOrders={ordersList} />
    </div>
  );
}
