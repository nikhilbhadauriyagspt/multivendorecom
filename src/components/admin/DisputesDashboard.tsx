"use client";

import React, { useState, useTransition } from "react";
import { resolveDisputeAction } from "@/actions/dispute";
import { 
  AlertCircle, 
  Check, 
  X, 
  Loader2, 
  FileText, 
  Calendar, 
  User, 
  ShieldAlert, 
  RefreshCw 
} from "lucide-react";

interface Dispute {
  id: number;
  orderId: number;
  customerName: string;
  customerEmail: string;
  reason: string;
  amount: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  createdAt: string;
}

interface DisputesDashboardProps {
  initialDisputes: Dispute[];
}

export default function DisputesDashboard({ initialDisputes }: DisputesDashboardProps) {
  const [disputes, setDisputes] = useState<Dispute[]>(initialDisputes);
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleResolve = (disputeId: number, status: "APPROVED" | "REJECTED") => {
    setErrorMsg(null);
    setSuccessMsg(null);

    const confirmMsg = status === "APPROVED" 
      ? "Are you sure you want to approve this refund? This will cancel the order and reverse the vendor earnings."
      : "Are you sure you want to reject this refund request?";

    if (!confirm(confirmMsg)) return;

    startTransition(async () => {
      const res = await resolveDisputeAction(disputeId, status);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setDisputes(prev => 
          prev.map(d => d.id === disputeId ? { ...d, status } : d)
        );
        setSuccessMsg(
          status === "APPROVED" 
            ? "Dispute approved. Refund logged and vendor ledger updated." 
            : "Dispute request rejected."
        );
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    });
  };

  return (
    <div className="space-y-6">
      
      {/* Title Header */}
      <div className="border-b border-slate-200/60 pb-5">
        <h1 className="text-xl 2xl:text-2xl font-bold text-slate-800 tracking-tight">Refund & Disputes Desk</h1>
        <p className="text-slate-400 text-xs mt-0.5">Manage customer return claims, inspect refund issues, and reconcile vendor account ledger payouts.</p>
      </div>

      {/* Global Alerts */}
      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-150 text-rose-700 rounded-md text-xs font-semibold flex items-center gap-2">
          <AlertCircle size={15} />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-150 text-emerald-700 rounded-md text-xs font-semibold flex items-center gap-2">
          <Check size={15} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Disputes Table List */}
      <div className="bg-white border border-slate-200/60 shadow-xs rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Claims Log ({disputes.length})</h3>
          <button 
            onClick={() => window.location.reload()}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-50 rounded transition cursor-pointer"
            title="Refresh Claims"
          >
            <RefreshCw size={14} />
          </button>
        </div>

        {disputes.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-150 text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">
                  <th className="p-4 pl-6">Dispute ID</th>
                  <th className="p-4">Order ID</th>
                  <th className="p-4">Customer Details</th>
                  <th className="p-4">Reason / Claim Notes</th>
                  <th className="p-4">Refund Amount</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs 2xl:text-sm text-slate-700">
                {disputes.map((dispute) => {
                  return (
                    <tr key={dispute.id} className="hover:bg-slate-50/30 transition">
                      <td className="p-4 pl-6 font-semibold text-slate-800">
                        #DSP-{dispute.id}
                      </td>
                      <td className="p-4 font-semibold text-[#007e6f] hover:underline">
                        <a href={`/admin/orders/${dispute.orderId}`}>
                          #ORD-{dispute.orderId}
                        </a>
                      </td>
                      <td className="p-4">
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-800">{dispute.customerName}</span>
                          <span className="text-[10px] text-slate-400 font-medium">{dispute.customerEmail}</span>
                        </div>
                      </td>
                      <td className="p-4 max-w-xs">
                        <p className="line-clamp-2 text-slate-500 font-medium leading-relaxed">{dispute.reason}</p>
                      </td>
                      <td className="p-4 font-bold text-slate-800">
                        ₹{parseFloat(dispute.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded-full font-extrabold text-[9px] uppercase tracking-wide inline-block ${
                          dispute.status === "PENDING"
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : dispute.status === "APPROVED"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}>
                          {dispute.status}
                        </span>
                      </td>
                      <td className="p-4 pr-6 text-right">
                        {dispute.status === "PENDING" ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleResolve(dispute.id, "APPROVED")}
                              disabled={isPending}
                              className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-350 text-white text-[10px] font-bold rounded shadow-xs transition flex items-center gap-1 cursor-pointer"
                            >
                              {isPending ? <Loader2 size={10} className="animate-spin" /> : <Check size={10} />}
                              Approve
                            </button>
                            <button
                              onClick={() => handleResolve(dispute.id, "REJECTED")}
                              disabled={isPending}
                              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-350 text-white text-[10px] font-bold rounded shadow-xs transition flex items-center gap-1 cursor-pointer"
                            >
                              {isPending ? <Loader2 size={10} className="animate-spin" /> : <X size={10} />}
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Resolved</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <ShieldAlert className="mx-auto text-slate-300" size={32} />
            <h4 className="text-xs font-bold text-slate-700">No active refund disputes</h4>
            <p className="text-[10px] text-slate-400">All customer cancellation and return claims have been resolved.</p>
          </div>
        )}
      </div>

    </div>
  );
}
