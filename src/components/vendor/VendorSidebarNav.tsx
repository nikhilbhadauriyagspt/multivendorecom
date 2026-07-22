"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ShoppingBag, ListOrdered } from "lucide-react";

export default function VendorSidebarNav() {
  const pathname = usePathname();

  const isDashboardActive = pathname === "/vendor/dashboard";
  // Matches /vendor/dashboard/products, add, edit etc.
  const isProductsActive = pathname.startsWith("/vendor/dashboard/products");
  const isOrdersActive = pathname.startsWith("/vendor/dashboard/orders");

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
        <LayoutDashboard size={16} className={isDashboardActive ? "text-indigo-600" : "text-slate-450"} />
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
        <ShoppingBag size={16} className={isProductsActive ? "text-indigo-600" : "text-slate-450"} />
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
        <ListOrdered size={16} className={isOrdersActive ? "text-indigo-600" : "text-slate-450"} />
        Orders
      </a>
    </nav>
  );
}
