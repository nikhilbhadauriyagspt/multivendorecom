"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { 
  Search, 
  ShoppingCart, 
  User, 
  LogIn, 
  ChevronRight, 
  Star, 
  Clock, 
  Plus, 
  Minus, 
  X, 
  Package, 
  Percent, 
  ShieldCheck, 
  Check, 
  ArrowRight,
  Sparkles,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  MapPin,
  Store,
  Grid,
  Filter,
  SlidersHorizontal,
  ChevronUp,
  Tag,
  Gift,
  Flame,
  Truck,
  Globe,
  ArrowLeft,
  Calendar,
  Layers,
  Heart,
  Share2,
  Loader2,
  Trash2
} from "lucide-react";
import { userLogout, userLogin, userRegister, sendOtp } from "@/actions/auth";
import { createReviewAction, deleteReviewAction } from "@/actions/review";
import CustomerHeader from "./CustomerHeader";

interface Category {
  id: number;
  name: string;
  image: string | null;
  parentName: string | null;
}

interface Brand {
  id: number;
  name: string;
}

interface Product {
  id: number;
  name: string;
  slug: string;
  description?: string;
  price: string;
  comparePrice: string | null;
  sku: string;
  stock: number;
  images: string[];
  categoryName: string;
  brandName: string;
  vendorName: string;
  variants?: string | null;
  attributes?: string | null;
  offerText?: string | null;
  createdAt: string;

  discountPct?: number | null;
  isFlashSale?: boolean;
  flashSaleStart?: string | null;
  flashSaleEnd?: string | null;
  couponEligible?: boolean;
  minOrderQty?: number;
  maxOrderQty?: number | null;
  visibility?: string;
  isFeatured?: boolean;
  isTrending?: boolean;
  isNewArrival?: boolean;
  isBestSeller?: boolean;
}

interface Vendor {
  id: number;
  storeName: string;
  description: string | null;
  logo: string | null;
}

interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface CartItem {
  productId: number;
  name: string;
  image: string;
  variantSize: string;
  price: number;
  quantity: number;
  vendorName?: string;
}

interface ReviewItem {
  id: number;
  rating: number;
  comment: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
}

interface ProductDetailPageClientProps {
  product: Product;
  relatedProducts: Product[];
  session: SessionUser | null;
  categories: Category[];
  brands: Brand[];
  vendors: Vendor[];
  initialReviews?: ReviewItem[];
  products: Product[];
}

interface VariantRow {
  size: string;
  sku: string;
  price: string;
  comparePrice: string;
  stock: string;
}

