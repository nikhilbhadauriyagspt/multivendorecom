"use client";

import React, { useState, useTransition, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { updateProduct } from "@/actions/product";
import { createBrandAction } from "@/actions/brand";
import {
  Sparkles,
  Info,
  Layers,
  Image as ImageIcon,
  DollarSign,
  Package,
  Plus,
  Trash2,
  CheckCircle,
  AlertCircle,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Flame,
  Clock,
  Check
} from "lucide-react";

interface CategoryOption {
  id: number;
  name: string;
  parentName: string | null;
}

interface BrandOption {
  id: number;
  name: string;
}

interface ProductDetail {
  id: number;
  vendorId: number | null;
  name: string;
  slug: string;
  description: string;
  price: string;
  comparePrice: string;
  sku: string;
  stock: number;
  images: string;
  variants: string;
  attributes: string;
  categoryId: number;
  brandId: number | null;
  status: string;
  offerText: string;
  
  // New Enterprise eCommerce fields
  discountPct: number | null;
  isFlashSale: boolean;
  flashSaleStart: string;
  flashSaleEnd: string;
  couponEligible: boolean;
  minOrderQty: number;
  maxOrderQty: number | string;
  visibility: string;
  isFeatured: boolean;
  isTrending: boolean;
  isNewArrival: boolean;
  isBestSeller: boolean;
  commissionRate: string;
  vendorSku: string;
  vendorNotes: string;
  purchasePrice: string;
  supplierName: string;
}

interface EditProductFormProps {
  categories: CategoryOption[];
  product: ProductDetail;
  initialBrands: BrandOption[];
}

interface VariantRow {
  size: string;
  sku: string;
  price: string;
  comparePrice: string;
  stock: string;
}

export default function EditProductForm({ categories, product, initialBrands }: EditProductFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Wizard tab state: general, specs, pricing, gallery, vendor
  const [activeTab, setActiveTab] = useState<"general" | "specs" | "pricing" | "gallery" | "vendor">("general");

  // Form Field States (Prefilled with database product values)
  const [name, setName] = useState(product.name);
  const [description, setDescription] = useState(product.description);
  const [categoryId, setCategoryId] = useState(product.categoryId.toString());

  // Brands States
  const [brands, setBrands] = useState<BrandOption[]>(initialBrands);
  const [brandId, setBrandId] = useState(product.brandId ? product.brandId.toString() : "none");
  const [showBrandInput, setShowBrandInput] = useState(false);
  const [newBrandName, setNewBrandName] = useState("");
  const [isCreatingBrand, setIsCreatingBrand] = useState(false);

  // New Enterprise eCommerce States (Prefilled)
  const [discountPct, setDiscountPct] = useState(product.discountPct != null ? product.discountPct.toString() : "");
  const [isFlashSale, setIsFlashSale] = useState(product.isFlashSale || false);
  const [flashSaleStart, setFlashSaleStart] = useState(product.flashSaleStart || "");
  const [flashSaleEnd, setFlashSaleEnd] = useState(product.flashSaleEnd || "");
  const [couponEligible, setCouponEligible] = useState(product.couponEligible !== false);

  const [minOrderQty, setMinOrderQty] = useState(product.minOrderQty != null ? product.minOrderQty.toString() : "1");
  const [maxOrderQty, setMaxOrderQty] = useState(product.maxOrderQty != null ? product.maxOrderQty.toString() : "");
  const [visibility, setVisibility] = useState(product.visibility || "PUBLISHED");

  const [isFeatured, setIsFeatured] = useState(product.isFeatured || false);
  const [isTrending, setIsTrending] = useState(product.isTrending || false);
  const [isNewArrival, setIsNewArrival] = useState(product.isNewArrival || false);
  const [isBestSeller, setIsBestSeller] = useState(product.isBestSeller || false);

  const [commissionRate, setCommissionRate] = useState(product.commissionRate || "");
  const [vendorSku, setVendorSku] = useState(product.vendorSku || "");
  const [vendorNotes, setVendorNotes] = useState(product.vendorNotes || "");
  const [purchasePrice, setPurchasePrice] = useState(product.purchasePrice || "");
  const [supplierName, setSupplierName] = useState(product.supplierName || "");

  // Specs/Attributes
  // Parse existing attributes
  let existingType = "General";
  let existingDiet = "Veg";
  let existingTime = "";
  let existingSpice = "Medium";
  let existingWarranty = "";
  let existingPower = "";
  let existingModel = "";
  let existingMaterial = "";
  let existingGender = "Unisex";
  let existingCare = "";
  let existingWeight = "";
  let existingColor = "";
  let existingComp = "";
  let existingFormat = "";
  let existingLicense = "Personal";
  let existingDuration = "";
  let existingLocation = "Remote";

  if (product.attributes) {
    try {
      const parsed = JSON.parse(product.attributes);
      existingType = parsed.productType || "General";
      existingDiet = parsed.dietaryTag || "Veg";
      existingTime = parsed.cookingTime || "";
      existingSpice = parsed.spiceLevel || "Medium";
      existingWarranty = parsed.warranty || "";
      existingPower = parsed.power || "";
      existingModel = parsed.modelNumber || "";
      existingMaterial = parsed.material || "";
      existingGender = parsed.gender || "Unisex";
      existingCare = parsed.careInstructions || "";
      existingWeight = parsed.weight || "";
      existingColor = parsed.color || "";
      existingComp = parsed.composition || "";
      existingFormat = parsed.fileFormat || "";
      existingLicense = parsed.licenseType || "Personal";
      existingDuration = parsed.serviceDuration || "";
      existingLocation = parsed.serviceLocation || "Remote";
    } catch (e) {}
  }

  const [productType, setProductType] = useState(existingType);
  const [dietaryTag, setDietaryTag] = useState(existingDiet);
  const [cookingTime, setCookingTime] = useState(existingTime);
  const [spiceLevel, setSpiceLevel] = useState(existingSpice);
  const [warranty, setWarranty] = useState(existingWarranty);
  const [power, setPower] = useState(existingPower);
  const [modelNumber, setModelNumber] = useState(existingModel);
  const [material, setMaterial] = useState(existingMaterial);
  const [gender, setGender] = useState(existingGender);
  const [careInstructions, setCareInstructions] = useState(existingCare);
  const [weight, setWeight] = useState(existingWeight);
  const [color, setColor] = useState(existingColor);
  const [composition, setComposition] = useState(existingComp);
  const [fileFormat, setFileFormat] = useState(existingFormat);
  const [licenseType, setLicenseType] = useState(existingLicense);
  const [serviceDuration, setServiceDuration] = useState(existingDuration);
  const [serviceLocation, setServiceLocation] = useState(existingLocation);

  const [offerText, setOfferText] = useState(product.offerText || "");
  
  // Pricing / Variants
  const [hasVariants, setHasVariants] = useState(false);
  const [basePrice, setBasePrice] = useState(product.price);
  const [baseComparePrice, setBaseComparePrice] = useState(product.comparePrice);
  const [baseSku, setBaseSku] = useState(product.sku);
  const [baseStock, setBaseStock] = useState(product.stock.toString());

  // Variants options state (Portion sizes matrix)
  const [variantSizes, setVariantSizes] = useState<string[]>([]);
  const [newSizeInput, setNewSizeInput] = useState("");
  const [variantsMatrix, setVariantsMatrix] = useState<VariantRow[]>([]);

  // Gallery
  const [existingImages, setExistingImages] = useState<string[]>(product.images ? product.images.split(",") : []);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Status Alerts
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Initializing dynamic attributes and variants configurations
  useEffect(() => {
    // 1. Parse Specs/Attributes
    if (product.attributes) {
      try {
        const parsed = JSON.parse(product.attributes);
        if (parsed.dietaryTag) setDietaryTag(parsed.dietaryTag);
        if (parsed.cookingTime) setCookingTime(parsed.cookingTime);
        if (parsed.spiceLevel) setSpiceLevel(parsed.spiceLevel);
      } catch (e) {
        console.error("Error parsing product attributes:", e);
      }
    }

    // 2. Parse Variants
    if (product.variants) {
      try {
        const parsed = JSON.parse(product.variants) as VariantRow[];
        if (parsed.length > 0) {
          setHasVariants(true);
          setVariantsMatrix(parsed);
          setVariantSizes(parsed.map(p => p.size));
        }
      } catch (e) {
        console.error("Error parsing product variants:", e);
      }
    }
  }, [product]);

  // Handle Brand Creation
  const handleCreateBrand = async () => {
    if (!newBrandName.trim()) return;
    setIsCreatingBrand(true);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      fd.append("name", newBrandName.trim());
      const res = await createBrandAction(null, fd);
      if (res.success && res.brand) {
        const brandObj = { id: res.brand.id, name: res.brand.name };
        if (!brands.some(b => b.id === brandObj.id)) {
          setBrands([...brands, brandObj]);
        }
        setBrandId(res.brand.id.toString());
        setNewBrandName("");
        setShowBrandInput(false);
      } else if (res.error) {
        setErrorMsg(res.error);
      }
    } catch (e) {
      console.error(e);
      setErrorMsg("Failed to connect with brand register database.");
    } finally {
      setIsCreatingBrand(false);
    }
  };

  // Helper to add size to variant options
  const addVariantSize = () => {
    if (!newSizeInput.trim()) return;
    if (variantSizes.includes(newSizeInput.trim())) {
      setNewSizeInput("");
      return;
    }
    const cleanSize = newSizeInput.trim();
    const updatedSizes = [...variantSizes, cleanSize];
    setVariantSizes(updatedSizes);
    
    setVariantsMatrix([
      ...variantsMatrix,
      { size: cleanSize, sku: "", price: "", comparePrice: "", stock: "50" }
    ]);
    setNewSizeInput("");
  };

  // Helper to remove size from variant options
  const removeVariantSize = (sizeToRemove: string) => {
    setVariantSizes(variantSizes.filter(s => s !== sizeToRemove));
    setVariantsMatrix(variantsMatrix.filter(row => row.size !== sizeToRemove));
  };

  // Update matrix cell inputs
  const updateMatrixCell = (index: number, field: keyof VariantRow, value: string) => {
    const updated = [...variantsMatrix];
    updated[index] = { ...updated[index], [field]: value };
    setVariantsMatrix(updated);
  };

  // Handle media selection & previews
  const handleFileSelection = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setSelectedFiles([...selectedFiles, ...files]);

    const newPreviews = files.map(file => URL.createObjectURL(file));
    setImagePreviews([...imagePreviews, ...newPreviews]);
  };

  // Remove selected new image file
  const removeSelectedImage = (index: number) => {
    const updatedFiles = [...selectedFiles];
    updatedFiles.splice(index, 1);
    setSelectedFiles(updatedFiles);

    const updatedPreviews = [...imagePreviews];
    URL.revokeObjectURL(updatedPreviews[index]);
    updatedPreviews.splice(index, 1);
    setImagePreviews(updatedPreviews);
  };

  // Remove existing Cloudinary image url from list
  const removeExistingImage = (index: number) => {
    setExistingImages(existingImages.filter((_, idx) => idx !== index));
  };

  // Final Form Submit Action
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!name || !categoryId) {
      setErrorMsg("Please fill in required Product name and Category vertical.");
      setActiveTab("general");
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.append("name", name);
      formData.append("description", description);
      formData.append("categoryId", categoryId);
      formData.append("brandId", brandId || "none"); // Save brand Id
      formData.append("offerText", offerText);
      
      formData.append("discountPct", discountPct);
      formData.append("isFlashSale", isFlashSale ? "true" : "false");
      formData.append("flashSaleStart", flashSaleStart);
      formData.append("flashSaleEnd", flashSaleEnd);
      formData.append("couponEligible", couponEligible ? "true" : "false");
      
      formData.append("minOrderQty", minOrderQty);
      formData.append("maxOrderQty", maxOrderQty);
      formData.append("visibility", visibility);
      
      formData.append("isFeatured", isFeatured ? "true" : "false");
      formData.append("isTrending", isTrending ? "true" : "false");
      formData.append("isNewArrival", isNewArrival ? "true" : "false");
      formData.append("isBestSeller", isBestSeller ? "true" : "false");
      
      formData.append("commissionRate", commissionRate);
      formData.append("vendorSku", vendorSku);
      formData.append("vendorNotes", vendorNotes);
      formData.append("purchasePrice", purchasePrice);
      formData.append("supplierName", supplierName);

      // Attributes specification JSON
      let attributes: any = { productType };
      if (productType === "Food") {
        attributes.dietaryTag = dietaryTag;
        attributes.cookingTime = cookingTime || "15 mins";
        attributes.spiceLevel = spiceLevel;
      } else if (productType === "Electronics") {
        attributes.warranty = warranty || "N/A";
        attributes.power = power || "N/A";
        attributes.modelNumber = modelNumber || "N/A";
      } else if (productType === "Fashion") {
        attributes.material = material || "N/A";
        attributes.gender = gender;
        attributes.careInstructions = careInstructions || "N/A";
      } else if (productType === "Digital") {
        attributes.fileFormat = fileFormat || "N/A";
        attributes.licenseType = licenseType;
      } else if (productType === "Services") {
        attributes.serviceDuration = serviceDuration || "N/A";
        attributes.serviceLocation = serviceLocation;
      } else {
        attributes.weight = weight || "N/A";
        attributes.color = color || "N/A";
        attributes.composition = composition || "N/A";
      }
      formData.append("attributes", JSON.stringify(attributes));

      if (hasVariants) {
        const invalidRow = variantsMatrix.some(r => !r.price);
        if (invalidRow) {
          setErrorMsg("Please enter prices for all size variants.");
          setActiveTab("pricing");
          return;
        }
        formData.append("variants", JSON.stringify(variantsMatrix));
        
        formData.append("price", variantsMatrix[0].price);
        formData.append("comparePrice", variantsMatrix[0].comparePrice || "");
        formData.append("sku", variantsMatrix[0].sku || "");
        formData.append("stock", variantsMatrix[0].stock || "0");
      } else {
        if (!basePrice) {
          setErrorMsg("Please specify base price.");
          setActiveTab("pricing");
          return;
        }
        formData.append("price", basePrice);
        formData.append("comparePrice", baseComparePrice);
        formData.append("sku", baseSku);
        formData.append("stock", baseStock || "0");
        formData.append("variants", "");
      }

      // Add remaining existing images
      formData.append("existingImages", existingImages.join(","));

      // Add new image files
      selectedFiles.forEach((file) => {
        formData.append("images", file);
      });

      const result = await updateProduct(product.id, null, formData);

      if (result.error) {
        setErrorMsg(result.error);
      } else if (result.success) {
        setSuccessMsg(result.message || "Product updated successfully!");
        
        const isVendor = window.location.pathname.startsWith("/vendor");
        setTimeout(() => {
          router.push(isVendor ? "/vendor/dashboard/products" : "/admin/products");
          router.refresh();
        }, 1500);
      }
    });
  };

  return (
    <div className="bg-white border border-slate-200/60 shadow-sm rounded-md overflow-hidden font-sans">
      
      {/* Wizard Steps Menu Tab Header */}
      <div className="flex bg-slate-50 border-b border-slate-200 select-none overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab("general")}
          className={`flex-1 min-w-[120px] py-3 text-center text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === "general"
              ? "bg-white border-b-2 border-indigo-600 text-indigo-600"
              : "text-slate-500 hover:bg-slate-100/50"
          }`}
        >
          <Layers size={13} />
          1. General Info
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("specs")}
          className={`flex-1 min-w-[120px] py-3 text-center text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === "specs"
              ? "bg-white border-b-2 border-indigo-600 text-indigo-600"
              : "text-slate-500 hover:bg-slate-100/50"
          }`}
        >
          <Flame size={13} />
          2. Specifications
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("pricing")}
          className={`flex-1 min-w-[125px] py-3 text-center text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === "pricing"
              ? "bg-white border-b-2 border-indigo-600 text-indigo-600"
              : "text-slate-500 hover:bg-slate-100/50"
          }`}
        >
          <DollarSign size={13} />
          3. Pricing & Limits
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("gallery")}
          className={`flex-1 min-w-[120px] py-3 text-center text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
            activeTab === "gallery"
              ? "bg-white border-b-2 border-indigo-600 text-indigo-600"
              : "text-slate-500 hover:bg-slate-100/50"
          }`}
        >
          <ImageIcon size={13} />
          4. Media Gallery
        </button>
      </div>

      {/* Main Form content */}
      <form onSubmit={handleFormSubmit} className="p-6 space-y-6">
        
        {/* Status Alerts Banners */}
        {errorMsg && (
          <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 rounded-md text-xs font-semibold flex items-center gap-2">
            <AlertCircle size={15} className="flex-shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-md text-xs font-semibold flex items-center gap-2 animate-in slide-in-from-top-1 duration-150">
            <CheckCircle size={15} className="flex-shrink-0 animate-bounce" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* TAB 1: GENERAL INFO */}
        {activeTab === "general" && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Product Name / Title</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Wireless Bluetooth Headphones, Organic Honey, Cotton T-Shirt"
                  className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Category vertical</label>
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                >
                  <option value="">Select Vertical Category...</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.parentName ? `${c.parentName} ➔ ` : ""}{c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Dynamic Brand Selection / Creation */}
              <div className="space-y-1">
                <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center justify-between">
                  <span>Brand Name (Optional)</span>
                  <button
                    type="button"
                    onClick={() => setShowBrandInput(!showBrandInput)}
                    className="text-[10px] text-indigo-600 hover:underline font-bold cursor-pointer transition"
                  >
                    {showBrandInput ? "Cancel" : "+ Add New Brand"}
                  </button>
                </label>

                {showBrandInput ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newBrandName}
                      onChange={(e) => setNewBrandName(e.target.value)}
                      placeholder="e.g. Haldirams, Nestle..."
                      className="flex-1 text-xs text-slate-900 bg-white border border-slate-250 rounded-md p-2.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                    />
                    <button
                      type="button"
                      onClick={handleCreateBrand}
                      disabled={isCreatingBrand}
                      className="px-3.5 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-400 text-white text-[10px] font-bold rounded-md transition flex items-center justify-center cursor-pointer shadow-sm"
                    >
                      {isCreatingBrand ? <Loader2 size={10} className="animate-spin" /> : "Save"}
                    </button>
                  </div>
                ) : (
                  <select
                    value={brandId}
                    onChange={(e) => setBrandId(e.target.value)}
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                  >
                    <option value="none">None / Generic Brand</option>
                    {brands.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe key features, specifications, sizing details, and materials of the product..."
                rows={4}
                className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-3 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Product Deal / Offer Badge (Optional)</label>
              <input
                type="text"
                value={offerText}
                onChange={(e) => setOfferText(e.target.value)}
                placeholder="e.g. Buy 1 Get 1 Free, Flat 10% Off, festival discounts..."
                className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Visibility Status</label>
                <select
                  value={visibility}
                  onChange={(e) => setVisibility(e.target.value)}
                  className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                >
                  <option value="PUBLISHED">Published (Live Catalog)</option>
                  <option value="DRAFT">Draft (Awaiting Review)</option>
                  <option value="PRIVATE">Private (Internal Only)</option>
                  <option value="HIDDEN">Hidden (Direct Link Only)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider block mb-1">Promotional Badges</label>
                <div className="grid grid-cols-2 gap-2 pt-1 border border-slate-100 p-2 rounded bg-slate-50/30">
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isFeatured}
                      onChange={(e) => setIsFeatured(e.target.checked)}
                      className="w-3.5 h-3.5 text-indigo-600 border-slate-350 rounded focus:ring-indigo-500"
                    />
                    Featured ⭐
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isTrending}
                      onChange={(e) => setIsTrending(e.target.checked)}
                      className="w-3.5 h-3.5 text-indigo-600 border-slate-350 rounded focus:ring-indigo-500"
                    />
                    Trending 🔥
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isNewArrival}
                      onChange={(e) => setIsNewArrival(e.target.checked)}
                      className="w-3.5 h-3.5 text-indigo-600 border-slate-350 rounded focus:ring-indigo-500"
                    />
                    New Arrival 🆕
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isBestSeller}
                      onChange={(e) => setIsBestSeller(e.target.checked)}
                      className="w-3.5 h-3.5 text-indigo-600 border-slate-350 rounded focus:ring-indigo-500"
                    />
                    Best Seller 🏆
                  </label>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setActiveTab("specs")}
                className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-md transition shadow-sm cursor-pointer"
              >
                Next Step
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: SPECIFICATIONS */}
        {activeTab === "specs" && (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* Product Type Selector */}
            <div className="p-4 bg-slate-50 border border-slate-200/50 rounded-md">
              <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-405 tracking-wider block mb-1.5">Product Attribute Type</label>
              <select
                value={productType}
                onChange={(e) => setProductType(e.target.value)}
                className="w-full max-w-[300px] text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition cursor-pointer"
              >
                <option value="General">General / Physical Goods 📦</option>
                <option value="Food">Food & Beverages 🍔</option>
                <option value="Electronics">Electronics & Hardware 🔌</option>
                <option value="Fashion">Fashion & Apparel 👕</option>
                <option value="Digital">Digital / Downloads 💾</option>
                <option value="Services">Services & Bookings 🛠️</option>
              </select>
            </div>

            {/* Food Specifications */}
            {productType === "Food" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-in fade-in duration-200">
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Dietary Preference</label>
                  <select
                    value={dietaryTag}
                    onChange={(e) => setDietaryTag(e.target.value)}
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                  >
                    <option value="Veg">Vegetarian 🟢</option>
                    <option value="Non-Veg">Non-Vegetarian 🔴</option>
                    <option value="Egg">Contains Egg 🟡</option>
                    <option value="Vegan">Vegan 🌱</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Spice Intensity</label>
                  <select
                    value={spiceLevel}
                    onChange={(e) => setSpiceLevel(e.target.value)}
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
                  >
                    <option value="None">None (Sweet/Neutral)</option>
                    <option value="Mild">Mild 🌶️</option>
                    <option value="Medium">Medium 🌶️🌶️</option>
                    <option value="Hot">Extra Spicy 🌶️🌶️🌶️</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                    <Clock size={12} />
                    Preparation Time
                  </label>
                  <input
                    type="text"
                    value={cookingTime}
                    onChange={(e) => setCookingTime(e.target.value)}
                    placeholder="e.g. 15 mins"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                  />
                </div>
              </div>
            )}

            {/* Electronics Specifications */}
            {productType === "Electronics" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-in fade-in duration-200">
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Warranty Duration</label>
                  <input
                    type="text"
                    value={warranty}
                    onChange={(e) => setWarranty(e.target.value)}
                    placeholder="e.g. 1 Year Brand Warranty"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Power Usage / Spec</label>
                  <input
                    type="text"
                    value={power}
                    onChange={(e) => setPower(e.target.value)}
                    placeholder="e.g. 65W, 220V"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Model Number</label>
                  <input
                    type="text"
                    value={modelNumber}
                    onChange={(e) => setModelNumber(e.target.value)}
                    placeholder="e.g. MX-2026XT"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                  />
                </div>
              </div>
            )}

            {/* Fashion Specifications */}
            {productType === "Fashion" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-in fade-in duration-200">
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Fabric / Material</label>
                  <input
                    type="text"
                    value={material}
                    onChange={(e) => setMaterial(e.target.value)}
                    placeholder="e.g. 100% Organic Cotton"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Ideal For</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition"
                  >
                    <option value="Unisex">Unisex</option>
                    <option value="Men">Men</option>
                    <option value="Women">Women</option>
                    <option value="Kids">Kids</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Care Instructions</label>
                  <input
                    type="text"
                    value={careInstructions}
                    onChange={(e) => setCareInstructions(e.target.value)}
                    placeholder="e.g. Machine Wash Cold"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                  />
                </div>
              </div>
            )}

            {/* Digital Specifications */}
            {productType === "Digital" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-200">
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">File Format</label>
                  <input
                    type="text"
                    value={fileFormat}
                    onChange={(e) => setFileFormat(e.target.value)}
                    placeholder="e.g. PDF, ZIP, MP4"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">License Type</label>
                  <select
                    value={licenseType}
                    onChange={(e) => setLicenseType(e.target.value)}
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition"
                  >
                    <option value="Personal">Personal Use Only</option>
                    <option value="Commercial">Commercial Developer License</option>
                    <option value="Royalty-Free">Royalty-Free Reseller</option>
                  </select>
                </div>
              </div>
            )}

            {/* Services Specifications */}
            {productType === "Services" && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-in fade-in duration-200">
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Service Duration</label>
                  <input
                    type="text"
                    value={serviceDuration}
                    onChange={(e) => setServiceDuration(e.target.value)}
                    placeholder="e.g. 1 Hour Session"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Service Location</label>
                  <select
                    value={serviceLocation}
                    onChange={(e) => setServiceLocation(e.target.value)}
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition"
                  >
                    <option value="Remote">Remote / Online Call</option>
                    <option value="In-Person">In-Person at Merchant Outlet</option>
                    <option value="On-Site">On-Site Client Visit</option>
                  </select>
                </div>
              </div>
            )}

            {/* General/Physical Specifications */}
            {productType === "General" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-in fade-in duration-200">
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Item Weight</label>
                  <input
                    type="text"
                    value={weight}
                    onChange={(e) => setWeight(e.target.value)}
                    placeholder="e.g. 450g, 1.2kg"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Product Color</label>
                  <input
                    type="text"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="e.g. Matte Black, Crimson Red"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Material / Composition</label>
                  <input
                    type="text"
                    value={composition}
                    onChange={(e) => setComposition(e.target.value)}
                    placeholder="e.g. Aluminum, Engineered Wood"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setActiveTab("general")}
                className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold rounded-md transition cursor-pointer"
              >
                <ArrowLeft size={13} />
                Back
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("pricing")}
                className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-md transition shadow-sm cursor-pointer"
              >
                Next Step
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: PRICING & VARIANTS */}
        {activeTab === "pricing" && (
          <div className="space-y-5 animate-in fade-in duration-200">
            {/* Variation Checkbox Toggler */}
            <div className="p-4 bg-slate-50 border border-slate-200/50 rounded-md flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-slate-800">Does this product have size/portion variants?</span>
                <p className="text-[10px] text-slate-400">Enable this to specify different pricing values for Half/Full sizes.</p>
              </div>
              <input
                type="checkbox"
                checked={hasVariants}
                onChange={(e) => setHasVariants(e.target.checked)}
                className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500 cursor-pointer"
              />
            </div>

            {/* CASE A: SIMPLE PRODUCT DETAILS */}
            {!hasVariants ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 animate-in fade-in duration-150">
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Sale Price (INR)</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">₹</span>
                    <input
                      type="number"
                      value={basePrice}
                      onChange={(e) => setBasePrice(e.target.value)}
                      placeholder="299"
                      className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md pl-6 pr-4 py-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Compare Price (INR)</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">₹</span>
                    <input
                      type="number"
                      value={baseComparePrice}
                      onChange={(e) => setBaseComparePrice(e.target.value)}
                      placeholder="399"
                      className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md pl-6 pr-4 py-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">SKU Code</label>
                  <input
                    type="text"
                    value={baseSku}
                    onChange={(e) => setBaseSku(e.target.value)}
                    placeholder="e.g. BRY-PAN-REG"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider flex items-center gap-1">
                    <Package size={12} />
                    Stock Count
                  </label>
                  <input
                    type="number"
                    value={baseStock}
                    onChange={(e) => setBaseStock(e.target.value)}
                    placeholder="100"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                  />
                </div>
              </div>
            ) : (
              /* CASE B: VARIABLE PRODUCT DETAILS MATRIX */
              <div className="space-y-4 animate-in fade-in duration-150">
                <div className="p-4 border border-slate-200/60 rounded-md space-y-3 bg-white">
                  <span className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Configure Sizes / Portion options</span>
                  
                  {/* Size Tags Row */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {variantSizes.map((size) => (
                      <span key={size} className="text-xs bg-slate-100 text-slate-700 font-semibold pl-3 pr-2 py-1 rounded-full border border-slate-200 flex items-center gap-1">
                        {size}
                        <button
                          type="button"
                          onClick={() => removeVariantSize(size)}
                          className="w-4 h-4 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-500 flex items-center justify-center cursor-pointer text-[10px]"
                        >
                          ✕
                        </button>
                      </span>
                    ))}
                  </div>

                  {/* Add size option input */}
                  <div className="flex gap-2 max-w-xs pt-1">
                    <input
                      type="text"
                      value={newSizeInput}
                      onChange={(e) => setNewSizeInput(e.target.value)}
                      placeholder="e.g. Family Pack, Half"
                      className="flex-1 text-[11px] 2xl:text-xs text-slate-900 bg-white border border-slate-200 rounded-md px-3 py-1.5 outline-none focus:border-indigo-500 placeholder-slate-400"
                    />
                    <button
                      type="button"
                      onClick={addVariantSize}
                      className="px-3 bg-slate-800 hover:bg-slate-900 text-white text-[10px] 2xl:text-xs font-bold rounded-md transition flex items-center justify-center cursor-pointer"
                    >
                      <Plus size={12} className="mr-0.5" />
                      Add Size
                    </button>
                  </div>
                </div>

                {/* Matrix Price & Stock Table Grid */}
                <div className="border border-slate-200/60 rounded-md overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        <th className="p-3 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400 pl-4">Variant Option</th>
                        <th className="p-3 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400">Price (INR)</th>
                        <th className="p-3 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400">Compare Price</th>
                        <th className="p-3 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400">SKU Code</th>
                        <th className="p-3 text-[9px] 2xl:text-xs font-bold uppercase text-slate-400 pr-4">Stock</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {variantsMatrix.map((row, idx) => (
                        <tr key={row.size} className="text-xs">
                          <td className="p-3 font-semibold text-slate-800 pl-4">{row.size}</td>
                          <td className="p-3">
                            <input
                              type="number"
                              required
                              value={row.price}
                              onChange={(e) => updateMatrixCell(idx, "price", e.target.value)}
                              placeholder="e.g. 199"
                              className="w-24 text-[11px] 2xl:text-xs text-slate-900 bg-white border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-indigo-500"
                            />
                          </td>
                          <td className="p-3">
                            <input
                              type="number"
                              value={row.comparePrice}
                              onChange={(e) => updateMatrixCell(idx, "comparePrice", e.target.value)}
                              placeholder="e.g. 299"
                              className="w-24 text-[11px] 2xl:text-xs text-slate-900 bg-white border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-indigo-500"
                            />
                          </td>
                          <td className="p-3">
                            <input
                              type="text"
                              value={row.sku}
                              onChange={(e) => updateMatrixCell(idx, "sku", e.target.value)}
                              placeholder="Auto-generated"
                              className="w-36 text-[11px] 2xl:text-xs text-slate-900 bg-white border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-indigo-500"
                            />
                          </td>
                          <td className="p-3 pr-4">
                            <input
                              type="number"
                              value={row.stock}
                              onChange={(e) => updateMatrixCell(idx, "stock", e.target.value)}
                              placeholder="50"
                              className="w-20 text-[11px] 2xl:text-xs text-slate-900 bg-white border border-slate-200 rounded px-2.5 py-1.5 outline-none focus:border-indigo-500"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Enterprise Pricing & Limits Section */}
            <div className="border-t border-slate-100 pt-5 space-y-4">
              <span className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider block">Enterprise Pricing & Limits</span>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Discount Percentage (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={discountPct}
                    onChange={(e) => setDiscountPct(e.target.value)}
                    placeholder="e.g. 10"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Minimum Purchase Qty</label>
                  <input
                    type="number"
                    min="1"
                    value={minOrderQty}
                    onChange={(e) => setMinOrderQty(e.target.value)}
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Maximum Purchase Qty</label>
                  <input
                    type="number"
                    min="1"
                    value={maxOrderQty}
                    onChange={(e) => setMaxOrderQty(e.target.value)}
                    placeholder="e.g. 10"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition"
                  />
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200/50 rounded-md space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-slate-800">Is this product coupon eligible?</span>
                    <p className="text-[10px] text-slate-400">Allows customers to apply generic or vendor coupons to this listing.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={couponEligible}
                    onChange={(e) => setCouponEligible(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 border-slate-350 rounded focus:ring-indigo-500 cursor-pointer"
                  />
                </div>

                <hr className="border-slate-200/60" />

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-slate-800">Enable Flash Sale Promotion</span>
                      <p className="text-[10px] text-slate-400">Put this product in flash sale lists for a limited period.</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={isFlashSale}
                      onChange={(e) => setIsFlashSale(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 border-slate-350 rounded focus:ring-indigo-500 cursor-pointer"
                    />
                  </div>

                  {isFlashSale && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1 animate-in slide-in-from-top-1 duration-150">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Sale Starts At</label>
                        <input
                          type="datetime-local"
                          value={flashSaleStart}
                          onChange={(e) => setFlashSaleStart(e.target.value)}
                          className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Sale Ends At</label>
                        <input
                          type="datetime-local"
                          value={flashSaleEnd}
                          onChange={(e) => setFlashSaleEnd(e.target.value)}
                          className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md p-2.5 outline-none focus:border-indigo-500 transition"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Buttons Row */}
            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setActiveTab("specs")}
                className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold rounded-md transition cursor-pointer"
              >
                <ArrowLeft size={13} />
                Back
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("gallery")}
                className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-md transition shadow-sm cursor-pointer"
              >
                Next Step
                <ArrowRight size={13} />
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: MEDIA GALLERY */}
        {activeTab === "gallery" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Displaying Existing database images */}
            {existingImages.length > 0 && (
              <div className="space-y-2">
                <span className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Current Gallery Images</span>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-3">
                  {existingImages.map((url, idx) => (
                    <div key={url} className="aspect-square border border-slate-200 rounded-md relative group overflow-hidden bg-slate-50 shadow-sm">
                      <img src={url} alt="Existing product" className="w-full h-full object-cover" />
                      
                      {/* Delete Overlay */}
                      <button
                        type="button"
                        onClick={() => removeExistingImage(idx)}
                        className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition cursor-pointer"
                        title="Remove existing image"
                      >
                        <Trash2 size={15} />
                      </button>

                      {idx === 0 && (
                        <span className="absolute bottom-1 left-1 bg-indigo-600 text-white font-bold text-[8px] px-1 py-0.5 rounded">
                          COVER
                        </span>
                      )}
                    </div>
                  ))}
                </div>
                <p className="text-[9px] text-slate-400">Hover and click trashcan icon to delete existing photos from catalog.</p>
              </div>
            )}

            {/* Selector box for adding new files */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <span className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Upload New Images (Cloudinary)</span>
              
              <div className="border-2 border-dashed border-slate-200 rounded-md p-6 text-center bg-slate-50/50 hover:bg-slate-50 transition">
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  ref={fileInputRef}
                  onChange={handleFileSelection}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mx-auto flex flex-col items-center justify-center gap-2 text-slate-500 cursor-pointer"
                >
                  <div className="w-8 h-8 rounded bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-sm">
                    <ImageIcon size={16} />
                  </div>
                  <div>
                    <span className="text-xs font-bold text-indigo-600 hover:underline">Browse new files</span>
                    <span className="text-[9px] text-slate-400 block mt-0.5">Adding new files will replace or append to product photo list.</span>
                  </div>
                </button>
              </div>
            </div>

            {/* Selected New Previews Grid */}
            {imagePreviews.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
                {imagePreviews.map((preview, idx) => (
                  <div key={preview} className="aspect-square border border-slate-250 rounded-md relative group overflow-hidden bg-slate-50">
                    <img src={preview} alt="Upload preview" className="w-full h-full object-cover" />
                    
                    <button
                      type="button"
                      onClick={() => removeSelectedImage(idx)}
                      className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition cursor-pointer"
                    >
                      <Trash2 size={15} />
                    </button>
                    
                    {existingImages.length === 0 && idx === 0 && (
                      <span className="absolute bottom-1 left-1 bg-indigo-600 text-white font-bold text-[8px] px-1 py-0.5 rounded">
                        COVER
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Buttons Row */}
            <div className="flex justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setActiveTab("pricing")}
                className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold rounded-md transition cursor-pointer"
              >
                <ArrowLeft size={13} />
                Back
              </button>
              
              <button
                type="submit"
                disabled={isPending}
                className="flex items-center gap-1.5 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-xs font-bold rounded-md transition shadow-sm cursor-pointer"
              >
                {isPending ? (
                  <>
                    <Loader2 size={13} className="animate-spin" />
                    Saving changes...
                  </>
                ) : (
                  <>
                    <Check size={13} />
                    Update Product Catalog
                  </>
                )}
              </button>
            </div>
          </div>
        )}

      </form>
    </div>
  );
}
