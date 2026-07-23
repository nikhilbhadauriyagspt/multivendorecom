"use client";

import React, { useState, useTransition } from "react";
import { updateSystemSettingsAction } from "@/actions/vendor";
import { createCouponAction, deleteCouponAction } from "@/actions/coupon";
import { 
  Settings, 
  Store, 
  Building, 
  Save, 
  Loader2, 
  AlertCircle, 
  Check, 
  HelpCircle,
  ShieldAlert,
  Trash2,
  Plus,
  Percent,
  CreditCard,
  Key,
  DollarSign
} from "lucide-react";

interface SystemSettings {
  id: number;
  isMultiVendor: boolean;
  siteName: string;
  isCodActive: boolean;
  isRazorpayActive: boolean;
  razorpayKeyId: string | null;
  razorpayKeySecret: string | null;
  welcomeSlidesJson: string | null;
  logoUrl: string | null;
  minOrderValue: number;
  minFreeDeliveryValue: number;
  deliveryCharge: number;
  platformFee: number;
  nightCharge: number;
  multiStoreDeliveryCharge: number;
}

interface Coupon {
  id: number;
  code: string;
  discountPct: number;
  discountType: string;
  discountValue: number;
  minCartValue: number;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
}

interface SettingsDashboardProps {
  initialSettings: SystemSettings;
  initialCoupons: Coupon[];
}

