import React from "react";
import { getAllPayoutRequests } from "@/actions/vendor";
import PayoutsDashboard from "@/components/admin/PayoutsDashboard";

export const metadata = {
  title: "Payout Requests - Admin Console",
  description: "Track merchant payout requests, verify bank details, and approve settlements.",
};

export const dynamic = "force-dynamic";

export default async function AdminPayoutsPage() {
  const payoutsList = await getAllPayoutRequests();

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 2xl:space-y-8 font-sans">
      <div>
        <h1 className="text-xl 2xl:text-2xl font-bold text-slate-800 tracking-tight">Merchant Payouts</h1>
        <p className="text-slate-400 text-xs 2xl:text-sm mt-0.5">Approve merchant balance transfers, review bank account numbers, and save reference receipts.</p>
      </div>

      <PayoutsDashboard initialPayouts={payoutsList} />
    </div>
  );
}
