"use client";

import React, { useState, useTransition, useMemo } from "react";
import { updateVendorStatus } from "@/actions/vendor";
import { 
  Users, 
  Search, 
  Filter, 
  CheckCircle, 
  AlertCircle, 
  Loader2, 
  X, 
  ShieldCheck, 
  FileCheck,
  Building,
  User,
  Mail,
  UserCheck,
  Ban
} from "lucide-react";

interface VendorRow {
  id: number;
  storeName: string;
  description: string | null;
  taxId: string | null;
  status: "PENDING" | "APPROVED" | "SUSPENDED";
  commissionRate: string;
  name: string;
  email: string;
  bankDetails: string | null;
  createdAt: string;
  totalSales: number;
  totalOrders: number;
  deliveredOrdersCount: number;
  totalProducts: number;
  products: { id: number; name: string; sku: string; price: string; stock: number; status: string }[];
  salesHistory: { date: string; sales: number; count: number }[];
}

interface VendorsDashboardProps {
  initialVendors: VendorRow[];
}

export default function VendorsDashboard({ initialVendors }: VendorsDashboardProps) {
  const [vendors, setVendors] = useState<VendorRow[]>(initialVendors);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");

  // Selected vendor for review modal
  const [selectedVendor, setSelectedVendor] = useState<VendorRow | null>(null);

  // Verification simulation states
  const [verifyingGst, setVerifyingGst] = useState(false);
  const [gstStatus, setGstStatus] = useState<"IDLE" | "SUCCESS" | "FAILED">("IDLE");

  const [verifyingBank, setVerifyingBank] = useState(false);
  const [bankStatus, setBankStatus] = useState<"IDLE" | "SUCCESS" | "FAILED">("IDLE");

  // Feedback notifications
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  // Filter vendors client-side
  const filteredVendors = useMemo(() => {
    return vendors.filter((v) => {
      const matchesSearch =
        v.storeName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (v.taxId || "").toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus =
        selectedStatus === "all" || v.status === selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }, [vendors, searchQuery, selectedStatus]);

  // Open modal and reset verification steps
  const openReviewModal = (vendor: VendorRow) => {
    setSelectedVendor(vendor);
    setGstStatus("IDLE");
    setBankStatus("IDLE");
  };

  // Close modal
  const closeReviewModal = () => {
    setSelectedVendor(null);
  };

  // Simulate GST Validation query
  const handleVerifyGst = () => {
    setVerifyingGst(true);
    setTimeout(() => {
      setVerifyingGst(false);
      setGstStatus("SUCCESS");
    }, 1200);
  };

  // Simulate Bank validation (Penny Drop)
  const handleVerifyBank = () => {
    setVerifyingBank(true);
    setTimeout(() => {
      setVerifyingBank(false);
      setBankStatus("SUCCESS");
    }, 1200);
  };

  // Handle status updates (Approve / Suspend)
  const handleStatusUpdate = (vendorId: number, status: "APPROVED" | "SUSPENDED") => {
    setSuccessMsg(null);
    setErrorMsg(null);

    startTransition(async () => {
      const result = await updateVendorStatus(vendorId, status);
      
      if (result.error) {
        setErrorMsg(result.error);
      } else if (result.success) {
        setSuccessMsg(result.message || `Store status updated to ${status}.`);
        
        // Update local state instantly
        setVendors(
          vendors.map((v) => (v.id === vendorId ? { ...v, status } : v))
        );
        closeReviewModal();
      }
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Title Header */}
      <div className="flex items-center justify-between border-b border-slate-200/60 pb-5">
        <div>
          <h1 className="text-xl 2xl:text-2xl font-bold text-slate-800 tracking-tight">Merchant & Vendors Queue</h1>
          <p className="text-slate-400 text-xs 2xl:text-sm mt-0.5">Audit seller verification details, verify GST/Tax identifiers, and manage store status levels.</p>
        </div>
      </div>

      {/* Alert banners */}
      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 rounded-md text-xs font-semibold flex items-center gap-2">
          <AlertCircle size={15} />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-md text-xs font-semibold flex items-center gap-2 animate-in slide-in-from-top-1 duration-150">
          <CheckCircle size={15} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* FILTER & SEARCH PANEL */}
      <div className="bg-white border border-slate-200/60 rounded-md p-4 shadow-sm flex flex-col sm:flex-row items-center gap-3 select-none">
        {/* Search Input */}
        <div className="relative flex-1 w-full">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
            <Search size={14} />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search store name, tax ID, or owner..."
            className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md pl-9 pr-4 py-2 outline-none focus:border-indigo-500 transition placeholder-slate-400"
          />
        </div>

        {/* Status Dropdown */}
        <div className="relative w-full sm:w-44 flex items-center gap-1.5">
          <Filter size={13} className="text-slate-400 hidden xs:inline" />
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="w-full text-xs 2xl:text-sm text-slate-700 bg-white border border-slate-200 rounded-md p-2 outline-none focus:border-indigo-500 transition"
          >
            <option value="all">All Statuses</option>
            <option value="PENDING">Pending Review</option>
            <option value="APPROVED">Approved Stores</option>
            <option value="SUSPENDED">Suspended Stores</option>
          </select>
        </div>
      </div>

      {/* QUEUE TABLE LIST */}
      <div className="bg-white border border-slate-200/60 rounded-md shadow-sm overflow-hidden relative">
        {isPending && (
          <div className="absolute inset-0 bg-white/60 flex items-center justify-center z-10 transition">
            <div className="flex items-center gap-1.5 text-xs text-indigo-600 font-bold bg-white px-4 py-2 border border-slate-200 rounded-md shadow-sm">
              <Loader2 size={14} className="animate-spin" />
              Updating store record...
            </div>
          </div>
        )}

        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Merchant Database</span>
          <span className="text-[10px] 2xl:text-xs bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded">
            {filteredVendors.length} Profiles Displayed
          </span>
        </div>

        {filteredVendors.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400 pl-6">Store Details</th>
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400">Owner Details</th>
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400">Products</th>
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400">Sales (GMV)</th>
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400">Orders Status</th>
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400">Tax ID / GSTIN</th>
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400">Onboard Date</th>
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400">Status</th>
                  <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400 pr-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150">
                {filteredVendors.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/20 transition text-xs 2xl:text-sm">
                    {/* Store Title */}
                    <td className="p-4 pl-6">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-xs shadow-sm">
                          {v.storeName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-800 block truncate max-w-xs">{v.storeName}</span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">Comm. rate: {parseFloat(v.commissionRate)}%</span>
                        </div>
                      </div>
                    </td>

                    {/* Owner Details */}
                    <td className="p-4">
                      <div className="min-w-0">
                        <span className="text-slate-700 font-semibold block">{v.name}</span>
                        <span className="text-[10px] text-slate-400 block font-mono">{v.email}</span>
                      </div>
                    </td>

                    {/* Products */}
                    <td className="p-4">
                      <span className="text-slate-700 font-bold block">{v.totalProducts ?? 0} items</span>
                    </td>

                    {/* Total Sales */}
                    <td className="p-4">
                      <span className="text-emerald-600 font-bold">₹{(v.totalSales ?? 0).toLocaleString("en-IN")}</span>
                    </td>

                    {/* Total Orders */}
                    <td className="p-4">
                      <span className="text-slate-700 font-bold block">{v.totalOrders ?? 0} Recd</span>
                      <span className="text-[10px] text-emerald-600 font-semibold block">{v.deliveredOrdersCount ?? 0} Delv</span>
                    </td>

                    {/* Tax ID */}
                    <td className="p-4">
                      <span className="text-slate-500 font-mono font-medium">{v.taxId || "N/A"}</span>
                    </td>

                    {/* Onboard Date */}
                    <td className="p-4">
                      <span className="text-slate-400">
                        {(() => {
                          const d = new Date(v.createdAt);
                          const day = String(d.getDate()).padStart(2, "0");
                          const month = String(d.getMonth() + 1).padStart(2, "0");
                          const year = d.getFullYear();
                          return `${day}/${month}/${year}`;
                        })()}
                      </span>
                    </td>

                    {/* Status badge */}
                    <td className="p-4">
                      <span className={`font-bold px-2 py-0.5 rounded text-[10px] uppercase ${
                        v.status === "APPROVED"
                          ? "bg-emerald-50 text-emerald-700"
                          : v.status === "PENDING"
                          ? "bg-amber-50 text-amber-700 animate-pulse"
                          : "bg-rose-50 text-rose-700"
                      }`}>
                        {v.status}
                      </span>
                    </td>

                    {/* Action button */}
                    <td className="p-4 pr-6 text-right">
                      <button
                        onClick={() => openReviewModal(v)}
                        className="px-3 py-1.5 border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/50 hover:text-indigo-600 text-slate-600 text-[10px] 2xl:text-xs font-bold rounded transition cursor-pointer"
                      >
                        Review & Verify
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-16 text-center select-none">
            <div className="w-12 h-12 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 mx-auto mb-3 shadow-sm">
              <Users size={20} />
            </div>
            <h3 className="text-xs font-bold text-slate-700">No merchants listed</h3>
            <p className="text-slate-400 text-[10px] mt-0.5">No profiles match the specified filters or search parameters.</p>
          </div>
        )}
      </div>

      {/* DYNAMIC REVIEW & VERIFY DETAILED MODAL POPUP */}
      {selectedVendor && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200/80 shadow-2xl rounded-md w-full max-w-[640px] overflow-hidden flex flex-col animate-in scale-in duration-200">
            
            {/* Modal Header */}
            <div className="px-6 py-4.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck size={18} className="text-indigo-600" />
                <h3 className="text-xs 2xl:text-sm font-bold text-slate-800 uppercase tracking-wider">Merchant Profile Audit</h3>
              </div>
              <button 
                onClick={closeReviewModal}
                className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-100 rounded transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-6 space-y-6 overflow-y-auto max-h-[500px]">
              
              {/* Store Intro */}
              <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                <div className="w-12 h-12 rounded bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-lg shadow-sm">
                  {selectedVendor.storeName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h4 className="font-bold text-sm 2xl:text-base text-slate-800">{selectedVendor.storeName}</h4>
                  <span className="text-[10px] 2xl:text-xs text-slate-400 block mt-0.5">Applying for: Merchant Account</span>
                </div>
              </div>

              {/* Grid 1: Basic User Owner details */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                    <User size={10} /> Owner Name
                  </span>
                  <span className="text-xs font-semibold text-slate-800 block">{selectedVendor.name}</span>
                </div>
                <div className="space-y-1">
                  <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                    <Mail size={10} /> Registered Email
                  </span>
                  <span className="text-xs font-semibold text-slate-800 block font-mono">{selectedVendor.email}</span>
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1 pt-1">
                <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Store Description</span>
                <p className="text-xs text-slate-500 leading-normal">
                  {selectedVendor.description || "No description provided by merchant."}
                </p>
              </div>

              {/* Store Performance Analytics */}
              <div className="border-t border-slate-100 pt-4 space-y-3">
                <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">Store Performance Analytics</span>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-lg">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Total Sales (GMV)</span>
                    <span className="text-base font-black text-emerald-600 block mt-1">₹{selectedVendor.totalSales.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-lg">
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Total Completed Orders</span>
                    <span className="text-base font-black text-slate-700 block mt-1">{selectedVendor.totalOrders} Orders</span>
                  </div>
                </div>

                {/* Daily Sales Chart/List */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider block">Daily Revenue History (Last 7 Days)</span>
                  {selectedVendor.salesHistory && selectedVendor.salesHistory.length > 0 ? (
                    <div className="bg-white border border-slate-200/60 rounded-md overflow-hidden shadow-sm">
                      <div className="grid grid-cols-3 bg-slate-50 px-3 py-1.5 border-b border-slate-100 text-[9px] font-black text-slate-400 uppercase tracking-wider">
                        <span>Date</span>
                        <span>Orders</span>
                        <span className="text-right">Revenue</span>
                      </div>
                      <div className="divide-y divide-slate-100 max-h-[140px] overflow-y-auto">
                        {selectedVendor.salesHistory.map((day, idx) => (
                          <div key={idx} className="grid grid-cols-3 px-3 py-2 text-[11px] font-medium text-slate-600 items-center">
                            <span className="font-semibold text-slate-700">{day.date}</span>
                            <span>{day.count} orders</span>
                            <span className="text-right text-emerald-600 font-bold">₹{day.sales.toLocaleString("en-IN")}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-4 bg-slate-50/50 border border-dashed border-slate-200 rounded text-[10px] text-slate-400">
                      No sales records found for this merchant yet.
                    </div>
                  )}
                </div>

                {/* Listed Products Catalog */}
                <div className="space-y-1.5 pt-3 border-t border-slate-100">
                  <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider block">Listed Products Catalog ({selectedVendor.products ? selectedVendor.products.length : 0})</span>
                  {selectedVendor.products && selectedVendor.products.length > 0 ? (
                    <div className="bg-white border border-slate-200/60 rounded-md overflow-hidden shadow-sm">
                      <div className="grid grid-cols-4 bg-slate-50 px-3 py-1.5 border-b border-slate-100 text-[9px] font-black text-slate-400 uppercase tracking-wider">
                        <span className="col-span-2">Product Name</span>
                        <span>SKU / Price</span>
                        <span className="text-right">Stock / Status</span>
                      </div>
                      <div className="divide-y divide-slate-100 max-h-[160px] overflow-y-auto">
                        {selectedVendor.products.map((p, idx) => (
                          <div key={idx} className="grid grid-cols-4 px-3 py-2 text-[11px] font-medium text-slate-600 items-center">
                            <span className="col-span-2 font-bold text-slate-700 truncate pr-2">{p.name}</span>
                            <div className="flex flex-col text-left">
                              <span className="text-[9px] text-slate-400 font-mono">{p.sku}</span>
                              <span className="font-bold text-slate-600">₹{parseFloat(p.price).toFixed(2)}</span>
                            </div>
                            <div className="text-right flex flex-col items-end">
                              <span className="font-bold text-slate-700">{p.stock} units</span>
                              <span>
                                <span className={`px-1.5 py-0.2 rounded-full font-bold text-[8px] uppercase inline-block mt-0.5 ${
                                  p.status === "ACTIVE" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"
                                }`}>
                                  {p.status}
                                </span>
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-4 bg-slate-50/50 border border-dashed border-slate-200 rounded text-[10px] text-slate-400">
                      No products added by this merchant yet.
                    </div>
                  )}
                </div>

              </div>

              {/* Verification Section: TAX/GSTIN Registry Query */}
              <div className="p-4 border border-slate-100 bg-slate-50/50 rounded space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Step 1: Government Tax Registry</span>
                  <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                    gstStatus === "SUCCESS" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                  }`}>
                    {gstStatus === "SUCCESS" ? "Verified" : "Pending Query"}
                  </span>
                </div>
                
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-slate-800 block font-mono">{selectedVendor.taxId}</span>
                    <span className="text-[9px] text-slate-400 block mt-0.5">Submit to perform active verification check.</span>
                  </div>
                  
                  <button
                    onClick={handleVerifyGst}
                    disabled={verifyingGst || gstStatus === "SUCCESS"}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-100 text-white disabled:text-slate-400 text-[10px] font-bold rounded transition flex items-center gap-1 cursor-pointer"
                  >
                    {verifyingGst ? (
                      <>
                        <Loader2 size={12} className="animate-spin" />
                        Querying...
                      </>
                    ) : gstStatus === "SUCCESS" ? (
                      <>
                        <FileCheck size={12} />
                        Entity Valid
                      </>
                    ) : (
                      "Verify Tax ID"
                    )}
                  </button>
                </div>
              </div>

              {/* Verification Section: Bank Penny Drop */}
              <div className="p-4 border border-slate-100 bg-slate-50/50 rounded space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Step 2: Bank Penny-Drop validation</span>
                  <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                    bankStatus === "SUCCESS" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                  }`}>
                    {bankStatus === "SUCCESS" ? "Verified" : "Pending Query"}
                  </span>
                </div>
                
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-slate-800 block font-mono truncate max-w-xs">{selectedVendor.bankDetails || "Not provided"}</span>
                    <span className="text-[9px] text-slate-400 block mt-0.5">Submit 1 Rupee penny-drop to check account active status.</span>
                  </div>
                  
                  <button
                    onClick={handleVerifyBank}
                    disabled={verifyingBank || bankStatus === "SUCCESS" || !selectedVendor.bankDetails}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-100 text-white disabled:text-slate-400 text-[10px] font-bold rounded transition flex items-center gap-1 cursor-pointer"
                  >
                    {verifyingBank ? (
                      <>
                        <Loader2 size={12} className="animate-spin" />
                        Verifying...
                      </>
                    ) : bankStatus === "SUCCESS" ? (
                      <>
                        <FileCheck size={12} />
                        Acc. Active
                      </>
                    ) : (
                      "Penny Drop"
                    )}
                  </button>
                </div>
              </div>

            </div>

            {/* Modal Footer Controls (Real Actions) */}
            <div className="px-6 py-4.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={closeReviewModal}
                className="px-4 py-2 border border-slate-200 bg-white hover:bg-slate-150 text-slate-600 text-xs font-bold rounded transition cursor-pointer"
              >
                Close Audit
              </button>

              <div className="flex items-center gap-2">
                {/* Suspend Button */}
                {selectedVendor.status !== "SUSPENDED" && (
                  <button
                    onClick={() => handleStatusUpdate(selectedVendor.id, "SUSPENDED")}
                    className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded border border-rose-100 transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Ban size={12} />
                    Suspend Store
                  </button>
                )}

                {/* Approve Button */}
                {selectedVendor.status !== "APPROVED" && (
                  <button
                    onClick={() => handleStatusUpdate(selectedVendor.id, "APPROVED")}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded shadow-sm transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserCheck size={12} />
                    Approve Store
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
