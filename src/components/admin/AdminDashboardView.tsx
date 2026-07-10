"use client";

import React, { useState, useTransition } from "react";
import { toggleSystemMode, updateVendorStatus } from "@/actions/vendor";
import {
  TrendingUp,
  Users,
  Package,
  Percent,
  CheckCircle,
  XCircle,
  Plus,
  ArrowUpRight,
  ShieldCheck,
  Building,
  Store,
  DollarSign,
  Loader2,
  FileText,
  CreditCard,
  User,
  Eye,
  Check,
  AlertCircle
} from "lucide-react";

interface PendingVendor {
  id: number;
  storeName: string;
  description: string | null;
  taxId: string | null;
  status: string;
  commissionRate: string;
  name: string;
  email: string;
  bankDetails?: string | null;
}

interface PlatformStats {
  activeVendors: number;
  pendingVendors: number;
  totalProducts: number;
  totalGMV: number;
  commission: number;
}

interface SystemSettings {
  id: number;
  isMultiVendor: boolean;
  siteName: string;
}

interface AdminDashboardViewProps {
  initialVendors: PendingVendor[];
  initialStats: PlatformStats;
  initialSettings: SystemSettings;
}

export default function AdminDashboardView({
  initialVendors,
  initialStats,
  initialSettings
}: AdminDashboardViewProps) {
  const [isMultiVendor, setIsMultiVendor] = useState(initialSettings.isMultiVendor);
  const [vendorsQueue, setVendorsQueue] = useState<PendingVendor[]>(initialVendors);
  const [stats, setStats] = useState<PlatformStats>(initialStats);
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Review Drawer state
  const [activeReviewVendor, setActiveReviewVendor] = useState<PendingVendor | null>(null);
  const [gstVerificationState, setGstVerificationState] = useState<"idle" | "loading" | "verified" | "error">("idle");
  const [bankVerificationState, setBankVerificationState] = useState<"idle" | "loading" | "verified" | "error">("idle");
  const [verifiedGstName, setVerifiedGstName] = useState<string>("");
  const [verifiedBankName, setVerifiedBankName] = useState<string>("");

  // Toggle Single vs Multi vendor mode in Database
  const handleToggleMode = (mode: boolean) => {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await toggleSystemMode(mode);
      if (result.error) {
        setErrorMessage(result.error);
      } else {
        setIsMultiVendor(mode);
      }
    });
  };

  // Open review drawer
  const openReviewDrawer = (vendor: PendingVendor) => {
    setActiveReviewVendor(vendor);
    setGstVerificationState("idle");
    setBankVerificationState("idle");
    setVerifiedGstName("");
    setVerifiedBankName("");
  };

  // Close review drawer
  const closeReviewDrawer = () => {
    setActiveReviewVendor(null);
  };

  // Mock GST Verification API Call
  const handleVerifyGst = () => {
    if (!activeReviewVendor) return;
    setGstVerificationState("loading");
    
    // Simulate API call delay
    setTimeout(() => {
      // Validate GST format basic rule (15 chars)
      const isFormatValid = (activeReviewVendor.taxId || "").length >= 10;
      if (isFormatValid) {
        setGstVerificationState("verified");
        setVerifiedGstName(activeReviewVendor.name); // Simulating fetched name matches owner name
      } else {
        setGstVerificationState("error");
      }
    }, 1500);
  };

  // Mock Bank Account Verification (Penny Drop) API Call
  const handleVerifyBank = () => {
    if (!activeReviewVendor) return;
    setBankVerificationState("loading");

    // Simulate API call delay
    setTimeout(() => {
      setBankVerificationState("verified");
      setVerifiedBankName(activeReviewVendor.name); // Simulating matching account holder name
    }, 1500);
  };

  // Approve a pending vendor
  const handleApproveVendor = async (id: number) => {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await updateVendorStatus(id, "APPROVED");
      if (result.error) {
        setErrorMessage(result.error);
      } else {
        setVendorsQueue(vendorsQueue.filter((v) => v.id !== id));
        // Increment active vendor count in local UI stats
        setStats(prev => ({
          ...prev,
          activeVendors: prev.activeVendors + 1,
          pendingVendors: Math.max(0, prev.pendingVendors - 1)
        }));
        closeReviewDrawer();
      }
    });
  };

  // Reject a pending vendor
  const handleRejectVendor = async (id: number) => {
    setErrorMessage(null);
    startTransition(async () => {
      const result = await updateVendorStatus(id, "SUSPENDED");
      if (result.error) {
        setErrorMessage(result.error);
      } else {
        setVendorsQueue(vendorsQueue.filter((v) => v.id !== id));
        setStats(prev => ({
          ...prev,
          pendingVendors: Math.max(0, prev.pendingVendors - 1)
        }));
        closeReviewDrawer();
      }
    });
  };

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 2xl:space-y-8 font-sans relative">
      
      {/* Error Alert Panel */}
      {errorMessage && (
        <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 rounded-md text-xs font-semibold">
          {errorMessage}
        </div>
      )}

      {/* Upper Bar: Title & Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-200/60 pb-5">
        <div>
          <h1 className="text-xl 2xl:text-2xl font-bold text-slate-800 tracking-tight">Console Overview</h1>
          <p className="text-slate-400 text-xs 2xl:text-sm mt-0.5">Manage settings, platform metrics, and seller listings.</p>
        </div>

        {/* Global Toggler (Premium Segmented Tabs) */}
        <div className="bg-white border border-slate-200/60 shadow-sm rounded-md p-2 flex items-center justify-between gap-4 max-w-md w-full lg:w-auto">
          <div className="flex items-center gap-2 px-1">
            <div className={`p-1.5 rounded ${isMultiVendor ? 'bg-indigo-50 text-indigo-600' : 'bg-slate-50 text-slate-600'}`}>
              {isPending ? (
                <Loader2 size={16} className="animate-spin text-indigo-600" />
              ) : isMultiVendor ? (
                <Store size={16} className="2xl:size-[18px]" />
              ) : (
                <Building size={16} className="2xl:size-[18px]" />
              )}
            </div>
            <span className="text-xs 2xl:text-sm font-semibold text-slate-700 hidden sm:inline">System Mode</span>
          </div>

          <div className="flex bg-slate-100 p-0.5 rounded border border-slate-200/40 select-none">
            <button
              onClick={() => handleToggleMode(false)}
              disabled={isPending}
              className={`px-3 py-1 rounded text-xs 2xl:text-sm font-bold transition cursor-pointer disabled:opacity-50 ${
                !isMultiVendor
                  ? "bg-white text-slate-800 shadow-sm"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              Single-Vendor
            </button>
            <button
              onClick={() => handleToggleMode(true)}
              disabled={isPending}
              className={`px-3 py-1 rounded text-xs 2xl:text-sm font-bold transition cursor-pointer disabled:opacity-50 ${
                isMultiVendor
                  ? "bg-white text-indigo-600 shadow-sm"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              Multi-Vendor
            </button>
          </div>
        </div>
      </div>

      {/* Mode Advisory Alert */}
      <div className={`p-3.5 rounded-md border flex items-start gap-2.5 transition-colors ${
        isMultiVendor 
          ? 'bg-indigo-50/40 border-indigo-100/60 text-indigo-900' 
          : 'bg-emerald-50/40 border-emerald-100/60 text-emerald-900'
      }`}>
        <ShieldCheck size={16} className={`mt-0.5 flex-shrink-0 2xl:size-[18px] ${isMultiVendor ? 'text-indigo-500' : 'text-emerald-500'}`} />
        <div className="text-xs 2xl:text-sm leading-relaxed">
          {isMultiVendor ? (
            <p>
              <strong>Multi-Vendor Marketplace active:</strong> Individual sellers can register, list inventory, and request payout payouts. Admin receives <strong>10% commission</strong> per transaction.
            </p>
          ) : (
            <p>
              <strong>Single-Vendor Mode active:</strong> Independent seller registration portals are disabled. All checkout transactions process directly under the Super Admin catalog with 100% platform payout.
            </p>
          )}
        </div>
      </div>

      {/* Statistics Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 2xl:gap-6">
        {/* GMV Card */}
        <div className="bg-white border border-slate-200/60 rounded-md p-5 2xl:p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] 2xl:text-xs font-bold text-slate-400 uppercase tracking-wider">Gross Revenue (GMV)</span>
            <div className="w-7 h-7 2xl:w-8 2xl:h-8 rounded bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign size={15} className="2xl:size-[18px]" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-xl 2xl:text-2xl font-bold text-slate-800">₹{stats.totalGMV.toLocaleString()}</span>
            <span className="text-[10px] 2xl:text-xs font-bold text-emerald-600 flex items-center">
              <TrendingUp size={10} className="2xl:size-[12px]" />
              +12.4%
            </span>
          </div>
          <p className="text-[9px] 2xl:text-xs text-slate-400 mt-1">Platform transactions processed</p>
        </div>

        {/* Vendors Card */}
        <div className="bg-white border border-slate-200/60 rounded-md p-5 2xl:p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] 2xl:text-xs font-bold text-slate-400 uppercase tracking-wider">Active Sellers</span>
            <div className="w-7 h-7 2xl:w-8 2xl:h-8 rounded bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Users size={15} className="2xl:size-[18px]" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-xl 2xl:text-2xl font-bold text-slate-800">
              {isMultiVendor ? stats.activeVendors : "1 (Self)"}
            </span>
            {isMultiVendor && vendorsQueue.length > 0 && (
              <span className="text-[10px] 2xl:text-xs text-indigo-600 font-bold">+{vendorsQueue.length} pending</span>
            )}
          </div>
          <p className="text-[9px] 2xl:text-xs text-slate-400 mt-1">
            {isMultiVendor ? "Approved independent sellers" : "Admin manages all store stock"}
          </p>
        </div>

        {/* Products Card */}
        <div className="bg-white border border-slate-200/60 rounded-md p-5 2xl:p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] 2xl:text-xs font-bold text-slate-400 uppercase tracking-wider">Total Products</span>
            <div className="w-7 h-7 2xl:w-8 2xl:h-8 rounded bg-sky-50 text-sky-600 flex items-center justify-center">
              <Package size={15} className="2xl:size-[18px]" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-xl 2xl:text-2xl font-bold text-slate-800">{stats.totalProducts}</span>
            <span className="text-xs 2xl:text-sm text-slate-400 font-medium">items</span>
          </div>
          <p className="text-[9px] 2xl:text-xs text-slate-400 mt-1">
            {isMultiVendor ? "Across 12 categories" : "Self-uploaded catalog products"}
          </p>
        </div>

        {/* Earnings Card */}
        <div className="bg-white border border-slate-200/60 rounded-md p-5 2xl:p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] 2xl:text-xs font-bold text-slate-400 uppercase tracking-wider">
              {isMultiVendor ? "Admin Commission" : "Net Store Profit"}
            </span>
            <div className="w-7 h-7 2xl:w-8 2xl:h-8 rounded bg-amber-50 text-amber-600 flex items-center justify-center">
              <Percent size={15} className="2xl:size-[18px]" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-xl 2xl:text-2xl font-bold text-slate-800">₹{stats.commission.toLocaleString()}</span>
            <span className="text-[10px] 2xl:text-xs font-bold text-slate-500">
              {isMultiVendor ? "10% cut" : "100% payout"}
            </span>
          </div>
          <p className="text-[9px] 2xl:text-xs text-slate-400 mt-1">
            {isMultiVendor ? "Platform charges cut" : "Store profits after processing fees"}
          </p>
        </div>
      </div>

      {/* Grid: Actions & Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 2xl:gap-8">
        
        {/* Left Columns: Main action screens */}
        <div className="lg:col-span-2 space-y-6 2xl:space-y-8">
          
          {/* Section A: Vendor Requests (Multi) OR Direct Product Upload (Single) */}
          {isMultiVendor ? (
            <div className="bg-white border border-slate-200/60 rounded-md shadow-sm">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="text-xs 2xl:text-sm font-bold text-slate-800 uppercase tracking-wider">Vendor Onboarding Queue</h2>
                  <p className="text-slate-400 text-[10px] 2xl:text-xs mt-0.5">Verify tax details and bank routing before approval.</p>
                </div>
                <span className="text-[10px] 2xl:text-xs bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded">
                  {vendorsQueue.length} Pending
                </span>
              </div>

              {vendorsQueue.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {vendorsQueue.map((vendor) => (
                    <div key={vendor.id} className="p-5 2xl:p-6 flex items-center justify-between hover:bg-slate-50/50 transition">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-xs 2xl:text-sm text-slate-800">{vendor.storeName}</span>
                          <span className="text-[9px] 2xl:text-xs text-slate-400 bg-slate-100 px-1 py-0.5 rounded font-mono">
                            {vendor.taxId}
                          </span>
                        </div>
                        <p className="text-slate-400 text-[10px] 2xl:text-xs">
                          Applicant: {vendor.name} • <span className="underline">{vendor.email}</span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => openReviewDrawer(vendor)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-[10px] 2xl:text-xs font-bold shadow-sm transition cursor-pointer"
                        >
                          <Eye size={12} className="2xl:size-[14px]" />
                          Review & Verify
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center">
                  <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 mx-auto mb-2.5">
                    <CheckCircle size={18} />
                  </div>
                  <h3 className="text-xs font-bold text-slate-700">All caught up!</h3>
                  <p className="text-slate-400 text-[10px] mt-0.5">No pending vendor applications in the queue.</p>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white border border-slate-200/60 rounded-md shadow-sm p-6 space-y-4">
              <div>
                <h2 className="text-xs 2xl:text-sm font-bold text-slate-800 uppercase tracking-wider">Publish Product to Catalog</h2>
                <p className="text-slate-400 text-[10px] 2xl:text-xs mt-0.5">Add an item directly to your single-brand store inventory.</p>
              </div>

              <form className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Product Title</label>
                  <input
                    type="text"
                    placeholder="e.g. Vintage Leather Jacket"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Category</label>
                  <select className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition">
                    <option>Electronics</option>
                    <option>Apparel</option>
                    <option>Health & Beauty</option>
                    <option>Home & Living</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Price (INR)</label>
                  <input
                    type="number"
                    placeholder="₹ 999.00"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Stock Available</label>
                  <input
                    type="number"
                    placeholder="25"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                  />
                </div>

                <div className="sm:col-span-2 flex justify-end pt-1">
                  <button
                    type="button"
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] 2xl:text-xs font-bold shadow-sm transition cursor-pointer"
                  >
                    <Plus size={12} />
                    Publish Product
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Section B: Recent Transactions / Orders */}
          <div className="bg-white border border-slate-200/60 rounded-md shadow-sm">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-xs 2xl:text-sm font-bold text-slate-800 uppercase tracking-wider">Recent Transactions</h2>
                <p className="text-slate-400 text-[10px] 2xl:text-xs mt-0.5">Overview of customer orders processed on the platform.</p>
              </div>
              <button className="text-[10px] 2xl:text-xs text-indigo-600 font-bold flex items-center gap-0.5 hover:underline cursor-pointer">
                View All
                <ArrowUpRight size={12} />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-150">
                    <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider pl-6">Order ID</th>
                    <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Customer</th>
                    <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">
                      {isMultiVendor ? "Seller" : "Source"}
                    </th>
                    <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Amount</th>
                    <th className="p-4 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr className="hover:bg-slate-50/20 transition text-xs 2xl:text-sm">
                    <td className="p-4 font-semibold text-slate-800 pl-6">#TXN-9023</td>
                    <td className="p-4 text-slate-600">Nikhil Kumar</td>
                    <td className="p-4 text-slate-500">
                      {isMultiVendor ? "Aarav Electronics" : "Admin Store"}
                    </td>
                    <td className="p-4 font-semibold text-slate-800">₹4,599.00</td>
                    <td className="p-4">
                      <span className="bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded text-[9px] 2xl:text-xs">
                        SUCCESS
                      </span>
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/20 transition text-xs 2xl:text-sm">
                    <td className="p-4 font-semibold text-slate-800 pl-6">#TXN-9022</td>
                    <td className="p-4 text-slate-600">Amit Verma</td>
                    <td className="p-4 text-slate-500">
                      {isMultiVendor ? "StyleHub Boutique" : "Admin Store"}
                    </td>
                    <td className="p-4 font-semibold text-slate-800">₹1,299.00</td>
                    <td className="p-4">
                      <span className="bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded text-[9px] 2xl:text-xs">
                        SUCCESS
                      </span>
                    </td>
                  </tr>
                  <tr className="hover:bg-slate-50/20 transition text-xs 2xl:text-sm">
                    <td className="p-4 font-semibold text-slate-800 pl-6">#TXN-9021</td>
                    <td className="p-4 text-slate-600">Riya Sen</td>
                    <td className="p-4 text-slate-500">
                      {isMultiVendor ? "Himalayan Organic Tea" : "Admin Store"}
                    </td>
                    <td className="p-4 font-semibold text-slate-800">₹450.00</td>
                    <td className="p-4">
                      <span className="bg-amber-50 text-amber-700 font-bold px-2 py-0.5 rounded text-[9px] 2xl:text-xs">
                        PENDING
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Side: Quick Settings & Logs */}
        <div className="space-y-6 2xl:space-y-8">
          <div className="bg-white border border-slate-200/60 rounded-md shadow-sm p-6">
            <h3 className="text-xs 2xl:text-sm font-bold text-slate-800 uppercase tracking-wider mb-4">Quick Settings</h3>
            
            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Site Name</label>
                <input
                  type="text"
                  defaultValue="Aesthetic E-Shop"
                  className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Global Commission (%)</label>
                <input
                  type="number"
                  defaultValue="10"
                  disabled={!isMultiVendor}
                  className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition disabled:bg-slate-50 disabled:text-slate-400 disabled:border-slate-100 placeholder-slate-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Default Currency</label>
                <select className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition">
                  <option>INR (₹)</option>
                  <option>USD ($)</option>
                  <option>EUR (€)</option>
                </select>
              </div>

              <button
                type="button"
                className="w-full py-2.5 rounded bg-slate-800 hover:bg-slate-900 text-white text-xs 2xl:text-sm font-bold transition mt-2 cursor-pointer shadow-sm"
              >
                Save General Settings
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200/60 rounded-md shadow-sm p-6 space-y-4">
            <h3 className="text-xs 2xl:text-sm font-bold text-slate-800 uppercase tracking-wider">System Logs</h3>
            <div className="space-y-3">
              <div className="flex items-start gap-2 text-xs 2xl:text-sm">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-600 mt-1.5 flex-shrink-0" />
                <div>
                  <p className="text-slate-700 leading-tight">MySQL Database migrated successfully</p>
                  <span className="text-[9px] 2xl:text-[10px] text-slate-400 mt-0.5 block">Just now</span>
                </div>
              </div>
              <div className="flex items-start gap-2 text-xs 2xl:text-sm">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-600 mt-1.5 flex-shrink-0" />
                <div>
                  <p className="text-slate-700 leading-tight">Prisma client initialized</p>
                  <span className="text-[9px] 2xl:text-[10px] text-slate-400 mt-0.5 block">5 mins ago</span>
                </div>
              </div>
              <div className="flex items-start gap-2 text-xs 2xl:text-sm">
                <div className="w-1.5 h-1.5 rounded-full bg-indigo-600 mt-1.5 flex-shrink-0" />
                <div>
                  <p className="text-slate-700 leading-tight">Laragon server connection verified</p>
                  <span className="text-[9px] 2xl:text-[10px] text-slate-400 mt-0.5 block">12 mins ago</span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* =========================================================================
         VERIFICATION REVIEW MODAL DIALOG
         ========================================================================= */}
      {activeReviewVendor && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 shadow-xl rounded-md max-w-lg w-full p-6 space-y-6 animate-in zoom-in-95 duration-200">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Merchant Review Credentials</h3>
                <p className="text-[10px] text-slate-400 mt-0.5">Perform security checks on business documents.</p>
              </div>
              <button 
                onClick={closeReviewDrawer}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <XCircle size={18} />
              </button>
            </div>

            {/* Profile Summary */}
            <div className="grid grid-cols-2 gap-4 bg-slate-50/50 p-4 border border-slate-100 rounded-md text-xs">
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Store Name</span>
                <p className="font-semibold text-slate-800 flex items-center gap-1">
                  <Store size={13} className="text-slate-500" />
                  {activeReviewVendor.storeName}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Owner Name</span>
                <p className="font-semibold text-slate-800 flex items-center gap-1">
                  <User size={13} className="text-slate-500" />
                  {activeReviewVendor.name}
                </p>
              </div>
              <div className="col-span-2 space-y-1 border-t border-slate-100 pt-2.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Description</span>
                <p className="text-slate-500 text-[11px] leading-relaxed">
                  {activeReviewVendor.description || "No description provided."}
                </p>
              </div>
            </div>

            {/* Verifications Checks */}
            <div className="space-y-4">
              
              {/* Check 1: GSTIN Check */}
              <div className="border border-slate-100 rounded-md p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1 rounded bg-indigo-50 text-indigo-600">
                      <FileText size={14} />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-slate-800">GSTIN / TAX ID Verification</h4>
                      <p className="font-mono text-[10px] text-slate-500 mt-0.5">{activeReviewVendor.taxId}</p>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div>
                    {gstVerificationState === "idle" && (
                      <span className="text-[9px] bg-slate-100 text-slate-500 font-bold px-1.5 py-0.5 rounded uppercase">Unverified</span>
                    )}
                    {gstVerificationState === "loading" && (
                      <span className="text-[9px] text-indigo-600 font-bold flex items-center gap-1">
                        <Loader2 size={10} className="animate-spin" /> Verifying...
                      </span>
                    )}
                    {gstVerificationState === "verified" && (
                      <span className="text-[9px] bg-emerald-50 text-emerald-700 font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 uppercase">
                        <Check size={10} /> Active
                      </span>
                    )}
                    {gstVerificationState === "error" && (
                      <span className="text-[9px] bg-rose-50 text-rose-700 font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 uppercase">
                        <AlertCircle size={10} /> Invalid
                      </span>
                    )}
                  </div>
                </div>

                {/* API Action Result */}
                {gstVerificationState === "idle" && (
                  <button
                    onClick={handleVerifyGst}
                    className="w-full py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[10px] font-bold rounded border border-slate-200 transition cursor-pointer"
                  >
                    Run Govt. GSTIN database query lookup
                  </button>
                )}

                {gstVerificationState === "verified" && (
                  <div className="p-2.5 bg-emerald-50/40 border border-emerald-100/40 rounded text-[10px] text-emerald-800 leading-normal flex gap-1.5">
                    <CheckCircle size={13} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p><strong>Government Database Record Match:</strong></p>
                      <p>Registered Entity Name: <strong>{verifiedGstName}</strong></p>
                      <p>GSTIN Status: <strong>ACTIVE</strong></p>
                    </div>
                  </div>
                )}
              </div>

              {/* Check 2: Bank Account Drop */}
              <div className="border border-slate-100 rounded-md p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="p-1 rounded bg-indigo-50 text-indigo-600">
                      <CreditCard size={14} />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-slate-800">Penny-Drop Bank Verification</h4>
                      <p className="text-[10px] text-slate-400 mt-0.5">Account info: {activeReviewVendor.bankDetails || "N/A"}</p>
                    </div>
                  </div>

                  {/* Status Badge */}
                  <div>
                    {bankVerificationState === "idle" && (
                      <span className="text-[9px] bg-slate-100 text-slate-500 font-bold px-1.5 py-0.5 rounded uppercase">Unverified</span>
                    )}
                    {bankVerificationState === "loading" && (
                      <span className="text-[9px] text-indigo-600 font-bold flex items-center gap-1">
                        <Loader2 size={10} className="animate-spin" /> Transferring...
                      </span>
                    )}
                    {bankVerificationState === "verified" && (
                      <span className="text-[9px] bg-emerald-50 text-emerald-700 font-bold px-1.5 py-0.5 rounded flex items-center gap-0.5 uppercase">
                        <Check size={10} /> Verified
                      </span>
                    )}
                  </div>
                </div>

                {/* API Action Result */}
                {bankVerificationState === "idle" && (
                  <button
                    onClick={handleVerifyBank}
                    disabled={!activeReviewVendor.bankDetails}
                    className="w-full py-1.5 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 text-slate-700 text-[10px] font-bold rounded border border-slate-200 transition cursor-pointer"
                  >
                    Initiate ₹1.00 Penny-Drop verification API
                  </button>
                )}

                {bankVerificationState === "verified" && (
                  <div className="p-2.5 bg-emerald-50/40 border border-emerald-100/40 rounded text-[10px] text-emerald-800 leading-normal flex gap-1.5">
                    <CheckCircle size={13} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p><strong>Penny Drop Response Match:</strong></p>
                      <p>Bank Account Holder: <strong>{verifiedBankName}</strong></p>
                      <p>Transfer Code: <strong>SUCCESS (TXN-DROP-99)</strong></p>
                    </div>
                  </div>
                )}
              </div>

            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                onClick={() => handleRejectVendor(activeReviewVendor.id)}
                className="px-4 py-2 bg-rose-50 hover:bg-rose-100/80 text-rose-600 text-[10px] 2xl:text-xs font-bold rounded border border-rose-100/30 transition cursor-pointer"
              >
                Reject & Suspend
              </button>
              
              <button
                onClick={() => handleApproveVendor(activeReviewVendor.id)}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] 2xl:text-xs font-bold rounded shadow-sm transition cursor-pointer flex items-center gap-1"
                title="Approve Vendor Account"
              >
                <CheckCircle size={13} />
                Approve Store Account
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
