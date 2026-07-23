"use client";

import React, { useState, useTransition } from "react";
import { createPayoutRequestAction } from "@/actions/vendor";
import { 
  CreditCard, 
  ArrowUpRight, 
  ArrowDownLeft, 
  Calendar, 
  IndianRupee, 
  Check, 
  AlertCircle, 
  Loader2, 
  TrendingUp, 
  Clock, 
  ShieldCheck 
} from "lucide-react";

interface WalletTx {
  id: number;
  amount: string;
  type: "CREDIT" | "DEBIT";
  description: string;
  createdAt: string;
}

interface PayoutRequest {
  id: number;
  amount: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  referenceNumber: string | null;
  createdAt: string;
}

interface VendorWalletDashboardProps {
  initialBalance: string;
  initialTxs: WalletTx[];
  initialPayoutRequests: PayoutRequest[];
  vendorId: number;
}

export default function VendorWalletDashboard({
  initialBalance,
  initialTxs,
  initialPayoutRequests,
  vendorId
}: VendorWalletDashboardProps) {
  const [balance, setBalance] = useState<number>(parseFloat(initialBalance));
  const [txs, setTxs] = useState<WalletTx[]>(initialTxs);
  const [payouts, setPayouts] = useState<PayoutRequest[]>(initialPayoutRequests);
  const [payoutAmount, setPayoutAmount] = useState("");
  
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleRequestPayout = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const amount = parseFloat(payoutAmount);
    if (isNaN(amount) || amount <= 0) {
      setErrorMsg("Please enter a valid payout amount.");
      return;
    }

    if (amount > balance) {
      setErrorMsg("Insufficient wallet balance for this withdrawal request.");
      return;
    }

    startTransition(async () => {
      const res = await createPayoutRequestAction(vendorId, amount);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setSuccessMsg("Payout request submitted successfully for audit review!");
        setPayouts(prev => [
          {
            id: res.id || Date.now(),
            amount: amount.toString(),
            status: "PENDING",
            referenceNumber: null,
            createdAt: new Date().toISOString()
          },
          ...prev
        ]);
        setPayoutAmount("");
      }
    });
  };

  const totalPayoutRequested = payouts.reduce((sum, p) => sum + parseFloat(p.amount), 0);
  const approvedPayouts = payouts
    .filter(p => p.status === "APPROVED")
    .reduce((sum, p) => sum + parseFloat(p.amount), 0);

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div className="border-b border-slate-200/60 pb-5">
        <h1 className="text-xl 2xl:text-2xl font-bold text-slate-800 tracking-tight">Wallet & Payouts Console</h1>
        <p className="text-slate-400 text-xs mt-0.5">Request earnings payouts, audit ledger details, and trace credit logs.</p>
      </div>

      {/* Global Message Banners */}
      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 rounded-md text-xs font-semibold flex items-center gap-2">
          <AlertCircle size={15} />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-md text-xs font-semibold flex items-center gap-2">
          <Check size={15} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Top Ledger Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Wallet Balance Card */}
        <div className="bg-[#007e6f] text-white rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-85">Available Balance</span>
            <CreditCard size={18} className="opacity-90" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black">₹{balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
            <span className="text-[10px] opacity-75 font-semibold">INR</span>
          </div>
          <p className="text-[9px] opacity-75">Settled funds available for immediate bank transfer.</p>
        </div>

        {/* Total Requested Payouts */}
        <div className="bg-white border border-slate-200/60 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Requested</span>
            <Clock size={16} className="text-slate-400" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold text-slate-800">₹{totalPayoutRequested.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
          <p className="text-[9px] text-slate-400">Total volume of payouts processed or under audit.</p>
        </div>

        {/* Total Settled Payouts */}
        <div className="bg-white border border-slate-200/60 rounded-xl p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Approved Withdrawals</span>
            <ShieldCheck size={16} className="text-[#007e6f]" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold text-slate-800">₹{approvedPayouts.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
          <p className="text-[9px] text-slate-400">Funds successfully wired to your store bank account.</p>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Request Payout Form */}
        <div className="lg:col-span-4 bg-white border border-slate-200/60 rounded-xl p-5 shadow-sm space-y-4 h-fit">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-3">Request Withdrawal</h3>
          
          <form onSubmit={handleRequestPayout} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Withdrawal Amount (₹)</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none text-xs font-semibold">₹</span>
                <input
                  type="number"
                  placeholder="0.00"
                  step="0.01"
                  required
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  className="w-full text-xs text-slate-800 bg-white border border-slate-200 rounded-md pl-7 pr-4 py-2.5 outline-none focus:border-[#007e6f] focus:ring-1 focus:ring-[#007e6f] transition"
                />
              </div>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-100 rounded text-[10px] text-slate-500 leading-relaxed">
              📌 Payout audits are completed by the finance desk within 24 hours. The funds will be credited directly to the bank credentials registered in your profile onboarding details.
            </div>

            <button
              type="submit"
              disabled={isPending || parseFloat(payoutAmount) > balance || !payoutAmount}
              className="w-full py-2.5 bg-[#007e6f] hover:bg-[#00665a] disabled:bg-slate-200 text-white text-xs font-bold rounded-md shadow-sm transition flex items-center justify-center gap-1 cursor-pointer"
            >
              {isPending && <Loader2 size={13} className="animate-spin" />}
              Submit Request
            </button>
          </form>
        </div>

        {/* Right: Ledger Logs */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Wallet ledger logs */}
          <div className="bg-white border border-slate-200/60 rounded-xl shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Account Ledger Logs</h3>
            </div>
            
            {txs.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-150 text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                      <th className="p-4 pl-6">Transaction ID</th>
                      <th className="p-4">Description</th>
                      <th className="p-4">Type</th>
                      <th className="p-4 pr-6 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                    {txs.map((tx) => (
                      <tr key={tx.id} className="hover:bg-slate-50/30 transition">
                        <td className="p-4 pl-6 font-semibold text-slate-800">
                          #TXN-{tx.id}
                        </td>
                        <td className="p-4 font-medium text-slate-500">
                          {tx.description}
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded-full font-extrabold text-[9px] uppercase tracking-wide inline-block ${
                            tx.type === "CREDIT"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-150"
                              : "bg-rose-50 text-rose-700 border border-rose-150"
                          }`}>
                            {tx.type}
                          </span>
                        </td>
                        <td className={`p-4 pr-6 text-right font-bold ${
                          tx.type === "CREDIT" ? "text-emerald-600" : "text-rose-600"
                        }`}>
                          {tx.type === "CREDIT" ? "+" : "-"} ₹{parseFloat(tx.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-12 text-center text-slate-400 space-y-2">
                <IndianRupee className="mx-auto text-slate-200" size={32} />
                <h4 className="text-xs font-bold text-slate-700">No ledger entries</h4>
                <p className="text-[10px] text-slate-400">Earnings will be credited once your first order is delivered successfully.</p>
              </div>
            )}
          </div>

          {/* Payout log */}
          <div className="bg-white border border-slate-200/60 rounded-xl shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Payout History</h3>
            </div>
            
            {payouts.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-150 text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                      <th className="p-4 pl-6">Payout ID</th>
                      <th className="p-4">Date</th>
                      <th className="p-4">Status</th>
                      <th className="p-4">Ref Number</th>
                      <th className="p-4 pr-6 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                    {payouts.map((po) => (
                      <tr key={po.id} className="hover:bg-slate-50/30 transition">
                        <td className="p-4 pl-6 font-semibold text-slate-800">
                          #PO-{po.id}
                        </td>
                        <td className="p-4 font-semibold text-slate-400 flex items-center gap-1">
                          <Calendar size={12} />
                          {new Date(po.createdAt).toLocaleDateString()}
                        </td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded-full font-extrabold text-[9px] uppercase tracking-wide inline-block ${
                            po.status === "PENDING"
                              ? "bg-amber-50 text-amber-700 border border-amber-200"
                              : po.status === "APPROVED"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                          }`}>
                            {po.status}
                          </span>
                        </td>
                        <td className="p-4 font-mono text-slate-500">
                          {po.referenceNumber || "—"}
                        </td>
                        <td className="p-4 pr-6 text-right font-bold text-slate-800">
                          ₹{parseFloat(po.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-12 text-center text-slate-400 space-y-2">
                <CreditCard className="mx-auto text-slate-200" size={32} />
                <h4 className="text-xs font-bold text-slate-700">No payout requests</h4>
                <p className="text-[10px] text-slate-400">Withdrawal logs will display here once you submit your first request.</p>
              </div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