export default function ProductDetailPageClient({
  product,
  relatedProducts,
  session,
  categories,
  brands,
  vendors,
  initialReviews = [],
  products
}: ProductDetailPageClientProps) {
  const router = useRouter();

  // Search, menu & cart states
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isExploreCategoriesOpen, setIsExploreCategoriesOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Cart Local Storage Sync
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);

  const cartItemCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);

  // Main Product States
  const [activeTab, setActiveTab] = useState<"description" | "specs" | "seller" | "reviews">("description");
  const [mainImageIdx, setMainImageIdx] = useState(0);

  // Reviews state variables
  const [reviews, setReviews] = useState<ReviewItem[]>(initialReviews);
  const [newRating, setNewRating] = useState<number>(5);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const [newComment, setNewComment] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return 0;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return parseFloat((sum / reviews.length).toFixed(1));
  }, [reviews]);

  const renderRatingStars = (rating: number, size = 13) => {
    const stars = [];
    const roundedRating = Math.round(rating);
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Star
          key={i}
          size={size}
          fill={i <= roundedRating ? "currentColor" : "none"}
          className={i <= roundedRating ? "text-amber-500 fill-amber-500" : "text-slate-300"}
        />
      );
    }
    return stars;
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReviewError(null);
    setReviewSuccess(null);
    setIsSubmittingReview(true);

    try {
      const formData = new FormData();
      formData.append("productId", product.id.toString());
      formData.append("rating", newRating.toString());
      formData.append("comment", newComment);

      const res = await createReviewAction(null, formData);
      if (res.error) {
        setReviewError(res.error);
      } else {
        setReviewSuccess(res.message || "Review submitted successfully!");
        setNewComment("");
        window.location.reload();
      }
    } catch (err) {
      setReviewError("An error occurred. Please try again.");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    if (!confirm("Are you sure you want to permanently delete this review?")) return;

    try {
      const res = await deleteReviewAction(reviewId);
      if (res.error) {
        alert(res.error);
      } else {
        setReviews(reviews.filter(r => r.id !== reviewId));
      }
    } catch (err) {
      alert("Failed to delete review.");
    }
  };

  // Parse Variants & Attributes
  const parsedVariants: VariantRow[] = useMemo(() => {
    if (product.variants) {
      try {
        return JSON.parse(product.variants);
      } catch (e) {}
    }
    return [];
  }, [product.variants]);

  const parsedAttributes: { label: string; value: string }[] = useMemo(() => {
    const list: { label: string; value: string }[] = [];
    if (product.attributes) {
      try {
        const specs = JSON.parse(product.attributes);
        Object.keys(specs).forEach((k) => {
          if (specs[k]) {
            list.push({ label: k, value: specs[k] });
          }
        });
      } catch (e) {}
    }
    return list;
  }, [product.attributes]);

  const [selectedSize, setSelectedSize] = useState(parsedVariants.length > 0 ? parsedVariants[0].size : "Default");

  // Dynamic Prices based on size
  const currentPrice = useMemo(() => {
    if (parsedVariants.length > 0) {
      const match = parsedVariants.find(v => v.size === selectedSize);
      return match ? parseFloat(match.price) : parseFloat(product.price);
    }
    return parseFloat(product.price);
  }, [selectedSize, parsedVariants, product]);

  const currentComparePrice = useMemo(() => {
    if (parsedVariants.length > 0) {
      const match = parsedVariants.find(v => v.size === selectedSize);
      return match && match.comparePrice ? parseFloat(match.comparePrice) : product.comparePrice ? parseFloat(product.comparePrice) : null;
    }
    return product.comparePrice ? parseFloat(product.comparePrice) : null;
  }, [selectedSize, parsedVariants, product]);

  // Auth States
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [regStep, setRegStep] = useState<1 | 2>(1);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regOtp, setRegOtp] = useState("");
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);

  const searchContainerRef = useRef<HTMLFormElement>(null);
  const exploreContainerRef = useRef<HTMLDivElement>(null);
  const accountContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const local = localStorage.getItem("gourmet_hub_cart");
    if (local) {
      try {
        setCart(JSON.parse(local));
      } catch (e) {}
    }
  }, []);

  // Load Wishlist
  useEffect(() => {
    const local = localStorage.getItem("gourmet_hub_wishlist");
    if (local) {
      try {
        setWishlistIds(JSON.parse(local));
      } catch (e) {
        console.error("Wishlist load failed", e);
      }
    }
  }, []);

  const handleToggleWishlist = (product: Product) => {
    const saved = localStorage.getItem("gourmet_hub_wishlist");
    let currentIds: number[] = [];
    if (saved) {
      try {
        currentIds = JSON.parse(saved);
      } catch (e) {}
    }
    
    let updated: number[];
    if (currentIds.includes(product.id)) {
      updated = currentIds.filter(id => id !== product.id);
    } else {
      updated = [...currentIds, product.id];
    }
    
    setWishlistIds(updated);
    localStorage.setItem("gourmet_hub_wishlist", JSON.stringify(updated));
    window.dispatchEvent(new Event("wishlist-updated"));
  };

  const saveCart = (updatedCart: CartItem[]) => {
    setCart(updatedCart);
    localStorage.setItem("gourmet_hub_cart", JSON.stringify(updatedCart));
  };

  const handleAddToCart = (prod: Product, size: string, price: number) => {
    const existing = cart.find(
      (item) => item.productId === prod.id && item.variantSize === size
    );
    if (existing) {
      const updated = cart.map((item) =>
        item.productId === prod.id && item.variantSize === size
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
      saveCart(updated);
    } else {
      const newItem: CartItem = {
        productId: prod.id,
        name: prod.name,
        image: prod.images[0],
        variantSize: size,
        price,
        quantity: 1,
        vendorName: prod.vendorName
      };
      saveCart([...cart, newItem]);
    }
  };

  const handleUpdateQuantity = (productId: number, size: string, delta: number) => {
    const updated = cart
      .map((item) => {
        if (item.productId === productId && item.variantSize === size) {
          const nextQty = item.quantity + delta;
          return { ...item, quantity: nextQty };
        }
        return item;
      })
      .filter((item) => item.quantity > 0);
    saveCart(updated);
  };

  const cartTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  }, [cart]);

  // Click outside menus
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
      if (exploreContainerRef.current && !exploreContainerRef.current.contains(event.target as Node)) {
        setIsExploreCategoriesOpen(false);
      }
      if (accountContainerRef.current && !accountContainerRef.current.contains(event.target as Node)) {
        setIsAccountMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/shop");
    }
  };

  const handleLogoutClick = async () => {
    await userLogout();
    window.location.reload();
  };

  const cartMatch = useMemo(() => {
    return cart.find((item) => item.productId === product.id && item.variantSize === selectedSize);
  }, [cart, product.id, selectedSize]);

  // Vendor Info resolution
  const activeVendor = useMemo(() => {
    return vendors.find((v) => v.storeName === product.vendorName) || null;
  }, [vendors, product.vendorName]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans select-none relative text-slate-800">
      
      <CustomerHeader 
        session={session}
        categories={categories}
        vendors={vendors}
        products={products}
        cartItemCount={cartItemCount}
        cartSubtotal={cartSubtotal}
        onCartOpen={() => setIsCartOpen(true)}
        onLoginClick={() => {
          setAuthMode("login");
          setIsAuthModalOpen(true);
        }}
        onRegisterClick={() => {
          setAuthMode("register");
          setRegStep(1);
          setIsAuthModalOpen(true);
        }}
      />

      {/* 4. PRODUCT DETAILS CONTAINER */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-8 py-8 space-y-12">
        
        {/* Main Grid: Left Gallery | Right Specs */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
          
          {/* Left Gallery Block (Lg: 6-Cols) */}
          <div className="lg:col-span-6 space-y-4">
            <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-slate-50 border border-slate-100 relative group">
              <img 
                src={product.images[mainImageIdx]} 
                alt={product.name} 
                className="w-full h-full object-cover transition duration-300 group-hover:scale-102"
              />
              
              {/* Product Type Overlays */}
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                <span className="bg-slate-900/80 backdrop-blur-sm text-white font-extrabold text-[9px] px-2.5 py-1 rounded uppercase tracking-wider shadow">
                  {product.categoryName}
                </span>
                {product.isFlashSale && (
                  <span className="bg-rose-500 text-white font-extrabold text-[9px] px-2.5 py-1 rounded shadow-md uppercase tracking-wider animate-pulse flex items-center gap-1">
                    <Flame size={11} />
                    Flash Deal
                  </span>
                )}
              </div>

              {product.isFeatured && (
                <span className="absolute top-4 right-4 bg-amber-500 text-white font-extrabold text-[9px] px-2.5 py-1 rounded shadow flex items-center gap-1">
                  <Sparkles size={11} />
                  Featured choice
                </span>
              )}
            </div>

            {/* Gallery Thumbnails */}
            {product.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1 scrollbar-thin">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setMainImageIdx(idx)}
                    className={`w-20 h-16 rounded-lg overflow-hidden border-2 flex-shrink-0 transition-all ${
                      mainImageIdx === idx ? "border-[#007e6f] scale-102" : "border-slate-200/80 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={img} alt={`Thumbnail ${idx}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Product Buying Actions (Lg: 6-Cols) */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              
              {/* Store & Rating row */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <a 
                  href={`/shop?vendor=${encodeURIComponent(product.vendorName)}`} 
                  className="flex items-center gap-1.5 text-xs text-[#007e6f] font-extrabold uppercase hover:underline"
                >
                  <Store size={14} />
                  <span>Store: {product.vendorName}</span>
                </a>
                
                <div className="flex items-center gap-1">
                  <div className="flex text-amber-400">
                    {avgRating > 0 ? (
                      renderRatingStars(avgRating)
                    ) : (
                      <span className="text-[10px] text-slate-400 font-bold">No ratings yet</span>
                    )}
                  </div>
                  {avgRating > 0 && (
                    <span className="text-[11px] text-slate-500 font-bold">({avgRating} / 5 stars from {reviews.length} reviews)</span>
                  )}
                </div>
              </div>

              {/* Title & Brand */}
              <div className="space-y-1">
                <h1 className="text-xl sm:text-2xl font-black text-slate-800 leading-tight">
                  {product.name}
                </h1>
                <div className="flex items-center gap-2 pt-1">
                  {product.brandName !== "None" && (
                    <span className="text-[10px] text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded font-black tracking-wider uppercase">
                      Brand: {product.brandName}
                    </span>
                  )}
                  <span className={`text-[10px] px-2.5 py-0.5 rounded font-black tracking-wider uppercase ${
                    product.stock > 0 
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-100" 
                      : "bg-rose-50 text-rose-700 border border-rose-100"
                  }`}>
                    {product.stock > 0 ? `In Stock (${product.stock} left)` : "Out of Stock"}
                  </span>
                </div>
              </div>

              {/* Pricing details card */}
              <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-4.5 space-y-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="text-2xl sm:text-3xl font-black text-slate-900">₹{currentPrice.toLocaleString()}</span>
                  {currentComparePrice && (
                    <span className="text-sm text-slate-400 line-through">₹{currentComparePrice.toLocaleString()}</span>
                  )}
                  {product.discountPct && (
                    <span className="text-xs font-black text-rose-600 bg-rose-50 border border-rose-100 px-2 py-0.5 rounded">
                      Save {product.discountPct}% OFF
                    </span>
                  )}
                </div>
                {product.offerText && (
                  <p className="text-[11px] text-slate-500 font-semibold flex items-center gap-1.5 pt-1.5 border-t border-slate-200/50">
                    <Percent size={12} className="text-[#007e6f]" />
                    <span>Promo: <strong>{product.offerText}</strong></span>
                  </p>
                )}
              </div>

              {/* Variants sizes options list */}
              {parsedVariants.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Available Options / Sizes</span>
                  <div className="flex flex-wrap gap-2.5">
                    {parsedVariants.map((v) => (
                      <button
                        key={v.size}
                        type="button"
                        onClick={() => setSelectedSize(v.size)}
                        className={`px-3 py-2 text-xs font-bold rounded-lg border transition duration-150 flex items-center gap-1.5 cursor-pointer ${
                          selectedSize === v.size
                            ? "bg-[#007e6f] border-[#007e6f] text-white font-extrabold shadow-sm"
                            : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {selectedSize === v.size && <Check size={11} />}
                        {v.size} (₹{v.price})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Expiry / Flash sale timer banner */}
              {product.isFlashSale && product.flashSaleEnd && (
                <div className="p-3 bg-rose-50/60 border border-rose-100 rounded-lg flex items-center gap-3">
                  <div className="p-2 bg-rose-100 text-rose-600 rounded-full">
                    <Flame size={16} />
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-rose-700 uppercase tracking-wider block">Limited Time Flash Sale</span>
                    <span className="text-[11px] text-slate-500 font-bold block mt-0.5">
                      Ends: {new Date(product.flashSaleEnd).toLocaleString()}
                    </span>
                  </div>
                </div>
              )}

            </div>

            {/* Buying Action Button controls */}
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-4 items-center">
              
              {/* Add to bag controls */}
              {cartMatch ? (
                <div className="flex items-center justify-between border-2 border-[#007e6f] bg-[#007e6f]/5 rounded-xl h-12 px-4 w-full sm:w-44 text-sm font-black text-[#007e6f]">
                  <button
                    onClick={() => handleUpdateQuantity(product.id, selectedSize, -1)}
                    className="w-8 h-8 rounded-full hover:bg-[#007e6f]/10 flex items-center justify-center cursor-pointer"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-8 text-center text-[#007e6f] font-black">{cartMatch.quantity}</span>
                  <button
                    onClick={() => handleUpdateQuantity(product.id, selectedSize, 1)}
                    className="w-8 h-8 rounded-full hover:bg-[#007e6f]/10 flex items-center justify-center cursor-pointer"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleAddToCart(product, selectedSize, currentPrice)}
                  className="w-full sm:w-auto flex-1 flex items-center justify-center gap-2 bg-[#007e6f] hover:bg-[#006357] text-white text-xs font-black py-3.5 px-6 rounded-xl shadow cursor-pointer transition uppercase tracking-wider"
                >
                  <ShoppingCart size={15} />
                  Add to Shopping Bag
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  if (!cartMatch) {
                    handleAddToCart(product, selectedSize, currentPrice);
                  }
                  setIsCartOpen(true);
                }}
                className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white text-xs font-black py-3.5 px-6 rounded-xl shadow cursor-pointer transition uppercase tracking-wider"
              >
                Buy Instantly
              </button>

              <button
                type="button"
                onClick={() => handleToggleWishlist(product)}
                className="w-12 h-12 rounded-xl border border-slate-200 hover:border-rose-200 hover:bg-rose-50/30 text-slate-400 hover:text-rose-600 flex items-center justify-center transition cursor-pointer select-none"
                title={wishlistIds.includes(product.id) ? "Remove from Wishlist" : "Add to Wishlist"}
              >
                <Heart 
                  size={18} 
                  className={wishlistIds.includes(product.id) ? "fill-rose-500 text-rose-500" : ""} 
                />
              </button>
            </div>

          </div>
        </section>

        {/* Tab specifications and detail information */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          
          {/* Tabs header list */}
          <div className="flex border-b border-slate-200/50 bg-slate-50 select-none">
            <button
              onClick={() => setActiveTab("description")}
              className={`px-6 py-4.5 text-xs font-black uppercase tracking-wider transition ${
                activeTab === "description" ? "bg-white border-t-2 border-t-[#007e6f] text-slate-800" : "text-slate-400 hover:bg-slate-100"
              }`}
            >
              Description Details
            </button>
            <button
              onClick={() => setActiveTab("specs")}
              className={`px-6 py-4.5 text-xs font-black uppercase tracking-wider transition ${
                activeTab === "specs" ? "bg-white border-t-2 border-t-[#007e6f] text-slate-800" : "text-slate-400 hover:bg-slate-100"
              }`}
            >
              Specifications ({parsedAttributes.length})
            </button>
            <button
              onClick={() => setActiveTab("seller")}
              className={`px-6 py-4.5 text-xs font-black uppercase tracking-wider transition ${
                activeTab === "seller" ? "bg-white border-t-2 border-t-[#007e6f] text-slate-800" : "text-slate-400 hover:bg-slate-100"
              }`}
            >
              Seller Hub Info
            </button>
            <button
              onClick={() => setActiveTab("reviews")}
              className={`px-6 py-4.5 text-xs font-black uppercase tracking-wider transition ${
                activeTab === "reviews" ? "bg-white border-t-2 border-t-[#007e6f] text-slate-800" : "text-slate-400 hover:bg-slate-100"
              }`}
            >
              Ratings & Reviews ({reviews.length})
            </button>
          </div>

          {/* Tab content wrappers */}
          <div className="p-6 sm:p-8 min-h-[160px]">
            {activeTab === "description" && (
              <div className="space-y-4 max-w-3xl">
                <h3 className="font-extrabold text-slate-800 text-sm">Product Overview</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium whitespace-pre-line">
                  {product.description || "No description text details provided for this catalog listing. Detailed usage highlights are available on brand guides."}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4">
                  <div className="border border-slate-150 p-3 rounded-lg flex items-center gap-2">
                    <ShieldCheck size={16} className="text-emerald-600" />
                    <span className="text-[11px] font-bold text-slate-600">Secure Payment Verified</span>
                  </div>
                  <div className="border border-slate-150 p-3 rounded-lg flex items-center gap-2">
                    <Truck size={16} className="text-[#007e6f]" />
                    <span className="text-[11px] font-bold text-slate-600">Super Fast Delivery Tracked</span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "specs" && (
              <div className="max-w-xl">
                {parsedAttributes.length > 0 ? (
                  <table className="w-full text-xs font-medium text-slate-600 border border-slate-200 rounded-lg overflow-hidden">
                    <tbody>
                      {parsedAttributes.map((attr, idx) => (
                        <tr key={idx} className={idx % 2 === 0 ? "bg-slate-50" : "bg-white"}>
                          <td className="px-4 py-3 font-extrabold text-slate-500 uppercase text-[9px] tracking-wider border-r border-slate-200/50 w-1/3">
                            {attr.label.replace(/([A-Z])/g, ' $1').trim()}
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-800">
                            {attr.value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <div className="text-center text-xs text-slate-400 py-6">
                    No specifications set for this listing.
                  </div>
                )}
              </div>
            )}

            {activeTab === "seller" && (
              <div className="space-y-4 max-w-xl">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-700 font-black text-xl">
                    {product.vendorName.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="font-extrabold text-slate-800 text-sm">{product.vendorName}</h4>
                    <span className="text-[9px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-black tracking-wider uppercase mt-0.5 inline-block">VERIFIED SELLER</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  {activeVendor?.description || "This store is an approved vendor of the MultiMarket Network, delivering high quality genuine products directly to customers."}
                </p>
                <a
                  href={`/shop?vendor=${encodeURIComponent(product.vendorName)}`}
                  className="inline-flex items-center gap-1 text-xs font-black text-[#007e6f] hover:underline"
                >
                  Explore store listings
                  <ChevronRight size={13} />
                </a>
              </div>
            )}

            {activeTab === "reviews" && (
              <div className="space-y-8 animate-in fade-in duration-300">
                {/* 1. Rating Summary Header */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 bg-slate-50/50 border border-slate-200/60 p-6 rounded-xl items-center">
                  <div className="md:col-span-4 text-center space-y-1">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider">Average Rating</h4>
                    <div className="text-4xl font-black text-slate-800">{avgRating > 0 ? avgRating : "0.0"}</div>
                    <div className="flex justify-center text-amber-500 gap-0.5 mt-1">
                      {renderRatingStars(avgRating, 16)}
                    </div>
                    <p className="text-[10px] text-slate-400 font-bold mt-1">Based on {reviews.length} customer ratings</p>
                  </div>

                  <div className="md:col-span-8 space-y-2 border-t md:border-t-0 md:border-l border-slate-200/60 pt-4 md:pt-0 md:pl-6">
                    <h4 className="text-[10px] font-black uppercase text-slate-400 tracking-wider mb-2">Rating Distribution</h4>
                    {[5, 4, 3, 2, 1].map((stars) => {
                      const count = reviews.filter((r) => r.rating === stars).length;
                      const pct = reviews.length > 0 ? Math.round((count / reviews.length) * 100) : 0;
                      return (
                        <div key={stars} className="flex items-center gap-3 text-xs font-semibold text-slate-600">
                          <span className="w-3 text-right">{stars}★</span>
                          <div className="flex-1 h-2 bg-slate-200 rounded overflow-hidden">
                            <div 
                              className="h-full bg-amber-500 rounded" 
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="w-12 text-slate-400 text-[10px] text-right">{count} ({pct}%)</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Review Submission Form */}
                <div className="border-t border-slate-100 pt-6">
                  {session ? (
                    <form onSubmit={handleReviewSubmit} className="space-y-4 max-w-xl">
                      <h3 className="font-extrabold text-slate-800 text-sm">Write a Customer Review</h3>
                      
                      {reviewError && (
                        <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-md text-xs font-bold">
                          {reviewError}
                        </div>
                      )}

                      {reviewSuccess && (
                        <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-md text-xs font-bold">
                          {reviewSuccess}
                        </div>
                      )}

                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Your Rating</label>
                        <div className="flex gap-1.5 text-slate-300">
                          {[1, 2, 3, 4, 5].map((starNum) => {
                            const isGold = (hoveredStar !== null ? starNum <= hoveredStar : starNum <= newRating);
                            return (
                              <button
                                key={starNum}
                                type="button"
                                onClick={() => setNewRating(starNum)}
                                onMouseEnter={() => setHoveredStar(starNum)}
                                onMouseLeave={() => setHoveredStar(null)}
                                className="focus:outline-none transition cursor-pointer"
                              >
                                <Star 
                                  size={22} 
                                  fill={isGold ? "currentColor" : "none"} 
                                  className={isGold ? "text-amber-500 fill-amber-500 scale-110" : "text-slate-300 hover:scale-105"} 
                                />
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Your Comment (Optional)</label>
                        <textarea
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          placeholder="Share details of your experience with this item (taste, quality, delivery)..."
                          className="w-full text-xs text-slate-800 border border-slate-200 rounded-lg p-3 outline-none focus:border-[#007e6f] h-24 resize-none font-medium"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={isSubmittingReview}
                        className="px-5 py-2 bg-[#007e6f] hover:bg-[#006357] disabled:bg-slate-300 text-white text-xs font-black rounded uppercase tracking-wider transition cursor-pointer flex items-center gap-1"
                      >
                        {isSubmittingReview && <Loader2 size={12} className="animate-spin" />}
                        Submit Rating
                      </button>
                    </form>
                  ) : (
                    <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl max-w-xl text-center space-y-2">
                      <p className="text-xs text-slate-500 font-bold">Only registered customers can write reviews for this product.</p>
                      <p className="text-[11px] text-slate-400 font-medium">Please log in to your account from the top menu bar to unlock reviews submission.</p>
                    </div>
                  )}
                </div>

                {/* 3. List of Reviews */}
                <div className="border-t border-slate-100 pt-6 space-y-4">
                  <h3 className="font-extrabold text-slate-800 text-sm">Customer Comments ({reviews.length})</h3>
                  
                  {reviews.length > 0 ? (
                    <div className="divide-y divide-slate-100 space-y-4">
                      {reviews.map((r) => {
                        const canDelete = session && (session.role === "ADMIN" || session.email === r.customerEmail);
                        return (
                          <div key={r.id} className="pt-4 first:pt-0 flex justify-between items-start gap-4">
                            <div className="space-y-1.5 flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-extrabold text-slate-800">{r.customerName}</span>
                                <span className="text-[10px] text-slate-400 font-bold">{new Date(r.createdAt).toLocaleDateString("en-US")}</span>
                              </div>
                              <div className="flex text-amber-500 gap-0.5">
                                {renderRatingStars(r.rating, 11)}
                              </div>
                              {r.comment && (
                                <p className="text-xs text-slate-600 leading-relaxed font-medium whitespace-pre-line bg-slate-50/40 p-3 rounded-lg border border-slate-100 mt-1 max-w-3xl">
                                  {r.comment}
                                </p>
                              )}
                            </div>

                            {canDelete && (
                              <button
                                onClick={() => handleDeleteReview(r.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition cursor-pointer"
                                title="Delete review"
                              >
                                <Trash2 size={13} />
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center text-xs text-slate-400 py-8 select-none border border-dashed border-slate-200 rounded-lg max-w-xl">
                      No customer reviews yet. Be the first to rate this product!
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

        </section>

        {/* RELATED DEALS / PRODUCTS SECTION */}
        {relatedProducts.length > 0 && (
          <section className="space-y-5">
            <div>
              <h2 className="text-lg font-black text-slate-800 tracking-tight flex items-center gap-1.5 uppercase">
                <Sparkles size={16} className="text-amber-500" />
                Related Deals in {product.categoryName}
              </h2>
              <p className="text-slate-400 text-xs mt-0.5">Customers checking this item also viewed these recommendations.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
              {relatedProducts.map((relProd) => {
                let relVariants: VariantRow[] = [];
                if (relProd.variants) {
                  try {
                    relVariants = JSON.parse(relProd.variants);
                  } catch (e) {}
                }
                return (
                  <div key={relProd.id} className="bg-white border border-slate-200/60 rounded-xl overflow-hidden shadow-sm hover:shadow transition flex flex-col justify-between">
                    <a href={`/products/${relProd.slug}`} className="aspect-[4/3] w-full bg-slate-50 relative block overflow-hidden group">
                      <img src={relProd.images[0]} alt={relProd.name} className="w-full h-full object-cover group-hover:scale-103 transition duration-200" />
                      <span className="absolute top-2.5 left-2.5 bg-slate-900/70 text-white font-extrabold text-[8px] px-2 py-0.5 rounded uppercase tracking-wider">
                        {relProd.brandName}
                      </span>
                    </a>
                    
                    <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-0.5">
                        <h4 className="font-extrabold text-xs text-slate-800 line-clamp-1">
                          <a href={`/products/${relProd.slug}`} className="hover:text-[#007e6f] transition">
                            {relProd.name}
                          </a>
                        </h4>
                        <span className="text-[8px] text-slate-400 font-bold block uppercase">Seller: {relProd.vendorName}</span>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                        <span className="font-black text-xs text-slate-800">₹{parseFloat(relProd.price).toLocaleString()}</span>
                        <a 
                          href={`/products/${relProd.slug}`}
                          className="px-2.5 py-1.5 bg-[#007e6f] hover:bg-[#006357] text-[9px] text-white font-black rounded uppercase transition flex items-center gap-0.5"
                        >
                          View Details
                          <ChevronRight size={10} />
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

      </main>

      {/* CUSTOMER LOGIN MODAL */}
      {isAuthModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150 font-sans">
          <div className="bg-white border border-slate-200/80 shadow-2xl rounded-md w-full max-w-[420px] overflow-hidden animate-in scale-in duration-200 flex flex-col relative">
            <button 
              onClick={() => setIsAuthModalOpen(false)}
              className="absolute right-3 top-3 text-slate-400 hover:text-slate-700 transition cursor-pointer"
            >
              <X size={18} />
            </button>

            <div className="p-6">
              <h3 className="text-base font-black text-slate-800 uppercase tracking-wider mb-1.5">
                {authMode === "login" ? "Sign In to MultiMarket" : "Create MultiMarket Account"}
              </h3>
              <p className="text-[11px] text-slate-400 font-semibold mb-4 leading-normal">
                Access your user panel, manage repeat shopping checkouts, and track package deliveries.
              </p>

              {authError && (
                <div className="mb-4 p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded text-xs font-semibold flex items-center gap-1.5">
                  <X size={14} className="flex-shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              {authSuccess && (
                <div className="mb-4 p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded text-xs font-semibold flex items-center gap-1.5">
                  <Check size={14} className="flex-shrink-0 animate-bounce" />
                  <span>{authSuccess}</span>
                </div>
              )}

              {authMode === "login" ? (
                <form onSubmit={async (e) => {
                  e.preventDefault();
                  setAuthError(null);
                  setAuthSuccess(null);
                  if (!loginEmail || !loginPassword) {
                    setAuthError("Email and Password required.");
                    return;
                  }
                  const fd = new FormData();
                  fd.append("email", loginEmail.trim());
                  fd.append("password", loginPassword);
                  const res = await userLogin(null, fd);
                  if (res?.error) {
                    setAuthError(res.error);
                  } else {
                    setAuthSuccess("Logged in successfully! Reloading...");
                    setTimeout(() => window.location.reload(), 1000);
                  }
                }} className="space-y-3.5">
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Email Address</label>
                    <input 
                      type="email" 
                      required
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="Enter registered email..." 
                      className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded p-2.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Password</label>
                    <input 
                      type="password" 
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••" 
                      className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded p-2.5 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#007e6f] hover:bg-[#006357] text-white text-xs font-black rounded uppercase tracking-wider cursor-pointer shadow transition"
                  >
                    Sign In Account
                  </button>

                  <div className="pt-2 text-center">
                    <span className="text-[11px] text-slate-400">
                      Don't have an account yet?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setAuthError(null);
                          setAuthSuccess(null);
                          setAuthMode("register");
                        }}
                        className="text-[#007e6f] font-bold hover:underline cursor-pointer"
                      >
                        Sign Up Here
                      </button>
                    </span>
                  </div>
                </form>
              ) : (
                <form onSubmit={async (e) => {
                  e.preventDefault();
                  setAuthError(null);
                  setAuthSuccess(null);
                  if (!regName || !regPassword || !regOtp) {
                    setAuthError("Please fill in OTP code, name, and password.");
                    return;
                  }
                  const fd = new FormData();
                  fd.append("name", regName.trim());
                  fd.append("email", regEmail.trim());
                  fd.append("phone", regPhone.trim());
                  fd.append("password", regPassword);
                  fd.append("otp", regOtp.trim());
                  const res = await userRegister(null, fd);
                  if (res?.error) {
                    setAuthError(res.error);
                  } else {
                    setAuthSuccess("Account registered! Logging in...");
                    setTimeout(() => window.location.reload(), 1200);
                  }
                }} className="space-y-3.5">
                  {regStep === 1 ? (
                    <div className="space-y-3.5">
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Email Address</label>
                        <input 
                          type="email" 
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="your-name@domain.com" 
                          className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded p-2.5 outline-none focus:border-[#007e6f] transition"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Phone number</label>
                        <input 
                          type="text" 
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="e.g. +91 9876543210" 
                          className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded p-2.5 outline-none focus:border-[#007e6f] transition"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!regEmail.includes("@")) {
                            setAuthError("Specify valid email.");
                            return;
                          }
                          setIsSendingOtp(true);
                          try {
                            const res = await sendOtp(regEmail);
                            if (res.error) setAuthError(res.error);
                            else {
                              setAuthSuccess("OTP sent successfully!");
                              setRegStep(2);
                            }
                          } catch (e) {
                            setAuthError("Failed to send OTP.");
                          } finally {
                            setIsSendingOtp(false);
                          }
                        }}
                        disabled={isSendingOtp}
                        className="w-full py-2.5 bg-[#007e6f] hover:bg-[#006357] text-white text-xs font-black rounded uppercase tracking-wider cursor-pointer shadow transition"
                      >
                        {isSendingOtp ? "Generating OTP..." : "Get OTP Code"}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Enter OTP Code</label>
                        <input 
                          type="text" 
                          required
                          value={regOtp}
                          onChange={(e) => setRegOtp(e.target.value)}
                          placeholder="e.g. 574281" 
                          className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded p-2.5 outline-none focus:border-indigo-500 font-mono tracking-widest text-center"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Full Name</label>
                        <input 
                          type="text" 
                          required
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="Enter your name..." 
                          className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded p-2.5 outline-none focus:border-indigo-500 transition"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Create Password</label>
                        <input 
                          type="password" 
                          required
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Choose password..." 
                          className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded p-2.5 outline-none focus:border-indigo-500 transition"
                        />
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded uppercase tracking-wider cursor-pointer shadow transition"
                      >
                        Confirm & Sign Up
                      </button>
                    </div>
                  )}

                  <div className="pt-2 text-center">
                    <span className="text-[11px] text-slate-400">
                      Already registered?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setAuthError(null);
                          setAuthSuccess(null);
                          setAuthMode("login");
                        }}
                        className="text-[#007e6f] font-bold hover:underline cursor-pointer"
                      >
                        Sign In Instead
                      </button>
                    </span>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. CART DRAWER */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex justify-end animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-[420px] h-full shadow-2xl flex flex-col justify-between animate-in slide-in-from-right duration-250">
            
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <ShoppingCart size={18} className="text-[#007e6f]" />
                <span className="font-extrabold text-sm text-slate-800 uppercase tracking-wider">Your Shopping Bag</span>
                <span className="bg-[#007e6f] text-white text-[9px] font-black px-2 py-0.5 rounded-full">{cart.reduce((sum, item) => sum + item.quantity, 0)} items</span>
              </div>
              <button onClick={() => setIsCartOpen(false)} className="text-slate-400 hover:text-slate-800 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cart.length > 0 ? (
                cart.map((item) => (
                  <div key={`${item.productId}-${item.variantSize}`} className="flex gap-3 bg-slate-50 border border-slate-150/40 p-3 rounded-lg relative">
                    <img src={item.image} alt={item.name} className="w-16 h-16 object-cover rounded border border-slate-200 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-extrabold text-xs text-slate-800 truncate">{item.name}</h4>
                      <span className="text-[9px] text-[#007e6f] font-bold block uppercase tracking-wider mt-0.5">Size: {item.variantSize}</span>
                      {item.vendorName && <span className="text-[8px] text-slate-400 font-bold block mt-0.5">Store: {item.vendorName}</span>}
                      
                      <div className="flex items-center justify-between mt-2.5">
                        <span className="font-extrabold text-xs text-slate-700">₹{item.price * item.quantity}</span>
                        <div className="flex items-center border border-slate-200 bg-white rounded-full h-6 px-1.5 text-[10px] font-black">
                          <button onClick={() => handleUpdateQuantity(item.productId, item.variantSize, -1)} className="w-4.5 h-4.5 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer">
                            <Minus size={8} />
                          </button>
                          <span className="w-4 text-center">{item.quantity}</span>
                          <button onClick={() => handleUpdateQuantity(item.productId, item.variantSize, 1)} className="w-4.5 h-4.5 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer">
                            <Plus size={8} />
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleUpdateQuantity(item.productId, item.variantSize, -item.quantity)}
                      className="absolute top-2 right-2 text-slate-300 hover:text-rose-600 transition cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-3.5">
                  <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 mx-auto">
                    <ShoppingCart size={22} />
                  </div>
                  <div>
                    <h5 className="font-extrabold text-slate-800 text-xs">Your bag is empty</h5>
                    <p className="text-slate-400 text-[10px] max-w-[200px] mx-auto mt-0.5">No products added. Start browsing items to fill it up.</p>
                  </div>
                  <button onClick={() => setIsCartOpen(false)} className="px-4 py-2 bg-[#007e6f] hover:bg-[#006357] text-white text-[10px] font-black rounded uppercase transition cursor-pointer">
                    Start Shopping
                  </button>
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 border-t border-slate-100 bg-slate-50 space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>Bag Subtotal:</span>
                  <span className="font-extrabold text-sm text-[#007e6f]">₹{cartTotal.toFixed(0)}</span>
                </div>
                
                <button
                  type="button"
                  onClick={() => { setIsCartOpen(false); router.push("/checkout"); }}
                  className="w-full py-3 bg-[#007e6f] hover:bg-[#006357] text-white text-xs font-black rounded uppercase tracking-wider shadow cursor-pointer transition flex items-center justify-center gap-1"
                >
                  Proceed to Checkout (₹{cartTotal.toFixed(0)})
                </button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* FOOTER */}
      <footer className="bg-slate-900 border-t border-slate-800 p-8 text-center text-slate-400 text-xs mt-12 select-none">
        <div className="max-w-[1600px] mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <span className="font-semibold text-slate-200">&copy; {new Date().getFullYear()} MultiMarket Multivendor Inc. All rights reserved.</span>
          <div className="flex gap-4">
            <a href="/admin" className="hover:text-white transition">Admin Portal</a>
            <a href="/vendor/login" className="hover:text-white transition">Seller Hub</a>
            <a href="#" className="hover:text-white transition">Privacy Policy</a>
            <a href="#" className="hover:text-white transition">Terms of Service</a>
          </div>
        </div>
      </footer>

    </div>
  );
}
