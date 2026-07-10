import React from "react";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/actions/auth";
import { getSystemNotifications } from "@/actions/vendor";
import Sidebar from "@/components/admin/Sidebar";
import Header from "@/components/admin/Header";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminSession();

  // If not logged in, redirect to login page
  if (!session) {
    redirect("/admin/login");
  }

  // Fetch live notifications from the MySQL database via Server Actions
  const notifications = await getSystemNotifications();

  return (
    <div className="min-h-screen bg-slate-50 flex overflow-hidden">
      {/* Dynamic Collapsible Sidebar */}
      <Sidebar session={session} />

      {/* Main Panel Area */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Panel Header with dynamic live notifications */}
        <Header session={session} initialNotifications={notifications} />

        {/* Scrollable Dashboard Page Content */}
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
}
