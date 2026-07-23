import React from "react";
import { getVendorWalletAction } from "@/actions/vendor";
import { redirect } from "next/navigation";
import VendorWalletDashboard from "@/components/vendor/VendorWalletDashboard";

export const metadata = {
  title: "Seller Wallet & Payouts - Vendor Console",
  description: "Request earnings payout withdrawals and review financial audit ledger logs.",
};

export const dynamic = "force-dynamic";

export default async function VendorWalletPage() {
  const walletRes = await getVendorWalletAction();

  if ("error" in walletRes) {
    return (
      <div className="p-8 text-center text-rose-500 font-bold font-sans">
        {walletRes.error || "Failed to load wallet dashboard."}
      </div>
    );
  }

  const { balance, txs, payoutRequests, vendorId } = walletRes;

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 font-sans">
      <VendorWalletDashboard
        initialBalance={balance}
        initialTxs={txs}
        initialPayoutRequests={payoutRequests}
        vendorId={vendorId}
      />
    </div>
  );
}
