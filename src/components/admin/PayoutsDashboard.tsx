"use client";

import React, { useState, useTransition } from "react";
import { updatePayoutRequestStatusAction } from "@/actions/vendor";
import { 
  Check, 
  X, 
  Search, 
  Loader2, 
  CreditCard, 
  Building, 
  Calendar, 
  DollarSign,
  AlertCircle,
  FileText,
  Clock,
  UserCheck
} from "lucide-react";

interface PayoutRequest {
  id: number;
  vendorId: number;
  storeName: string;
  bankDetails: string | null;
  amount: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  referenceNumber: string | null;
  createdAt: string;
}

interface PayoutsDashboardProps {
  initialPayouts: PayoutRequest[];
}

export default function PayoutsDashboard({ initialPayouts }: PayoutsDashboardProps) {
  const [payouts, setPayouts] = useState<PayoutRequest[]>(initialPayouts);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [activeRequest, setActiveRequest] = useState<PayoutRequest | null>(null);
  const [refNumber, setRefNumber] = useState("");

  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filter requests
  const filteredPayouts = payouts.filter((payout) => {
    const matchesSearch = 
      payout.storeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payout.id.toString().includes(searchTerm) ||
      (payout.referenceNumber && payout.referenceNumber.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = statusFilter === "ALL" || payout.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Approve payout request
  const handleApprove = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRequest) return;
    if (!refNumber.trim()) {
      alert("Please enter a bank reference number.");
      return;
    }

    setErrorMsg(null);
    startTransition(async () => {
      const res = await updatePayoutRequestStatusAction(activeRequest.id, "APPROVED", refNumber.trim());
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setPayouts(prev => 
          prev.map(p => p.id === activeRequest.id ? { ...p, status: "APPROVED", referenceNumber: refNumber.trim() } : p)
        );
        setActiveRequest(null);
        setRefNumber("");
      }
    });
  };

  // Reject payout request
  const handleReject = (id: number) => {
    if (!confirm("Are you sure you want to reject this payout request?")) return;

    setErrorMsg(null);
    startTransition(async () => {
      const res = await updatePayoutRequestStatusAction(id, "REJECTED");
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setPayouts(prev => 
          prev.map(p => p.id === id ? { ...p, status: "REJECTED" } : p)
        );
      }
    });
  };

  return (
    <div className="space-y-6">
      
      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-150 text-rose-700 rounded-md text-xs font-semibold flex items-center gap-2">
          <AlertCircle size={15} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Filter and Search Action bar */}
      <div className="bg-white border border-slate-200/60 shadow-xs rounded-md p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        
        {/* Search */}
        <div className="relative max-w-md w-full">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search size={14} />
          </span>
          <input
            type="text"
            placeholder="Search by ID, store name, or reference number..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-9 pr-3 py-2.5 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {/* Status filters */}
        <div className="flex flex-wrap items-center gap-2">
          {["ALL", "PENDING", "APPROVED", "REJECTED"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer select-none ${
                statusFilter === status
                  ? "bg-slate-800 text-white shadow-xs"
                  : "bg-slate-50 border border-slate-200 text-slate-500 hover:text-slate-800"
              }`}
            >
              {status === "ALL" ? "All Requests" : status}
            </button>
          ))}
        </div>
      </div>

      {/* Payouts list table */}
      <div className="bg-white border border-slate-200/60 shadow-xs rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-150 text-[10px] 2xl:text-xs font-extrabold uppercase text-slate-400 tracking-wider">
                <th className="p-4 pl-6">Req ID</th>
                <th className="p-4">Store Name</th>
                <th className="p-4">Requested Date</th>
                <th className="p-4">Payout Amount</th>
                <th className="p-4">Bank Details</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right pr-6">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayouts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-12 text-center text-slate-400 text-xs">
                    No merchant payouts pending or completed.
                  </td>
                </tr>
              ) : (
                filteredPayouts.map((request) => {
                  const reqDate = new Date(request.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                  });

                  return (
                    <tr key={request.id} className="hover:bg-slate-50/20 transition text-xs 2xl:text-sm">
                      <td className="p-4 pl-6 font-extrabold text-slate-800">
                        #PAY-{5000 + request.id}
                      </td>
                      <td className="p-4 font-bold text-slate-800">{request.storeName}</td>
                      <td className="p-4 text-slate-500 font-semibold">{reqDate}</td>
                      <td className="p-4 font-extrabold text-[#007e6f]">
                        ₹{parseFloat(request.amount).toLocaleString("en-IN")}
                      </td>
                      <td className="p-4 text-slate-500 max-w-[200px] truncate" title={request.bankDetails || ""}>
                        {request.bankDetails || "N/A"}
                      </td>
                      <td className="p-4">
                        {request.status === "PENDING" && (
                          <span className="bg-amber-50 text-amber-700 border border-amber-100 font-extrabold px-2 py-0.5 rounded text-[10px]">PENDING</span>
                        )}
                        {request.status === "APPROVED" && (
                          <div className="flex flex-col">
                            <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 font-extrabold px-2 py-0.5 rounded text-[10px] self-start">SETTLED</span>
                            {request.referenceNumber && <span className="text-[9px] text-slate-400 font-mono mt-0.5">Ref: {request.referenceNumber}</span>}
                          </div>
                        )}
                        {request.status === "REJECTED" && (
                          <span className="bg-rose-50 text-rose-700 border border-rose-100 font-extrabold px-2 py-0.5 rounded text-[10px]">REJECTED</span>
                        )}
                      </td>
                      <td className="p-4 text-right pr-6">
                        {request.status === "PENDING" ? (
                          <div className="flex justify-end gap-1.5">
                            <button
                              onClick={() => { setActiveRequest(request); setRefNumber(""); }}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold uppercase transition flex items-center gap-0.5 cursor-pointer"
                            >
                              <Check size={11} />
                              Settle
                            </button>
                            <button
                              onClick={() => handleReject(request.id)}
                              className="px-2 py-1 bg-rose-50 border border-rose-300 text-rose-600 hover:bg-rose-100/50 rounded text-[10px] font-bold uppercase transition flex items-center gap-0.5 cursor-pointer"
                            >
                              <X size={11} />
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-bold uppercase italic">Processed</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* =========================================================================
         SETTLEMENT MODAL SHEET (REQUEST REFERENCE NUMBER)
         ========================================================================= */}
      {activeRequest && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <form onSubmit={handleApprove} className="bg-white border border-slate-200 shadow-xl rounded-md max-w-md w-full p-6 space-y-5 animate-in zoom-in-95 duration-200">
            
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <CreditCard size={14} />
                Settle Payout Request
              </h3>
              <button
                type="button"
                onClick={() => setActiveRequest(null)}
                className="text-slate-400 hover:text-slate-600 font-extrabold text-xs cursor-pointer border border-slate-200 px-2 py-0.5 rounded"
              >
                Cancel
              </button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="bg-slate-50 p-4 border border-slate-150 rounded space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-400">Merchant Store:</span>
                  <span className="font-bold text-slate-800">{activeRequest.storeName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Payout Amount:</span>
                  <span className="font-bold text-[#007e6f]">₹{parseFloat(activeRequest.amount).toFixed(2)}</span>
                </div>
                <div className="border-t border-slate-200/60 pt-1.5 flex flex-col gap-0.5 mt-1.5">
                  <span className="text-slate-400 font-semibold flex items-center gap-1"><Building size={12} /> Bank details:</span>
                  <p className="font-mono text-slate-600 bg-white p-2 rounded border border-slate-100 text-[10px] leading-relaxed break-all mt-0.5 select-all">
                    {activeRequest.bankDetails || "No bank details registered by seller."}
                  </p>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Bank Transaction Reference / UTR Number</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. UTR123984029342"
                  value={refNumber}
                  onChange={(e) => setRefNumber(e.target.value)}
                  className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3 py-2.5 focus:border-[#007e6f] focus:outline-none"
                />
                <span className="text-[9px] text-slate-400 leading-tight block">Please dispatch this transfer from your commercial account and copy-paste the UTR ID.</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-bold rounded-md shadow-xs transition flex items-center justify-center gap-1 cursor-pointer"
            >
              {isPending ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  Settle balance...
                </>
              ) : (
                "Confirm & Mark Settled"
              )}
            </button>

          </form>
        </div>
      )}

    </div>
  );
}
