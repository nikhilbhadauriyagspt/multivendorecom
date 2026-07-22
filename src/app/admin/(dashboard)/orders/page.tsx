import React from "react";
import { getAllOrders } from "@/actions/order";
import { getDeliveryBoysAction } from "@/actions/delivery";
import OrdersDashboard from "@/components/admin/OrdersDashboard";

export const metadata = {
  title: "Orders Management - Admin Console",
  description: "Track sales transactions, delivery statuses, and buyer invoicing logs.",
};

export const dynamic = "force-dynamic";

export default async function AdminOrdersPage() {
  const ordersList = await getAllOrders();
  const deliveryBoysList = await getDeliveryBoysAction();

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 2xl:space-y-8 font-sans">
      <div>
        <h1 className="text-xl 2xl:text-2xl font-bold text-slate-800 tracking-tight">Marketplace Orders</h1>
        <p className="text-slate-400 text-xs 2xl:text-sm mt-0.5">Audit transaction logs, update delivery stages, and verify buyer details.</p>
      </div>

      <OrdersDashboard initialOrders={ordersList} deliveryBoys={deliveryBoysList} />
    </div>
  );
}
