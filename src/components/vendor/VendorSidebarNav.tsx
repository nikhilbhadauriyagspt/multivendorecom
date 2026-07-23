"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  ShoppingBag, 
  ListOrdered, 
  CreditCard,
  TrendingUp,
  Star,
  Settings
} from "lucide-react";

export default function VendorSidebarNav() {
  const pathname = usePathname();

  const isDashboardActive = pathname === "/vendor/dashboard";
  const isProductsActive = pathname.startsWith("/vendor/dashboard/products");
  const isOrdersActive = pathname.startsWith("/vendor/dashboard/orders");
  const isWalletActive = pathname.startsWith("/vendor/dashboard/wallet");
  const isAnalyticsActive = pathname.startsWith("/vendor/dashboard/analytics");
  const isReviewsActive = pathname.startsWith("/vendor/dashboard/reviews");
  const isSettingsActive = pathname.startsWith("/vendor/dashboard/settings");

  return (
    <nav className="space-y-1">
      {/* Dashboard Link */}
      <a
        href="/vendor/dashboard"
        className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold transition-all duration-200 ${
          isDashboardActive
            ? "bg-indigo-50 text-indigo-600 font-bold"
            : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
        }`}
      >
        <LayoutDashboard size={16} className={isDashboardActive ? "text-indigo-600" : "text-slate-400"} />
        Dashboard
      </a>

      {/* My Products Link */}
      <a
        href="/vendor/dashboard/products"
        className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold transition-all duration-200 ${
          isProductsActive
            ? "bg-indigo-50 text-indigo-600 font-bold"
            : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
        }`}
      >
        <ShoppingBag size={16} className={isProductsActive ? "text-indigo-600" : "text-slate-400"} />
        My Products
      </a>

      {/* Orders Link */}
      <a
        href="/vendor/dashboard/orders"
        className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold transition-all duration-200 ${
          isOrdersActive
            ? "bg-indigo-50 text-indigo-600 font-bold"
            : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
        }`}
      >
        <ListOrdered size={16} className={isOrdersActive ? "text-indigo-600" : "text-slate-400"} />
        Orders
      </a>

      {/* Wallet & Payouts Link */}
      <a
        href="/vendor/dashboard/wallet"
        className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold transition-all duration-200 ${
          isWalletActive
            ? "bg-indigo-50 text-indigo-600 font-bold"
            : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
        }`}
      >
        <CreditCard size={16} className={isWalletActive ? "text-indigo-600" : "text-slate-400"} />
        Wallet & Payouts
      </a>

      {/* Analytics & Performance */}
      <a
        href="/vendor/dashboard/analytics"
        className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold transition-all duration-200 ${
          isAnalyticsActive
            ? "bg-indigo-50 text-indigo-600 font-bold"
            : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
        }`}
      >
        <TrendingUp size={16} className={isAnalyticsActive ? "text-indigo-600" : "text-slate-400"} />
        Analytics
      </a>

      {/* Reviews & Ratings */}
      <a
        href="/vendor/dashboard/reviews"
        className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold transition-all duration-200 ${
          isReviewsActive
            ? "bg-indigo-50 text-indigo-600 font-bold"
            : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
        }`}
      >
        <Star size={16} className={isReviewsActive ? "text-indigo-600" : "text-slate-400"} />
        Customer Reviews
      </a>

      {/* Store Profile & Settings */}
      <a
        href="/vendor/dashboard/settings"
        className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-semibold transition-all duration-200 ${
          isSettingsActive
            ? "bg-indigo-50 text-indigo-600 font-bold"
            : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
        }`}
      >
        <Settings size={16} className={isSettingsActive ? "text-indigo-600" : "text-slate-400"} />
        Store Settings
      </a>
    </nav>
  );
}
