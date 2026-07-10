import React from "react";
import { getAllVendors } from "@/actions/vendor";
import VendorsDashboard from "@/components/admin/VendorsDashboard";

export const metadata = {
  title: "Vendors Management - Admin Console",
  description: "Review merchant applications, perform security audits, and manage commission rates.",
};

// Force dynamic fetches for fresh DB records
export const dynamic = "force-dynamic";

export default async function AdminVendorsPage() {
  const vendors = await getAllVendors();

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 2xl:space-y-8 font-sans">
      <VendorsDashboard initialVendors={vendors} />
    </div>
  );
}
