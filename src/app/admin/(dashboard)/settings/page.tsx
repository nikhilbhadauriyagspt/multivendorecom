import React from "react";
import { getSystemSettings } from "@/actions/vendor";
import { getAllCoupons } from "@/actions/coupon";
import SettingsDashboard from "@/components/admin/SettingsDashboard";

export const metadata = {
  title: "Settings Configuration - Admin Console",
  description: "Configure site name, marketplace business mode, payment gateways, and promo codes.",
};

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const [settings, coupons] = await Promise.all([
    getSystemSettings(),
    getAllCoupons()
  ]);

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 2xl:space-y-8 font-sans">
      <div>
        <h1 className="text-xl 2xl:text-2xl font-bold text-slate-800 tracking-tight">Console Settings</h1>
        <p className="text-slate-400 text-xs 2xl:text-sm mt-0.5">Manage global variables, brand site name, payment gateways, mobile app onboarding welcome slides, and promo coupon codes.</p>
      </div>

      <SettingsDashboard initialSettings={settings} initialCoupons={coupons} />
    </div>
  );
}
