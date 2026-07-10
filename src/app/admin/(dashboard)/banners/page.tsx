import React from "react";
import { getBanners } from "@/actions/banner";
import { getProductsList } from "@/actions/product";
import ManageBannersPanel from "@/components/admin/ManageBannersPanel";

export const metadata = {
  title: "Manage Marketplace Banners - Admin Console",
  description: "Create, toggle, and manage active promotional slider banners on the customer homepage.",
};

// Force dynamic fetch to load fresh list
export const dynamic = "force-dynamic";

export default async function ManageBannersPage() {
  const [banners, products] = await Promise.all([
    getBanners(),
    getProductsList()
  ]);

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 2xl:space-y-8 font-sans">
      <div>
        <h1 className="text-xl 2xl:text-2xl font-bold text-slate-800 tracking-tight">Marketplace Banners</h1>
        <p className="text-slate-400 text-xs 2xl:text-sm mt-0.5">Configure promotional sliders, discount announcements, and redirect links on the customer homepage.</p>
      </div>

      <ManageBannersPanel initialBanners={banners} products={products || []} />
    </div>
  );
}
