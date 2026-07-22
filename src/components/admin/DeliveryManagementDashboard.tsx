"use client";

import React, { useState, useTransition } from "react";
import { updateDeliveryBoyStatusAction, DeliveryStatus } from "@/actions/delivery";
import { 
  Search, 
  Loader2, 
  AlertCircle,
  CheckCircle,
  XCircle,
  Truck,
  FileText,
  User,
  ShieldCheck,
  UserX
} from "lucide-react";

interface DeliveryBoy {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  createdAt: string;
  vehicleNumber: string;
  licenseNumber: string;
  status: DeliveryStatus;
  isActive: boolean;
}

interface DeliveryManagementDashboardProps {
  initialList: DeliveryBoy[];
}

export default function DeliveryManagementDashboard({ initialList }: DeliveryManagementDashboardProps) {
  const [list, setList] = useState<DeliveryBoy[]>(initialList);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filter list
  const filteredList = list.filter((item) => {
    const matchesSearch = 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.phone && item.phone.includes(searchTerm)) ||
      item.vehicleNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.licenseNumber.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "ALL" || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Handle status update
  const handleUpdateStatus = (userId: number, nextStatus: DeliveryStatus) => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await updateDeliveryBoyStatusAction(userId, nextStatus);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setList(prev => 
          prev.map(item => item.id === userId ? { ...item, status: nextStatus } : item)
        );
      }
    });
  };

  // Render status badge
  const getStatusBadge = (status: DeliveryStatus) => {
    switch (status) {
      case "PENDING":
        return <span className="bg-amber-50 text-amber-700 font-extrabold px-2 py-0.5 rounded text-[10px] tracking-wide border border-amber-100 uppercase">Awaiting Approval</span>;
      case "APPROVED":
        return <span className="bg-emerald-50 text-emerald-700 font-extrabold px-2 py-0.5 rounded text-[10px] tracking-wide border border-emerald-100 uppercase">Approved / Active</span>;
      case "SUSPENDED":
        return <span className="bg-rose-50 text-rose-700 font-extrabold px-2 py-0.5 rounded text-[10px] tracking-wide border border-rose-100 uppercase">Suspended</span>;
      default:
        return <span className="bg-slate-50 text-slate-700 font-extrabold px-2 py-0.5 rounded text-[10px] border border-slate-100">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      
      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-150 text-rose-700 rounded-md text-xs font-semibold flex items-center gap-2">
          <AlertCircle size={15} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Action Bar */}
      <div className="bg-white border border-slate-200/60 shadow-xs rounded-md p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        
        {/* Search */}
        <div className="relative max-w-md w-full">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search size={14} />
          </span>
          <input
            type="text"
            placeholder="Search by Name, Email, Phone, Vehicle, or License ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-9 pr-3 py-2.5 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {/* Status Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {["ALL", "PENDING", "APPROVED", "SUSPENDED"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer select-none ${
                statusFilter === status
                  ? "bg-slate-800 text-white shadow-xs"
                  : "bg-slate-50 border border-slate-200 text-slate-500 hover:text-slate-800"
              }`}
            >
              {status === "ALL" ? "All Partners" : status}
            </button>
          ))}
        </div>
      </div>

      {/* Partners List Table */}
      <div className="bg-white border border-slate-200/60 shadow-xs rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-150 text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">
                <th className="p-4 pl-6">Rider</th>
                <th className="p-4">Phone</th>
                <th className="p-4">Vehicle Details</th>
                <th className="p-4">License ID</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right pr-6">Moderation Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-slate-400 text-xs">
                    No matching delivery partners found.
                  </td>
                </tr>
              ) : (
                filteredList.map((rider) => {
                  return (
                    <tr key={rider.id} className="hover:bg-slate-50/20 transition text-xs">
                      {/* Name & Email */}
                      <td className="p-4 pl-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs">
                            <User size={13} />
                          </div>
                          <div className="leading-tight">
                            <p className="font-bold text-slate-800">{rider.name}</p>
                            <span className="text-[10px] text-slate-400 font-medium">{rider.email}</span>
                          </div>
                        </div>
                      </td>

                      {/* Phone */}
                      <td className="p-4 text-slate-600 font-semibold">
                        {rider.phone || "N/A"}
                      </td>

                      {/* Vehicle Number */}
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <Truck size={13} className="text-slate-400" />
                          <span className="font-bold uppercase tracking-wider">{rider.vehicleNumber}</span>
                        </div>
                      </td>

                      {/* License Number */}
                      <td className="p-4">
                        <div className="flex items-center gap-1.5 text-slate-700">
                          <FileText size={13} className="text-slate-400" />
                          <span className="font-semibold uppercase">{rider.licenseNumber}</span>
                        </div>
                      </td>

                      {/* Status */}
                      <td className="p-4">
                        {getStatusBadge(rider.status)}
                      </td>

                      {/* Actions */}
                      <td className="p-4 text-right pr-6">
                        <div className="flex items-center justify-end gap-2">
                          {rider.status !== "APPROVED" && (
                            <button
                              onClick={() => handleUpdateStatus(rider.id, "APPROVED")}
                              disabled={isPending}
                              className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 font-bold rounded text-[10px] uppercase transition cursor-pointer flex items-center gap-1"
                            >
                              <ShieldCheck size={11} />
                              Approve
                            </button>
                          )}
                          {rider.status !== "SUSPENDED" && (
                            <button
                              onClick={() => handleUpdateStatus(rider.id, "SUSPENDED")}
                              disabled={isPending}
                              className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold rounded text-[10px] uppercase transition cursor-pointer flex items-center gap-1"
                            >
                              <UserX size={11} />
                              Suspend
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
