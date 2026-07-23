"use client";

import React, { useState } from "react";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  Users, 
  ShoppingBag, 
  CreditCard, 
  Settings, 
  LogOut, 
  ChevronLeft, 
  ChevronRight,
  Folder,
  ChevronDown,
  Star,
  ShoppingCart,
  Truck,
  ShieldAlert
} from "lucide-react";
import { adminLogout } from "@/actions/auth";

interface SidebarProps {
  session: {
    name: string;
    email: string;
    adminRole?: string | null;
  };
}

export default function Sidebar({ session }: SidebarProps) {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  
  // Products submenu toggle state
  const [isProductsOpen, setIsProductsOpen] = useState(true);

  const role = session.adminRole || "SUPER_ADMIN";

  const allNavItems = [
    { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
    { 
      name: "Products", 
      icon: ShoppingBag,
      isDropdown: true,
      isOpen: isProductsOpen,
      setOpen: () => setIsProductsOpen(!isProductsOpen),
      submenu: [
        { name: "Manage Products", href: "/admin/products" },
        { name: "Add Product", href: "/admin/products/add" },
        { name: "Categories", href: "/admin/categories" },
        { name: "Manage Banners", href: "/admin/banners" }
      ]
    },
    { name: "Orders", href: "/admin/orders", icon: ShoppingCart },
    { name: "Vendors", href: "/admin/vendors", icon: Users },
    { name: "Delivery Boys", href: "/admin/delivery", icon: Truck },
    { name: "Reviews", href: "/admin/reviews", icon: Star },
    { name: "Disputes", href: "/admin/disputes", icon: ShieldAlert },
    { name: "Payouts", href: "/admin/payouts", icon: CreditCard },
    { name: "Settings", href: "/admin/settings", icon: Settings },
  ];

  // Filter based on adminRole RBAC rule
  const navItems = allNavItems.filter((item) => {
    if (role === "SUPER_ADMIN") return true;
    
    if (role === "CATALOG_MANAGER") {
      return ["Dashboard", "Products", "Settings"].includes(item.name);
    }
    if (role === "SUPPORT_AGENT") {
      return ["Dashboard", "Orders", "Reviews", "Disputes", "Settings"].includes(item.name);
    }
    if (role === "LOGISTICS_MANAGER") {
      return ["Dashboard", "Orders", "Delivery Boys", "Settings"].includes(item.name);
    }
    
    return true;
  });

  return (
    <aside 
      className={`bg-white border-r border-slate-200/60 flex flex-col justify-between p-4 relative transition-all duration-300 ease-in-out select-none ${
        isCollapsed ? "w-20" : "w-64 2xl:w-72"
      }`}
    >
      {/* Collapse Toggle Button */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute top-6 -right-3 w-5 h-5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-indigo-600 flex items-center justify-center shadow-sm cursor-pointer z-10 transition"
        title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
      >
        {isCollapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>

      <div>
        {/* Logo / Header Section */}
        <div className={`flex items-center gap-2.5 mb-8 px-2 ${isCollapsed ? "justify-center" : ""}`}>
          <div className="w-8 h-8 2xl:w-9 2xl:h-9 rounded bg-indigo-600 flex items-center justify-center text-white font-bold text-base 2xl:text-lg shadow-sm flex-shrink-0">
            A
          </div>
          {!isCollapsed && (
            <div className="overflow-hidden transition-opacity duration-300">
              <h1 className="font-semibold text-slate-800 text-xs 2xl:text-sm tracking-tight leading-tight">Admin Console</h1>
              <span className="text-[10px] 2xl:text-xs text-slate-400 font-medium capitalize">
                {role.replace("_", " ").toLowerCase()} Portal
              </span>
            </div>
          )}
        </div>

        {/* Navigation Section */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;

            // Handle items with Dropdown Submenus
            if (item.isDropdown) {
              const isSubActive = item.submenu?.some(sub => pathname === sub.href);
              return (
                <div key={item.name} className="space-y-1">
                  <button
                    onClick={() => {
                      if (isCollapsed) {
                        setIsCollapsed(false); // Auto expand if collapsed and clicked
                      }
                      item.setOpen();
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-xs 2xl:text-sm font-semibold transition-all cursor-pointer ${
                      isSubActive 
                        ? "bg-slate-50 text-indigo-600" 
                        : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                    } ${isCollapsed ? "justify-center" : ""}`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon size={16} className={`flex-shrink-0 2xl:size-[18px] ${isSubActive ? "text-indigo-600" : ""}`} />
                      {!isCollapsed && <span>{item.name}</span>}
                    </div>
                    {!isCollapsed && (
                      <ChevronDown 
                        size={12} 
                        className={`transition-transform duration-250 ease-in-out text-slate-400 ${
                          item.isOpen ? "transform rotate-180 text-indigo-600" : ""
                        }`}
                      />
                    )}
                  </button>

                  {/* Submenu List - Styled for Premium Smoothness */}
                  {!isCollapsed && item.submenu && (
                    <div 
                      className={`pl-5 space-y-1 border-l border-slate-100/80 ml-5 transition-all duration-300 ease-in-out overflow-hidden ${
                        item.isOpen 
                          ? "max-h-40 opacity-100 py-1" 
                          : "max-h-0 opacity-0 pointer-events-none"
                      }`}
                    >
                      {item.submenu.map((sub) => {
                        const isLinkActive = pathname === sub.href;
                        return (
                          <a
                            key={sub.name}
                            href={sub.href}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded text-[11px] 2xl:text-xs font-semibold transition-all duration-200 transform hover:translate-x-0.5 ${
                              isLinkActive
                                ? "bg-indigo-50 text-indigo-600 font-bold"
                                : "text-slate-400 hover:text-slate-700 hover:bg-slate-50/50"
                            }`}
                          >
                            <span className={`w-1 h-1 rounded-full ${isLinkActive ? "bg-indigo-600" : "bg-transparent"}`} />
                            {sub.name}
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            // Standard Navigation link
            const isActive = pathname === item.href;
            return (
              <a
                key={item.name}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-md text-xs 2xl:text-sm font-semibold transition-all ${
                  isActive
                    ? "bg-indigo-50 text-indigo-600"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                } ${isCollapsed ? "justify-center" : ""}`}
                title={isCollapsed ? item.name : undefined}
              >
                <Icon size={16} className="flex-shrink-0 2xl:size-[18px]" />
                {!isCollapsed && <span className="truncate">{item.name}</span>}
              </a>
            );
          })}
        </nav>
      </div>

      {/* User Profile & Logout */}
      <div className="space-y-3">
        {/* Profile Card */}
        <div className={`flex items-center gap-2.5 p-2 rounded-md border border-slate-100 bg-slate-50/50 ${isCollapsed ? "justify-center" : ""}`}>
          <div className="w-7 h-7 2xl:w-8 2xl:h-8 rounded bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs 2xl:text-sm flex-shrink-0">
            {session.name.substring(0, 2).toUpperCase()}
          </div>
          {!isCollapsed && (
            <div className="min-w-0 overflow-hidden">
              <h2 className="text-[10px] 2xl:text-xs font-bold text-slate-800 truncate leading-none">{session.name}</h2>
              <span className="text-[9px] 2xl:text-[10px] text-slate-400 truncate mt-1 block leading-none">{session.email}</span>
            </div>
          )}
        </div>

        {/* Logout Form Button */}
        <form action={adminLogout}>
          <button
            type="submit"
            className={`w-full flex items-center gap-2 px-3 py-2 2xl:py-2.5 rounded-md text-xs 2xl:text-sm font-semibold text-rose-600 bg-rose-50/50 hover:bg-rose-100/70 border border-rose-100/20 transition cursor-pointer ${
              isCollapsed ? "justify-center" : ""
            }`}
            title={isCollapsed ? "Logout Account" : undefined}
          >
            <LogOut size={14} className="flex-shrink-0 2xl:size-[16px]" />
            {!isCollapsed && <span>Logout Account</span>}
          </button>
        </form>
      </div>
    </aside>
  );
}
