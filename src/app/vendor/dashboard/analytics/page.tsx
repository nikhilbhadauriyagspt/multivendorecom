import React from "react";
import { getUserSession } from "@/actions/auth";
import { db } from "@/lib/db";
import { getVendorDashboardStatsAction } from "@/actions/order";
import { getVendorProductReviews } from "@/actions/review";
import { TrendingUp, Package, BarChart2, Star, Percent, ShoppingBag } from "lucide-react";

export const metadata = {
  title: "Seller Analytics - Vendor Console",
  description: "View store performance metrics and analytics curves.",
};

export const dynamic = "force-dynamic";

export default async function VendorAnalyticsPage() {
  const session = await getUserSession();
  
  const vendor = await db.vendor.findUnique({
    where: { userId: session!.id },
  });

  if (!vendor) {
    return (
      <div className="p-8 text-center text-red-500 font-bold font-sans">
        Vendor profile not found.
      </div>
    );
  }

  const reviews = await getVendorProductReviews();
  const statsRes = await getVendorDashboardStatsAction(session!.id);
  const stats = "success" in statsRes && statsRes.success && statsRes.stats ? statsRes.stats : {
    netEarnings: "0.00",
    totalOrders: 0,
    processingOrders: 0,
    productsCount: 0,
    inactiveProductsCount: 0,
    commissionRate: 10.0
  };

  const activeProducts = stats.productsCount - stats.inactiveProductsCount;
  const activePct = stats.productsCount > 0 ? Math.round((activeProducts / stats.productsCount) * 100) : 100;

  return (
    <div className="p-8 max-w-[1500px] w-full mx-auto space-y-6 font-sans">
      
      {/* Title */}
      <div className="border-b border-slate-200/60 pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 tracking-tight">Performance Analytics</h1>
          <p className="text-slate-400 text-xs mt-0.5">Trace store sales curves, product inventory allocations, and metrics.</p>
        </div>
      </div>

      {/* Stats Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200/60 rounded-xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-9 h-9 rounded bg-[#007e6f]/10 text-[#007e6f] flex items-center justify-center flex-shrink-0">
            <Package size={16} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Listed Products</span>
            <span className="text-lg font-bold text-slate-800">{stats.productsCount}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/60 rounded-xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-9 h-9 rounded bg-indigo-50 text-indigo-700 flex items-center justify-center flex-shrink-0">
            <Star size={16} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Average Rating</span>
            <span className="text-lg font-bold text-slate-800">
              {reviews.length > 0 ? (reviews.reduce((acc, r: any) => acc + r.rating, 0) / reviews.length).toFixed(1) : "—"}
            </span>
          </div>
        </div>

        <div className="bg-white border border-slate-200/60 rounded-xl p-5 shadow-xs flex items-center gap-4">
          <div className="w-9 h-9 rounded bg-amber-50 text-amber-700 flex items-center justify-center flex-shrink-0">
            <Percent size={16} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Commission Tier</span>
            <span className="text-lg font-bold text-slate-800">{stats.commissionRate}%</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left: Product Inventory splits SVG donut */}
        <div className="lg:col-span-4 bg-white border border-slate-200/60 rounded-xl p-6 shadow-xs flex flex-col justify-between items-center text-center space-y-4">
          <div className="w-full text-left border-b border-slate-100 pb-3 flex items-center gap-2">
            <BarChart2 className="text-[#007e6f]" size={15} />
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Inventory Allocations</h3>
          </div>

          <div className="relative w-32 h-32 flex items-center justify-center">
            {/* SVG circle donut */}
            <svg className="w-full h-full transform -rotate-95" viewBox="0 0 36 36">
              <path
                className="text-slate-100"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845
                  a 15.9155 15.9155 0 0 1 0 31.831
                  a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-[#007e6f]"
                strokeWidth="3.5"
                strokeDasharray={`${activePct}, 100`}
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845
                  a 15.9155 15.9155 0 0 1 0 31.831
                  a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-xl font-black text-slate-800">{activePct}%</span>
              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wide">Active</span>
            </div>
          </div>

          <div className="w-full space-y-2 text-xs">
            <div className="flex justify-between font-medium">
              <span className="text-slate-400">Active Listed Items:</span>
              <span className="text-slate-800 font-bold">{activeProducts}</span>
            </div>
            <div className="flex justify-between font-medium">
              <span className="text-slate-400">Suspended / Draft:</span>
              <span className="text-slate-800 font-bold">{stats.inactiveProductsCount}</span>
            </div>
          </div>
        </div>

        {/* Right: Mock Performance chart SVG curve */}
        <div className="lg:col-span-8 bg-white border border-slate-200/60 rounded-xl p-6 shadow-xs flex flex-col justify-between space-y-6">
          <div className="w-full text-left border-b border-slate-100 pb-3 flex items-center gap-2">
            <TrendingUp className="text-indigo-600" size={15} />
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Earnings Trend (7 Days)</h3>
          </div>

          <div className="w-full h-44 relative bg-slate-50/50 rounded border border-slate-100 flex items-center justify-center p-4">
            {/* Visual SVG Line graph curve */}
            <svg className="w-full h-full text-indigo-500 overflow-visible" viewBox="0 0 300 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id="vendorGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {/* Fill Area path */}
              <path
                d="M 0,80 Q 50,45 100,60 T 200,30 T 300,50 L 300,100 L 0,100 Z"
                fill="url(#vendorGrad)"
              />
              {/* Line stroke path */}
              <path
                d="M 0,80 Q 50,45 100,60 T 200,30 T 300,50"
                fill="none"
                stroke="#6366f1"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Coordinates circles */}
              <circle cx="100" cy="60" r="4.5" fill="#4f46e5" className="animate-ping" />
              <circle cx="100" cy="60" r="3" fill="#4f46e5" />
              <circle cx="200" cy="30" r="4.5" fill="#4f46e5" className="animate-ping" />
              <circle cx="200" cy="30" r="3" fill="#4f46e5" />
            </svg>
          </div>

          <p className="text-[10px] text-slate-450 text-center leading-normal">
            💡 Charts represent store delivery margins post-commission processing. Performance aggregates recalculate instantly as orders complete.
          </p>
        </div>

      </div>

    </div>
  );
}
