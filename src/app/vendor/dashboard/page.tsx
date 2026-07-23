import React from "react";
import { getUserSession } from "@/actions/auth";
import { db } from "@/lib/db";
import { getVendorProductReviews } from "@/actions/review";
import { getVendorDashboardStatsAction } from "@/actions/order";
import { TrendingUp, Package, ShoppingCart, IndianRupee, ArrowUpRight, Star } from "lucide-react";

export const metadata = {
  title: "Seller Dashboard - Home",
  description: "View store sales performance and inventory overview.",
};

export default async function VendorDashboardPage() {
  const session = await getUserSession();
  
  // Fetch vendor info
  const vendor = await db.vendor.findUnique({
    where: { userId: session!.id },
  });

  if (!vendor) {
    return (
      <div className="p-8 text-center text-red-500 font-bold font-sans">
        Vendor profile not found. Please contact support.
      </div>
    );
  }

  const reviews = await getVendorProductReviews();

  const avgStoreRating = reviews.length > 0
    ? (reviews.reduce((acc: number, r: any) => acc + r.rating, 0) / reviews.length).toFixed(1)
    : "N/A";

  const statsRes = await getVendorDashboardStatsAction(session!.id);
  const stats = "success" in statsRes && statsRes.success && statsRes.stats ? statsRes.stats : {
    netEarnings: "0.00",
    totalOrders: 0,
    processingOrders: 0,
    productsCount: 0,
    inactiveProductsCount: 0,
    commissionRate: 10.0
  };
  const recentOrders = "success" in statsRes && statsRes.success && statsRes.recentOrders ? statsRes.recentOrders : [];

  return (
    <div className="p-8 max-w-[1500px] w-full mx-auto space-y-6 font-sans">
      {/* Title */}
      <div>
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">Dashboard Overview</h1>
        <p className="text-slate-400 text-xs mt-0.5">Welcome back, manage your store sales and stock details.</p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Earnings Card */}
        <div className="bg-white border border-slate-200/60 rounded-md p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Net Earnings</span>
            <div className="w-7 h-7 rounded bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <IndianRupee size={14} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-slate-800">₹{parseFloat(stats.netEarnings).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            <span className="text-[10px] font-bold text-slate-400">After {stats.commissionRate}% commission</span>
          </div>
          <p className="text-[9px] text-slate-400 mt-1">Pending bank settlement</p>
        </div>

        {/* Orders Card */}
        <div className="bg-white border border-slate-200/60 rounded-md p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Orders</span>
            <div className="w-7 h-7 rounded bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ShoppingCart size={14} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-slate-800">{stats.totalOrders}</span>
            <span className="text-[10px] text-slate-400 font-medium">orders received</span>
          </div>
          <p className="text-[9px] text-slate-400 mt-1">{stats.processingOrders} active processing orders</p>
        </div>

        {/* Products Card */}
        <div className="bg-white border border-slate-200/60 rounded-md p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Listed Products</span>
            <div className="w-7 h-7 rounded bg-sky-50 text-sky-600 flex items-center justify-center">
              <Package size={14} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-slate-800">{stats.productsCount}</span>
            <span className="text-[10px] text-slate-400">items</span>
          </div>
          <p className="text-[9px] text-slate-400 mt-1">{stats.inactiveProductsCount} inactive items</p>
        </div>

        {/* Conversion Rate Card */}
        <div className="bg-white border border-slate-200/60 rounded-md p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Store Rating</span>
            <div className="w-7 h-7 rounded bg-amber-50 text-amber-600 flex items-center justify-center">
              <TrendingUp size={14} />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-1.5">
            <span className="text-xl font-bold text-slate-800">{avgStoreRating}</span>
            <span className="text-[10px] text-slate-400 font-medium">Out of 5★</span>
          </div>
          <p className="text-[9px] text-slate-400 mt-1">
            {reviews.length > 0 ? `Based on ${reviews.length} customer ratings` : "Awaiting first customer review"}
          </p>
        </div>

      </div>

      {/* Grid details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left column: Orders list */}
        <div className="lg:col-span-2 bg-white border border-slate-200/60 rounded-md shadow-sm">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Recent Orders</h2>
              <p className="text-slate-400 text-[10px] mt-0.5">Orders placed for your store products.</p>
            </div>
          </div>
          
          {recentOrders.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/50 border-b border-slate-150 text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">
                    <th className="p-4 pl-6">Order ID</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Subtotal</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                  {recentOrders.map((order: any) => (
                    <tr key={order.id} className="hover:bg-slate-50/20 transition">
                      <td className="p-4 pl-6 font-extrabold text-slate-800">
                        #ORD-{10000 + order.id}
                      </td>
                      <td className="p-4">
                        <div className="leading-tight">
                          <p className="font-bold text-slate-800">{order.customerName}</p>
                          <span className="text-[10px] text-slate-400 font-medium">{order.customerEmail}</span>
                        </div>
                      </td>
                      <td className="p-4 font-bold text-slate-800">
                        ₹{parseFloat(order.totalAmount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="p-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-extrabold border ${
                          order.status === 'DELIVERED' 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                            : order.status === 'CANCELLED'
                            ? 'bg-rose-50 text-rose-700 border-rose-100'
                            : 'bg-amber-50 text-amber-700 border-amber-100'
                        }`}>
                          {order.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-8 text-center text-slate-400 text-xs">
              No orders received yet. Start listing products to get orders!
            </div>
          )}
        </div>

        {/* Right column: Action list */}
        <div className="bg-white border border-slate-200/60 rounded-md shadow-sm p-6 space-y-4">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Quick Actions</h3>
          <div className="space-y-2">
            <button className="w-full flex items-center justify-between p-3 border border-slate-100 hover:bg-slate-50 rounded-md transition text-left cursor-pointer group">
              <span className="text-xs text-slate-700 font-semibold group-hover:text-indigo-600 transition">Add first product</span>
              <ArrowUpRight size={14} className="text-slate-400 group-hover:text-indigo-600 transition" />
            </button>
            <button className="w-full flex items-center justify-between p-3 border border-slate-100 hover:bg-slate-50 rounded-md transition text-left cursor-pointer group">
              <span className="text-xs text-slate-700 font-semibold group-hover:text-indigo-600 transition">Edit Store profile</span>
              <ArrowUpRight size={14} className="text-slate-400 group-hover:text-indigo-600 transition" />
            </button>
          </div>
        </div>

      </div>

      {/* Customer Reviews Feed */}
      <div className="bg-white border border-slate-200/60 rounded-md shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Customer Ratings & Reviews Received</h2>
          <p className="text-slate-400 text-[10px] mt-0.5">Track what buyers are saying about your listed products.</p>
        </div>

        <div className="p-6">
          {reviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviews.map((r: any) => (
                <div key={r.id} className="p-4 border border-slate-100 hover:border-slate-200 rounded-lg space-y-2 transition bg-slate-50/20">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 truncate">{r.customerName}</span>
                    <span className="text-[9px] text-slate-400 font-bold">{new Date(r.createdAt).toLocaleDateString("en-US")}</span>
                  </div>
                  <div className="flex text-amber-500 gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        size={11}
                        fill={i < r.rating ? "currentColor" : "none"}
                        className={i < r.rating ? "text-amber-500 fill-amber-500" : "text-slate-200"}
                      />
                    ))}
                  </div>
                  <div>
                    <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Product: </span>
                    <a 
                      href={`/products/${r.productId}`}
                      target="_blank" 
                      className="text-[10px] font-extrabold text-[#007e6f] hover:underline"
                    >
                      {r.productName}
                    </a>
                  </div>
                  {r.comment ? (
                    <p className="text-xs text-slate-600 italic bg-white p-2.5 rounded border border-slate-100 mt-1 leading-relaxed">
                      "{r.comment}"
                    </p>
                  ) : (
                    <span className="text-[10px] text-slate-400 italic block mt-1">No written comment left by buyer</span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 text-slate-400 text-xs select-none border border-dashed border-slate-200/50 rounded-lg">
              No product reviews received yet.
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
