import React from "react";
import { getPendingVendors, getPlatformStats, getSystemSettings } from "@/actions/vendor";
import AdminDashboardView from "@/components/admin/AdminDashboardView";

export const metadata = {
  title: "Admin Dashboard - Control Room",
  description: "Manage system modes, seller approvals, and global parameters.",
};

// Force dynamic rendering to always fetch fresh database records
export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const vendors = await getPendingVendors();
  const stats = await getPlatformStats();
  const settings = await getSystemSettings();

  return (
    <AdminDashboardView
      initialVendors={vendors}
      initialStats={stats}
      initialSettings={settings}
    />
  );
}