export default function SettingsDashboard({ initialSettings, initialCoupons }: SettingsDashboardProps) {
  // Global settings state
  const [siteName, setSiteName] = useState(initialSettings.siteName);
  const [isMultiVendor, setIsMultiVendor] = useState(initialSettings.isMultiVendor);
  const [isCodActive, setIsCodActive] = useState(initialSettings.isCodActive);
  const [isRazorpayActive, setIsRazorpayActive] = useState(initialSettings.isRazorpayActive);
  const [razorpayKeyId, setRazorpayKeyId] = useState(initialSettings.razorpayKeyId || "");
  const [razorpayKeySecret, setRazorpayKeySecret] = useState(initialSettings.razorpayKeySecret || "");
  const [logoUrl, setLogoUrl] = useState(initialSettings.logoUrl || "");
  const [minOrderValue, setMinOrderValue] = useState(initialSettings.minOrderValue ?? 150);
  const [minFreeDeliveryValue, setMinFreeDeliveryValue] = useState(initialSettings.minFreeDeliveryValue ?? 500);
  const [deliveryCharge, setDeliveryCharge] = useState(initialSettings.deliveryCharge ?? 40);
  const [platformFee, setPlatformFee] = useState(initialSettings.platformFee ?? 2);
  const [nightCharge, setNightCharge] = useState(initialSettings.nightCharge ?? 15);
  const [multiStoreDeliveryCharge, setMultiStoreDeliveryCharge] = useState(initialSettings.multiStoreDeliveryCharge ?? 30);
  const [slides, setSlides] = useState<any[]>(() => {
    try {
      return JSON.parse(initialSettings.welcomeSlidesJson || "[]");
    } catch (e) {
      return [];
    }
  });

  // Coupon state
  const [coupons, setCoupons] = useState<Coupon[]>(initialCoupons);
  const [newCode, setNewCode] = useState("");
  const [discountType, setDiscountType] = useState("PERCENT"); // "PERCENT" | "FLAT" | "DELIVERY"
  const [discountValue, setDiscountValue] = useState<number>(10);
  const [minCartValue, setMinCartValue] = useState<number>(0);
  const [description, setDescription] = useState("");

  const [isPending, startTransition] = useTransition();
  const [isCouponPending, startCouponTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!siteName.trim()) {
      setErrorMsg("Site Name cannot be empty.");
      return;
    }

    if (isRazorpayActive && (!razorpayKeyId.trim() || !razorpayKeySecret.trim())) {
      setErrorMsg("Please fill in Razorpay credentials if online payment gateway is enabled.");
      return;
    }

    startTransition(async () => {
      const res = await updateSystemSettingsAction(
        siteName.trim(), 
        isMultiVendor,
        isCodActive,
        isRazorpayActive,
        razorpayKeyId.trim() || null,
        razorpayKeySecret.trim() || null,
        JSON.stringify(slides),
        logoUrl.trim() || null,
        minOrderValue,
        minFreeDeliveryValue,
        deliveryCharge,
        platformFee,
        nightCharge,
        multiStoreDeliveryCharge
      );
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setSuccessMsg(res.message || "System settings updated successfully!");
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    });
  };

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const codeStr = newCode.trim().toUpperCase();
    if (!codeStr) {
      setErrorMsg("Coupon code cannot be empty.");
      return;
    }
    if (discountType !== "DELIVERY" && discountValue <= 0) {
      setErrorMsg("Discount value must be greater than 0.");
      return;
    }

    startCouponTransition(async () => {
      const res = await createCouponAction({
        code: codeStr,
        discountType,
        discountValue: discountType === "DELIVERY" ? 0 : discountValue,
        minCartValue,
        description: description.trim()
      });
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.coupon) {
        setCoupons([res.coupon as any, ...coupons]);
        setNewCode("");
        setDiscountType("PERCENT");
        setDiscountValue(10);
        setMinCartValue(0);
        setDescription("");
        setSuccessMsg(`Coupon code ${codeStr} created successfully!`);
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    });
  };

  const handleDeleteCoupon = (id: number, code: string) => {
    if (!confirm(`Are you sure you want to delete coupon ${code}?`)) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    startCouponTransition(async () => {
      const res = await deleteCouponAction(id);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setCoupons(coupons.filter(c => c.id !== id));
        setSuccessMsg(`Coupon code ${code} deleted successfully.`);
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    });
  };

  const [activeTab, setActiveTab] = useState<"branding" | "pricing" | "slides" | "payments" | "coupons">("branding");

  return (
    <div className="space-y-6">
      
      {/* Tab Selector Bar */}
      <div className="flex border-b border-slate-200/60 pb-3 overflow-x-auto whitespace-nowrap gap-2 no-scrollbar select-none">
        {[
          { id: "branding", label: "Branding & Mode", icon: Store },
          { id: "pricing", label: "Pricing & Fees", icon: DollarSign },
          { id: "slides", label: "Mobile App Slides", icon: Settings },
          { id: "payments", label: "Payment Gateways", icon: CreditCard },
          { id: "coupons", label: "Coupons & Offers", icon: Percent }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setSuccessMsg(null);
                setActiveTab(tab.id as any);
              }}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                isActive 
                  ? "bg-[#007e6f] text-white shadow-xs" 
                  : "bg-slate-50 border border-slate-200/60 text-slate-500 hover:text-slate-800"
              }`}
            >
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Global Alerts */}
      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-150 text-rose-700 rounded-md text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-200">
          <AlertCircle size={15} />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-150 text-emerald-700 rounded-md text-xs font-semibold flex items-center gap-2 animate-in fade-in duration-200">
          <Check size={15} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Render Active Tab Content */}
      {activeTab !== "coupons" ? (
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200/60 shadow-xs rounded-xl p-6 md:p-8 space-y-6">
          
          {/* TAB 1: Platform Branding */}
          {activeTab === "branding" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2 flex items-center gap-1.5">
                  <Store size={14} className="text-[#007e6f]" />
                  Branding Details
                </h3>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Site Name / Platform Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. GourmetHub Marketplace"
                    value={siteName}
                    onChange={(e) => setSiteName(e.target.value)}
                    className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none"
                  />
                  <span className="text-[9px] text-slate-400 block leading-tight">This name will be displayed in browser tab titles, layouts and invoice headings.</span>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Logo Image URL</label>
                  <input
                    type="text"
                    placeholder="e.g. https://example.com/logo.png"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none"
                  />
                  <span className="text-[9px] text-slate-400 block leading-tight">URL for the mobile app & web brand logo.</span>
                </div>
              </div>

              {/* Operational Business Mode */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2 flex items-center gap-1.5">
                  <Building size={14} className="text-[#007e6f]" />
                  Operational Business Mode
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Multi-Vendor Mode */}
                  <div 
                    onClick={() => setIsMultiVendor(true)}
                    className={`p-4 border rounded-md cursor-pointer transition select-none flex flex-col justify-between h-32 ${
                      isMultiVendor 
                        ? "border-[#007e6f] bg-[#007e6f]/5" 
                        : "border-slate-200 hover:bg-slate-55"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className={`p-1.5 rounded ${isMultiVendor ? "bg-[#007e6f]/10 text-[#007e6f]" : "bg-slate-100 text-slate-505"}`}>
                        <Store size={16} />
                      </div>
                      {isMultiVendor && (
                        <span className="bg-[#007e6f] text-white font-extrabold text-[8px] px-1.5 py-0.5 rounded tracking-wide uppercase">ACTIVE</span>
                      )}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">Multi-Vendor Mode</h4>
                      <p className="text-[9px] text-slate-400 mt-1 leading-relaxed">
                        Allow independent store merchants to register, list items, and settle balance request payouts.
                      </p>
                    </div>
                  </div>

                  {/* Single-Vendor Mode */}
                  <div 
                    onClick={() => setIsMultiVendor(false)}
                    className={`p-4 border rounded-md cursor-pointer transition select-none flex flex-col justify-between h-32 ${
                      !isMultiVendor 
                        ? "border-[#007e6f] bg-[#007e6f]/5" 
                        : "border-slate-200 hover:bg-slate-55"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className={`p-1.5 rounded ${!isMultiVendor ? "bg-[#007e6f]/10 text-[#007e6f]" : "bg-slate-100 text-slate-505"}`}>
                        <Building size={16} />
                      </div>
                      {!isMultiVendor && (
                        <span className="bg-[#007e6f] text-white font-extrabold text-[8px] px-1.5 py-0.5 rounded tracking-wide uppercase">ACTIVE</span>
                      )}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">Single-Vendor Mode</h4>
                      <p className="text-[9px] text-slate-400 mt-1 leading-relaxed">
                        Disable merchant registrations. All products in the marketplace catalog process as platform assets.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Pricing & Surcharges */}
          {activeTab === "pricing" && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2 flex items-center gap-1.5">
                <DollarSign size={14} className="text-[#007e6f]" />
                Order Pricing & Surcharges
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Minimum Order Value (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="150"
                    value={minOrderValue}
                    onChange={(e) => setMinOrderValue(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none"
                  />
                  <span className="text-[9px] text-slate-400 block leading-tight">Orders below this amount cannot checkout on mobile/web.</span>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Free Delivery Limit (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="500"
                    value={minFreeDeliveryValue}
                    onChange={(e) => setMinFreeDeliveryValue(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none"
                  />
                  <span className="text-[9px] text-slate-400 block leading-tight">Delivery charge is free for order values above this amount.</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Delivery Charge (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="40"
                    value={deliveryCharge}
                    onChange={(e) => setDeliveryCharge(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Platform Fee (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="2"
                    value={platformFee}
                    onChange={(e) => setPlatformFee(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Night Delivery Charge (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="15"
                    value={nightCharge}
                    onChange={(e) => setNightCharge(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Multi-Store Surcharge (₹ per extra outlet)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="30"
                    value={multiStoreDeliveryCharge}
                    onChange={(e) => setMultiStoreDeliveryCharge(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none"
                  />
                  <span className="text-[9px] text-slate-400 block leading-tight">
                    Additional fee charged for each extra vendor store in the cart.
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Welcome Onboarding Slides */}
          {activeTab === "slides" && (
            <div className="space-y-4 animate-in fade-in duration-200">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2 flex items-center gap-1.5">
                <Settings size={14} className="text-[#007e6f]" />
                Mobile App Welcome Slides
              </h3>
              <p className="text-[10px] text-slate-400 leading-normal">
                Manage the onboarding welcome slides displayed to users upon launching the mobile app.
              </p>

              <div className="space-y-4">
                {slides.map((slide, index) => (
                  <div key={slide.id || index} className="border border-slate-200 rounded-xl p-4 bg-slate-50/50 space-y-4 relative">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-extrabold text-[#007e6f] uppercase bg-[#007e6f]/10 px-2.5 py-1 rounded-full">
                        Slide #{index + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSlides(slides.filter((_, i) => i !== index));
                        }}
                        className="text-rose-600 hover:text-rose-800 transition text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 size={12} />
                        Remove
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold uppercase text-slate-400">Subtitle / Tagline</label>
                        <input
                          type="text"
                          value={slide.subtitle}
                          placeholder="e.g. FRESH & ORGANIC"
                          onChange={(e) => {
                            const newSlides = [...slides];
                            newSlides[index].subtitle = e.target.value;
                            setSlides(newSlides);
                          }}
                          className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2 bg-white focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold uppercase text-slate-400">Slide Title</label>
                        <input
                          type="text"
                          value={slide.title}
                          placeholder="e.g. Gourmet Selection"
                          onChange={(e) => {
                            const newSlides = [...slides];
                            newSlides[index].title = e.target.value;
                            setSlides(newSlides);
                          }}
                          className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2 bg-white focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold uppercase text-slate-400">Highlighted Keyword</label>
                        <input
                          type="text"
                          value={slide.highlight}
                          placeholder="e.g. Gourmet"
                          onChange={(e) => {
                            const newSlides = [...slides];
                            newSlides[index].highlight = e.target.value;
                            setSlides(newSlides);
                          }}
                          className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2 bg-white focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold uppercase text-slate-400">Accent Dot Color (Hex)</label>
                        <input
                          type="text"
                          value={slide.color}
                          placeholder="e.g. #007e6f"
                          onChange={(e) => {
                            const newSlides = [...slides];
                            newSlides[index].color = e.target.value;
                            setSlides(newSlides);
                          }}
                          className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2 bg-white focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1 md:col-span-2">
                        <label className="text-[9px] font-bold uppercase text-slate-400">Background Image URL</label>
                        <input
                          type="text"
                          value={slide.image}
                          placeholder="https://images.unsplash.com/..."
                          onChange={(e) => {
                            const newSlides = [...slides];
                            newSlides[index].image = e.target.value;
                            setSlides(newSlides);
                          }}
                          className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2 bg-white focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1 md:col-span-2">
                        <label className="text-[9px] font-bold uppercase text-slate-400">Slide Description</label>
                        <textarea
                          value={slide.description}
                          placeholder="Detailed description..."
                          rows={2}
                          onChange={(e) => {
                            const newSlides = [...slides];
                            newSlides[index].description = e.target.value;
                            setSlides(newSlides);
                          }}
                          className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2 bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    setSlides([
                      ...slides,
                      {
                        id: Date.now().toString(),
                        title: "New Onboarding Feature",
                        subtitle: "NEW TAGLINE",
                        description: "Enter a descriptive text to capture the mobile app onboarding feature.",
                        image: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=800",
                        color: "#007e6f",
                        highlight: "Feature"
                      }
                    ]);
                  }}
                  className="w-full border border-dashed border-[#007e6f] hover:bg-[#007e6f]/5 text-[#007e6f] text-xs font-bold py-2.5 rounded-lg flex items-center justify-center gap-1.5 transition cursor-pointer"
                >
                  <Plus size={14} />
                  Add Onboarding Slide
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: Payment Gateways */}
          {activeTab === "payments" && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2 flex items-center gap-1.5">
                  <CreditCard size={14} className="text-[#007e6f]" />
                  Payment Gateways & Options
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Cash On Delivery */}
                  <div 
                    onClick={() => setIsCodActive(!isCodActive)}
                    className={`p-4 border rounded-xl cursor-pointer transition select-none flex flex-col justify-between h-28 ${
                      isCodActive 
                        ? "border-[#007e6f] bg-[#007e6f]/5" 
                        : "border-slate-200 opacity-60 hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className={`p-1.5 rounded ${isCodActive ? "bg-[#007e6f]/10 text-[#007e6f]" : "bg-slate-100 text-slate-505"}`}>
                        <DollarSign size={16} />
                      </div>
                      <span className={`text-[8px] font-black px-1.5 py-0.5 rounded tracking-wider uppercase ${isCodActive ? "bg-emerald-600 text-white" : "bg-slate-250 text-slate-600"}`}>
                        {isCodActive ? "ENABLED" : "DISABLED"}
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">Cash On Delivery (COD)</h4>
                      <p className="text-[9px] text-slate-400 mt-0.5 leading-normal">
                        Customers pay cash upon product physical delivery receipt.
                      </p>
                    </div>
                  </div>

                  {/* Online Payment (Razorpay) */}
                  <div 
                    onClick={() => setIsRazorpayActive(!isRazorpayActive)}
                    className={`p-4 border rounded-xl cursor-pointer transition select-none flex flex-col justify-between h-28 ${
                      isRazorpayActive 
                        ? "border-[#007e6f] bg-[#007e6f]/5" 
                        : "border-slate-200 opacity-60 hover:opacity-100"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className={`p-1.5 rounded ${isRazorpayActive ? "bg-[#007e6f]/10 text-[#007e6f]" : "bg-slate-100 text-slate-505"}`}>
                        <CreditCard size={16} />
                      </div>
                      <span className={`text-[8px] font-black px-1.5 py-0.5 rounded tracking-wider uppercase ${isRazorpayActive ? "bg-[#007e6f] text-white" : "bg-slate-250 text-slate-600"}`}>
                        {isRazorpayActive ? "ENABLED" : "DISABLED"}
                      </span>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">Online Payments (Razorpay)</h4>
                      <p className="text-[9px] text-slate-400 mt-0.5 leading-normal">
                        Accept Indian Debit/Credit Cards, Netbanking, and UPI QR scans.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Razorpay Key Settings */}
                {isRazorpayActive && (
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3.5 transition-all animate-in fade-in duration-200">
                    <div className="flex items-center gap-1 text-[10px] font-black text-[#007e6f] uppercase tracking-wider">
                      <Key size={12} />
                      <span>Razorpay API Credentials</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Key ID</label>
                        <input
                          type="text"
                          placeholder="rzp_test_..."
                          value={razorpayKeyId}
                          onChange={(e) => setRazorpayKeyId(e.target.value)}
                          className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2.5 bg-white focus:border-[#007e6f] focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">Key Secret</label>
                        <input
                          type="password"
                          placeholder="••••••••••••••••"
                          value={razorpayKeySecret}
                          onChange={(e) => setRazorpayKeySecret(e.target.value)}
                          className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2.5 bg-white focus:border-[#007e6f] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Warning Indicator */}
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg flex items-start gap-2.5 text-slate-600 text-xs leading-relaxed">
                <ShieldAlert size={16} className="text-slate-400 mt-0.5 flex-shrink-0" />
                <div className="space-y-1">
                  <p className="font-bold text-slate-700">Settings Safety Guideline</p>
                  <p className="text-[10px] text-slate-400 font-medium">
                    Changing gateway modes impacts checkout workflows immediately. Ensure at least one payment gateway remains enabled to allow checkout validation.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Master Form Actions button */}
          <button
            type="submit"
            disabled={isPending}
            className="px-5 py-2.5 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-350 text-white text-xs font-bold rounded-md shadow-xs transition flex items-center gap-1.5 cursor-pointer mt-4"
          >
            {isPending ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Save size={14} />
            )}
            Save Configuration
          </button>

        </form>
      ) : (
        /* TAB 5: Coupons & Offers Management */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start animate-in fade-in duration-200">
          
          {/* Create Coupon Card */}
          <form onSubmit={handleCreateCoupon} className="lg:col-span-1 bg-white border border-slate-200/60 shadow-xs rounded-xl p-6 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2 flex items-center gap-1.5">
              <Percent size={14} className="text-[#007e6f]" />
              Create Promo Coupon
            </h3>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Coupon Code</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. DIWALI20"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Discount Type</label>
                  <select
                    value={discountType}
                    onChange={(e) => setDiscountType(e.target.value)}
                    className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2.5 bg-white focus:border-[#007e6f] focus:outline-none"
                  >
                    <option value="PERCENT">Percentage (%)</option>
                    <option value="FLAT">Flat Amount (₹)</option>
                    <option value="DELIVERY">Free Shipping</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">
                    Discount Value {discountType === "PERCENT" ? "(%)" : discountType === "FLAT" ? "(₹)" : ""}
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    disabled={discountType === "DELIVERY"}
                    value={discountType === "DELIVERY" ? 0 : discountValue}
                    onChange={(e) => setDiscountValue(parseFloat(e.target.value) || 0)}
                    className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Minimum Cart Value (₹)</label>
                <input
                  type="number"
                  required
                  min={0}
                  value={minCartValue}
                  onChange={(e) => setMinCartValue(parseFloat(e.target.value) || 0)}
                  className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Offer Description</label>
                <input
                  type="text"
                  placeholder="e.g. Flat ₹50 OFF on orders above ₹400"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full text-xs text-slate-900 border border-slate-200 rounded-md px-3.5 py-2.5 focus:border-[#007e6f] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isCouponPending}
                className="w-full py-2.5 bg-[#007e6f] hover:bg-[#006357] disabled:bg-slate-350 text-white text-xs font-bold rounded-md shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer mt-1"
              >
                {isCouponPending ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Plus size={13} />
                )}
                Create Offer / Coupon
              </button>
            </div>
          </form>

          {/* Coupons List Card */}
          <div className="lg:col-span-2 bg-white border border-slate-200/60 shadow-xs rounded-xl p-6 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100 pb-2">
              Active Coupon Codes ({coupons.length})
            </h3>

            {coupons.length > 0 ? (
              <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto pr-1">
                {coupons.map((coupon) => (
                  <div key={coupon.id} className="py-3 flex flex-col justify-center gap-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="font-extrabold text-slate-800 bg-slate-100 px-2 py-0.5 rounded uppercase tracking-wider border border-slate-200">
                          {coupon.code}
                        </span>
                        <span className="text-[10px] font-bold text-[#007e6f] ml-2">
                          {coupon.discountType === "PERCENT"
                            ? `${coupon.discountValue}% OFF`
                            : coupon.discountType === "FLAT"
                            ? `₹${coupon.discountValue} OFF`
                            : "Free Delivery"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteCoupon(coupon.id, coupon.code)}
                        className="p-1.5 text-slate-400 hover:text-rose-650 rounded hover:bg-rose-50 transition cursor-pointer"
                        title="Delete Coupon"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    {(coupon.description || coupon.minCartValue > 0) && (
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {coupon.description && <span>{coupon.description} • </span>}
                        <span>Min Order: ₹{coupon.minCartValue}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-8 text-center text-slate-400 text-xs select-none">
                No active coupon codes created yet.
              </div>
            )}
          </div>

        </div>
      )}

    </div>
  );
}
