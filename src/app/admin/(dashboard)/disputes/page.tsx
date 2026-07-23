import React from "react";
import { getAllDisputesAction } from "@/actions/dispute";
import DisputesDashboard from "@/components/admin/DisputesDashboard";

export const metadata = {
  title: "Disputes Desk - Admin Console",
  description: "Manage and resolve customer order return disputes and refund requests.",
};

export const dynamic = "force-dynamic";

export default async function AdminDisputesPage() {
  const disputes = await getAllDisputesAction();

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 2xl:space-y-8 font-sans">
      <DisputesDashboard initialDisputes={disputes} />
    </div>
  );
}
