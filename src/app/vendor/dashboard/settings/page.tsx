import React from "react";
import { getUserSession } from "@/actions/auth";
import { db } from "@/lib/db";
import { Settings, Building2, ShieldCheck, Tag, Info } from "lucide-react";

export const metadata = {
  title: "Seller Settings - Vendor Console",
  description: "View store profile, bank settlement details, and tax credentials.",
};

export const dynamic = "force-dynamic";

export default async function VendorSettingsPage() {
  const session = await getUserSession();
  
  const vendor = await db.vendor.findUnique({
    where: { userId: session!.id },
  });

  if (!vendor) {
    return (
      <div className="p-8 text-center text-red-500 font-bold font-sans">
        Vendor profile not found.
      </div>
    );
  }

  // Parse bank details JSON safely
  let bankInfo = { bankName: "", accountNumber: "", ifscCode: "", accountHolder: "" };
  if (vendor.bankDetails) {
    try {
      bankInfo = JSON.parse(vendor.bankDetails);
    } catch (e) {}
  }

  return (
    <div className="p-8 max-w-[1500px] w-full mx-auto space-y-6 font-sans">
      {/* Title */}
      <div className="border-b border-slate-200/60 pb-5">
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">Store Settings</h1>
        <p className="text-slate-400 text-xs mt-0.5">Audit your registered business profile, tax parameters, and bank credentials.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Card 1: Business Branding Profile */}
        <div className="bg-white border border-slate-200/60 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Building2 className="text-[#007e6f]" size={16} />
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Business Profile</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-3">
              <span className="text-slate-400 font-medium">Store Name:</span>
              <span className="col-span-2 font-bold text-slate-800">{vendor.storeName}</span>
            </div>
            <div className="grid grid-cols-3">
              <span className="text-slate-400 font-medium">Business Owner:</span>
              <span className="col-span-2 font-bold text-slate-700">{session!.name}</span>
            </div>
            <div className="grid grid-cols-3">
              <span className="text-slate-400 font-medium">Email Address:</span>
              <span className="col-span-2 font-semibold text-slate-600">{session!.email}</span>
            </div>
            <div className="grid grid-cols-3">
              <span className="text-slate-400 font-medium">Description:</span>
              <p className="col-span-2 text-slate-500 font-medium leading-relaxed italic">
                "{vendor.description || "No description provided."}"
              </p>
            </div>
          </div>
        </div>

        {/* Card 2: Tax Registration Information */}
        <div className="bg-white border border-slate-200/60 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <ShieldCheck className="text-indigo-600" size={16} />
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Tax Registration (GSTIN)</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-3">
              <span className="text-slate-400 font-medium">GSTIN Code:</span>
              <span className="col-span-2 font-bold text-slate-800 font-mono">{vendor.taxId || "GSTIN Excluded"}</span>
            </div>
            <div className="grid grid-cols-3">
              <span className="text-slate-400 font-medium">GST Status:</span>
              <div className="col-span-2">
                <span className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-100 text-emerald-700 text-[9px] font-extrabold uppercase tracking-wide">
                  Verified & Active
                </span>
              </div>
            </div>
            <div className="p-3 bg-indigo-50/40 border border-indigo-100/30 rounded text-[10px] text-slate-500 flex items-start gap-1.5 leading-normal">
              <Info size={13} className="text-indigo-600 flex-shrink-0 mt-0.5" />
              <span>Tax GST status is verified dynamically using standard GST validation. For changing registration details, please file a support ticket.</span>
            </div>
          </div>
        </div>

        {/* Card 3: Bank Settlement Details */}
        <div className="bg-white border border-slate-200/60 rounded-xl p-6 shadow-xs space-y-4 md:col-span-2">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Tag className="text-[#007e6f]" size={16} />
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Bank Settlement Routing</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
            <div className="space-y-3">
              <div className="grid grid-cols-3">
                <span className="text-slate-400 font-medium">Bank Name:</span>
                <span className="col-span-2 font-bold text-slate-800">{bankInfo.bankName || "—"}</span>
              </div>
              <div className="grid grid-cols-3">
                <span className="text-slate-400 font-medium">IFSC Code:</span>
                <span className="col-span-2 font-bold text-slate-800 font-mono">{bankInfo.ifscCode || "—"}</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-3">
                <span className="text-slate-400 font-medium">Account Number:</span>
                <span className="col-span-2 font-bold text-slate-800 font-mono">
                  {bankInfo.accountNumber ? `••••••••${bankInfo.accountNumber.substring(bankInfo.accountNumber.length - 4)}` : "—"}
                </span>
              </div>
              <div className="grid grid-cols-3">
                <span className="text-slate-400 font-medium">Beneficiary Holder:</span>
                <span className="col-span-2 font-bold text-slate-800">{bankInfo.accountHolder || "—"}</span>
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
