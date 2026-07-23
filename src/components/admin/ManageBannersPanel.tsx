"use client";

import React, { useState, useTransition, useRef } from "react";
import { 
  createBannerAction, 
  toggleBannerStatusAction, 
  deleteBannerAction 
} from "@/actions/banner";
import { 
  Plus, 
  Trash2, 
  CheckCircle, 
  AlertCircle, 
  Loader2, 
  Image as ImageIcon, 
  Link as LinkIcon,
  ToggleLeft,
  ToggleRight,
  Eye
} from "lucide-react";

interface BannerItem {
  id: number;
  title: string | null;
  subtitle: string | null;
  image: string;
  link: string | null;
  isActive: boolean;
  type: string;
  bgGradient: string;
  createdAt: Date;
}

interface ProductInfo {
  id: number;
  name: string;
  sku: string;
}

interface ManageBannersPanelProps {
  initialBanners: BannerItem[];
  products: ProductInfo[];
}

export default function ManageBannersPanel({ initialBanners, products }: ManageBannersPanelProps) {
  const [banners, setBanners] = useState<BannerItem[]>(initialBanners);
  const [isPending, startTransition] = useTransition();

  // Create Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [link, setLink] = useState("");
  const [linkType, setLinkType] = useState<"custom" | "product">("custom");
  const [selectedProductId, setSelectedProductId] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [bannerType, setBannerType] = useState("HERO");
  const [bgGradient, setBgGradient] = useState("from-indigo-900 to-indigo-700");

  // Success / Error alerts states
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle previewing selected image file
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const url = URL.createObjectURL(file);
      setImagePreview(url);
    }
  };

  // Submit banner handler
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg(null);
    setErrorMsg(null);

    if (!imageFile && bannerType === "HERO") {
      setErrorMsg("Please select a banner image file.");
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("subtitle", subtitle);
      formData.append("type", bannerType);
      formData.append("bgGradient", bgGradient);
      
      let targetLink = link;
      if (linkType === "product") {
        targetLink = `#product-${selectedProductId}`;
      }
      formData.append("link", targetLink || "#");
      if (imageFile) {
        formData.append("image", imageFile);
      } else {
        // Mock file for PROMO banners if they don't upload an image
        const blob = new Blob([""], { type: "image/png" });
        const mockFile = new File([blob], "mock.png", { type: "image/png" });
        formData.append("image", mockFile);
      }

      const result = await createBannerAction(null, formData);

      if (result.error) {
        setErrorMsg(result.error);
      } else if (result.success) {
        setSuccessMsg(result.message || "Banner uploaded successfully!");
        
        // Reset form
        setTitle("");
        setSubtitle("");
        setLink("");
        setSelectedProductId("");
        setLinkType("custom");
        setImageFile(null);
        setImagePreview(null);
        setShowAddForm(false);

        // Fetch fresh listings locally
        window.location.reload();
      }
    });
  };

  // Toggle banner status (Active <-> Inactive)
  const handleToggleStatus = (id: number, currentStatus: boolean) => {
    setSuccessMsg(null);
    setErrorMsg(null);

    startTransition(async () => {
      const result = await toggleBannerStatusAction(id, currentStatus);
      if (result.error) {
        setErrorMsg(result.error);
      } else if (result.success) {
        setSuccessMsg(result.message || "Status updated.");
        // Update local state list
        setBanners(banners.map(b => b.id === id ? { ...b, isActive: !currentStatus } : b));
      }
    });
  };

  // Delete banner permanently
  const handleDelete = (id: number) => {
    if (!confirm("Are you sure you want to permanently delete this promotional banner?")) return;
    setSuccessMsg(null);
    setErrorMsg(null);

    startTransition(async () => {
      const result = await deleteBannerAction(id);
      if (result.error) {
        setErrorMsg(result.error);
      } else if (result.success) {
        setSuccessMsg(result.message || "Banner deleted.");
        // Remove locally from state list
        setBanners(banners.filter(b => b.id !== id));
      }
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Alert Banners */}
      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 rounded-md text-xs font-semibold flex items-center gap-2">
          <AlertCircle size={15} className="flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-md text-xs font-semibold flex items-center gap-2">
          <CheckCircle size={15} className="flex-shrink-0 animate-bounce" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Header upper tools bar */}
      <div className="flex justify-between items-center bg-slate-50 border border-slate-200/60 p-4 rounded-md shadow-sm">
        <div className="text-xs text-slate-500 font-bold">
          Platform Banners listed: <span className="text-indigo-600 font-black">{banners.length}</span>
        </div>
        
        <button
          onClick={() => {
            setShowAddForm(!showAddForm);
            setSuccessMsg(null);
            setErrorMsg(null);
          }}
          className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded shadow-sm hover:shadow transition cursor-pointer"
        >
          {showAddForm ? "Cancel Form" : "Upload Banner"}
          {!showAddForm && <Plus size={14} />}
        </button>
      </div>

      {/* CREATE NEW BANNER FORM MODULE */}
      {showAddForm && (
        <div className="bg-white border border-indigo-100 rounded-md shadow p-6 animate-in slide-in-from-top-2 duration-200">
          <h2 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-4 flex items-center gap-1.5">
            <ImageIcon size={16} className="text-indigo-600 animate-pulse" />
            Upload New Home Promotional Banner
          </h2>

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded border border-slate-200/60 mb-2">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">Banner Display Position</label>
                <select
                  value={bannerType}
                  onChange={(e) => setBannerType(e.target.value)}
                  className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition cursor-pointer font-bold"
                >
                  <option value="HERO">Top Hero Slider Banner</option>
                  <option value="PROMO">Promo Category Grid Card (Below categories)</option>
                </select>
              </div>

              {bannerType === "PROMO" ? (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">Promo Card Gradient Style</label>
                  <select
                    value={bgGradient}
                    onChange={(e) => setBgGradient(e.target.value)}
                    className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition cursor-pointer font-bold"
                  >
                    <option value="from-indigo-900 to-indigo-700">Indigo Dark Gradient (Fashion theme)</option>
                    <option value="from-[#007e6f] to-[#005a4e]">Teal Green Gradient (Electronics/Tech theme)</option>
                    <option value="from-amber-800 to-amber-700">Amber Brown Gradient (Grocery theme)</option>
                    <option value="from-rose-900 to-rose-700">Rose Red Gradient (Discounts theme)</option>
                    <option value="from-slate-900 to-slate-800">Slate Metallic Gradient (Modern theme)</option>
                    <option value="from-purple-900 to-violet-750">Royal Purple Gradient (Premium theme)</option>
                  </select>
                </div>
              ) : (
                <div className="text-xs text-slate-500 font-medium self-center pt-4">
                  * Hero Slider banners span full-width and require high-resolution landscape images.
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Title */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Promo Title (Optional)</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Premium Electronics Sale Live now! (Optional)"
                  className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                />
              </div>

              {/* Subtitle */}
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Sub-Promo / Caption (Optional)</label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="e.g. Free delivery on orders above ₹499 (Optional)"
                  className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Redirect Link configuration */}
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider block">Redirect Link Target</label>
                
                <div className="flex items-center gap-4 py-1">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 cursor-pointer">
                    <input 
                      type="radio" 
                      name="linkType" 
                      checked={linkType === "custom"} 
                      onChange={() => setLinkType("custom")} 
                    />
                    Custom URL
                  </label>
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 cursor-pointer">
                    <input 
                      type="radio" 
                      name="linkType" 
                      checked={linkType === "product"} 
                      onChange={() => setLinkType("product")} 
                    />
                    Open Product Popup
                  </label>
                </div>

                {linkType === "custom" ? (
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                      <LinkIcon size={12} />
                    </span>
                    <input
                      type="text"
                      value={link}
                      onChange={(e) => setLink(e.target.value)}
                      placeholder="e.g. #products-catalog or /shop"
                      className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-8.5 pr-3 py-2.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                    />
                  </div>
                ) : (
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition cursor-pointer"
                  >
                    <option value="">-- Select Product to link --</option>
                    {products.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.name} (SKU: {p.sku})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Banner Image selector */}
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Banner Image file</label>
                  <span className="text-[9px] text-indigo-600 font-bold">Size: 1600x500px (16:5 ratio)</span>
                </div>
                <div className="flex gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={handleImageFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 border-2 border-dashed border-slate-200 rounded-md p-2.5 text-center text-xs text-slate-500 hover:bg-slate-50 hover:border-indigo-300 transition cursor-pointer"
                  >
                    {imageFile ? imageFile.name : "Select image file..."}
                  </button>
                </div>
              </div>
            </div>

            {/* Selected Image Preview */}
            {imagePreview && (
              <div className="aspect-[4/1] w-full rounded border overflow-hidden relative shadow bg-slate-50 max-h-48">
                <img src={imagePreview} alt="Selected Banner preview" className="w-full h-full object-cover" />
                <span className="absolute top-2.5 left-2.5 bg-indigo-600 text-white font-bold text-[8px] px-2 py-0.5 rounded shadow">
                  RATIO PREVIEW
                </span>
              </div>
            )}

            {/* Submit button */}
            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="submit"
                disabled={isPending}
                className="flex items-center gap-1.5 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-xs font-bold rounded shadow-sm hover:shadow transition cursor-pointer"
              >
                {isPending ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    Uploading...
                  </>
                ) : (
                  "Create & Publish Banner"
                )}
              </button>
            </div>

          </form>
        </div>
      )}

      {/* BANNERS LISTING DISPLAY */}
      {banners.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {banners.map((b) => (
            <div 
              key={b.id} 
              className={`bg-white border rounded-md shadow-sm overflow-hidden flex flex-col justify-between transition hover:shadow-md ${
                !b.isActive ? "opacity-75 border-slate-200 bg-slate-50" : "border-slate-200/70"
              }`}
            >
              {/* Banner visual frame */}
              <div className="aspect-[5/2] w-full bg-slate-100 relative overflow-hidden">
                <img src={b.image} alt={b.title || "Banner"} className="w-full h-full object-cover" />
                
                {/* Active Tag overlay */}
                <span className={`absolute top-2.5 left-2.5 font-bold text-[9px] uppercase px-2.5 py-0.5 rounded shadow-sm ${
                  b.isActive 
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-100" 
                    : "bg-slate-100 text-slate-500 border border-slate-200"
                }`}>
                  {b.isActive ? "ACTIVE LIVE" : "INACTIVE DRAFT"}
                </span>

                {/* Banner type overlay */}
                <span className={`absolute top-2.5 right-2.5 font-black text-[9px] uppercase px-2 py-0.5 rounded shadow-sm ${
                  b.type === "PROMO" 
                    ? "bg-indigo-600 text-white" 
                    : "bg-slate-900 text-white"
                }`}>
                  {b.type === "PROMO" ? "PROMO GRID" : "HERO"}
                </span>

                <span className="absolute bottom-2.5 left-2.5 bg-slate-900/65 backdrop-blur-sm text-white font-bold text-[8px] px-2 py-0.5 rounded shadow">
                  ID: #{b.id}
                </span>
              </div>

              {/* Text & Control details */}
              <div className="p-4 space-y-3.5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="font-extrabold text-sm text-slate-800 line-clamp-1">{b.title || "Image-Only Banner"}</h3>
                  <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{b.subtitle || "No caption subtitle set."}</p>
                  
                  {/* Target redirect link */}
                  <span className="text-[10px] text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded font-bold inline-block mt-2">
                    Link: {b.link}
                  </span>
                </div>

                {/* Actions toggles row */}
                <div className="flex items-center justify-between pt-3.5 border-t border-slate-100 mt-1 select-none">
                  {/* Status Toggle Switch */}
                  <button
                    onClick={() => handleToggleStatus(b.id, b.isActive)}
                    disabled={isPending}
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-550 hover:text-indigo-600 transition disabled:opacity-50 cursor-pointer"
                  >
                    {b.isActive ? (
                      <>
                        <ToggleRight size={18} className="text-indigo-600" />
                        <span>Deactivate Banner</span>
                      </>
                    ) : (
                      <>
                        <ToggleLeft size={18} className="text-slate-400" />
                        <span>Activate Banner</span>
                      </>
                    )}
                  </button>

                  {/* Delete trigger */}
                  <button
                    onClick={() => handleDelete(b.id)}
                    disabled={isPending}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition disabled:opacity-50 cursor-pointer"
                    title="Delete Banner permanently"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-16 text-center select-none bg-white rounded-md border border-slate-200/50 max-w-md mx-auto">
          <div className="w-12 h-12 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 mx-auto mb-3 shadow-sm">
            <ImageIcon size={20} />
          </div>
          <h3 className="text-xs font-bold text-slate-700">No Promos Listed</h3>
          <p className="text-slate-400 text-[10px] mt-0.5">Click the "Upload Banner" button to create your first homepage promotional slider.</p>
        </div>
      )}

    </div>
  );
}
