import React from "react";
import { getOrderByIdAction } from "@/actions/order";
import { getDeliveryBoysAction } from "@/actions/delivery";
import OrderDetailsView from "@/components/admin/OrderDetailsView";
import { notFound } from "next/navigation";

export const metadata = {
  title: "Order Details - Admin Console",
  description: "View granular transaction split, buyer invoicing info, and assign delivery riders.",
};

export const dynamic = "force-dynamic";

interface OrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminOrderDetailPage({ params }: OrderDetailPageProps) {
  const resolvedParams = await params;
  const orderId = parseInt(resolvedParams.id, 10);
  
  if (isNaN(orderId)) {
    notFound();
  }

  // Fetch order data and delivery riders list in parallel
  const [order, deliveryBoys] = await Promise.all([
    getOrderByIdAction(orderId),
    getDeliveryBoysAction()
  ]);

  if (!order) {
    notFound();
  }

  return (
    <div className="bg-slate-50 min-h-screen py-8">
      <OrderDetailsView initialOrder={order} deliveryBoys={deliveryBoys} />
    </div>
  );
}
