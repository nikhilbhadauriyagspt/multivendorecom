import React from "react";
import { getDeliveryBoysAction } from "@/actions/delivery";
import DeliveryManagementDashboard from "@/components/admin/DeliveryManagementDashboard";

export const metadata = {
  title: "Delivery Partners Management - Admin Console",
  description: "Moderated list of registered delivery boys, vehicle approvals, and account access settings.",
};

export const dynamic = "force-dynamic";

export default async function AdminDeliveryPage() {
  const deliveryList = await getDeliveryBoysAction();

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 2xl:space-y-8 font-sans">
      <div>
        <h1 className="text-xl 2xl:text-2xl font-bold text-slate-800 tracking-tight">Delivery Partners</h1>
        <p className="text-slate-400 text-xs 2xl:text-sm mt-0.5">Approve new delivery boys, audit vehicle details, and manage active service accounts.</p>
      </div>

      <DeliveryManagementDashboard initialList={deliveryList} />
    </div>
  );
}
