import React from "react";
import { redirect } from "next/navigation";
import { getUserSession, userLogout } from "@/actions/auth";
import { db } from "@/lib/db";
import { Clock, ShieldAlert, LogOut } from "lucide-react";
import VendorSidebarNav from "@/components/vendor/VendorSidebarNav";

export default async function VendorDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getUserSession();

  // 1. If not logged in, redirect to login page
  if (!session) {
    redirect("/vendor/login");
  }

  // 2. Fetch Vendor Profile from DB
  const vendor = await db.vendor.findUnique({
    where: { userId: session.id },
  });

  // 3. If no vendor profile exists, redirect to onboarding registration
  if (!vendor) {
    redirect("/vendor/register");
  }

  // Logout action for status pages
  const handleLogout = async () => {
    "use server";
    await userLogout();
    redirect("/vendor/login");
  };

  /* =========================================================================
     STATUS VIEW: PENDING APPROVAL
     ========================================================================= */
  if (vendor.status === "PENDING") {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
        <div className="w-full max-w-[420px] bg-white border border-slate-200/60 shadow-sm rounded-md p-8 text-center space-y-6">
          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-500 border border-amber-100 flex items-center justify-center mx-auto shadow-sm animate-pulse">
            <Clock size={22} />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-base font-bold text-slate-800 tracking-tight">Pending Admin Approval</h1>
            <p className="text-slate-400 text-xs leading-relaxed">
              Hi <strong className="text-slate-700">{session.name}</strong>, your business registration for <strong className="text-slate-700">{vendor.storeName}</strong> is currently under review by our moderation team.
            </p>
            <div className="p-3 bg-amber-50/40 border border-amber-100/50 rounded-md text-[11px] text-amber-800 leading-normal">
              📧 We will send an email alert to <strong>{session.email}</strong> once your tax credentials and bank details are approved.
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[10px] text-slate-400 font-medium">Status: Verification Queue</span>
            <form action={handleLogout}>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-xs font-bold transition cursor-pointer"
              >
                <LogOut size={13} />
                Logout
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================================
     STATUS VIEW: SUSPENDED ACCOUNT
     ========================================================================= */
  if (vendor.status === "SUSPENDED") {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans">
        <div className="w-full max-w-[420px] bg-white border border-slate-200/60 shadow-sm rounded-md p-8 text-center space-y-6">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-500 border border-rose-100 flex items-center justify-center mx-auto shadow-sm">
            <ShieldAlert size={22} />
          </div>
          
          <div className="space-y-2">
            <h1 className="text-base font-bold text-slate-800 tracking-tight">Seller Account Suspended</h1>
            <p className="text-slate-400 text-xs leading-relaxed">
              Your store (<strong className="text-slate-700">{vendor.storeName}</strong>) has been suspended due to verification compliance issues or dispute violations.
            </p>
            <div className="p-3 bg-rose-50/40 border border-rose-100/50 rounded-md text-[11px] text-rose-800 leading-normal">
              Please contact the platform administrator at <strong>support@shop.com</strong> to appeal this suspension.
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[10px] text-rose-500 font-bold">Status: Suspended</span>
            <form action={handleLogout}>
              <button
                type="submit"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 text-xs font-bold transition cursor-pointer"
              >
                <LogOut size={13} />
                Logout
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================================
     DASHBOARD VIEW: APPROVED VENDOR (FULL DASHBOARD LAYOUT)
     ========================================================================= */
  return (
    <div className="min-h-screen bg-slate-50 flex overflow-hidden font-sans">
      {/* Vendor Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200/60 flex flex-col justify-between p-4 select-none">
        <div>
          {/* Logo / Header */}
          <div className="flex items-center gap-2 mb-8 px-2">
            <div className="w-8 h-8 rounded bg-indigo-600 flex items-center justify-center text-white font-bold text-base shadow-sm flex-shrink-0">
              V
            </div>
            <div>
              <h1 className="font-semibold text-slate-800 text-xs tracking-tight leading-tight">Seller Panel</h1>
              <span className="text-[9px] text-slate-400 font-medium truncate max-w-[140px] block">{vendor.storeName}</span>
            </div>
          </div>

          {/* Navigation Links */}
          <VendorSidebarNav />
        </div>

        {/* Profile Card & Logout */}
        <div className="space-y-3">
          <div className="flex items-center gap-2.5 p-2 rounded-md border border-slate-100 bg-slate-50/50">
            <div className="w-7 h-7 rounded bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">
              {session.name.substring(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h2 className="text-[10px] font-bold text-slate-800 truncate leading-none">{session.name}</h2>
              <span className="text-[9px] text-slate-400 truncate mt-1 block leading-none">{session.email}</span>
            </div>
          </div>
          <form action={handleLogout}>
            <button
              type="submit"
              className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-xs font-semibold text-rose-600 bg-rose-50/50 hover:bg-rose-100/70 border border-rose-100/20 transition cursor-pointer"
            >
              <LogOut size={14} />
              Logout Account
            </button>
          </form>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Header */}
        <header className="h-14 bg-white border-b border-slate-200/60 flex items-center justify-between px-8">
          <div>
            <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Merchant Panel</h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-700">Hi, {session.name.split(" ")[0]}</span>
            <div className="h-6 w-px bg-slate-100" />
            <span className="bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded text-[10px] uppercase">
              Active Store
            </span>
          </div>
        </header>

        {/* Scrollable page content */}
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
