"use client";

import React, { useState, useMemo, useEffect, useRef, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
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
  Heart,
  Eye
} from "lucide-react";
import { userLogout, userLogin, userRegister, sendOtp } from "@/actions/auth";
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
  vendorId?: number;
  vendorName?: string;
}

interface ShopPageClientProps {
  categories: Category[];
  brands: Brand[];
  products: Product[];
  vendors: Vendor[];
  session: SessionUser | null;
}

interface VariantRow {
  size: string;
  sku: string;
  price: string;
  comparePrice: string;
  stock: string;
}

export default function ShopPageClient({
  categories,
  brands,
  products,
  vendors,
  session
}: ShopPageClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // ---------------------------------------------------------------------------
  // FILTER STATES
  // ---------------------------------------------------------------------------
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [selectedVendor, setSelectedVendor] = useState<string | null>(null);
  const [productType, setProductType] = useState<string | null>(null); // "General", "Food", "Electronics", "Fashion", "Digital", "Services"
  const [minPrice, setMinPrice] = useState<string>("");
  const [maxPrice, setMaxPrice] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("featured");
  const [onlyOffers, setOnlyOffers] = useState<boolean>(false);
  const [onlyFlashSale, setOnlyFlashSale] = useState<boolean>(false);
  const [onlyFeatured, setOnlyFeatured] = useState<boolean>(false);
  const [onlyTrending, setOnlyTrending] = useState<boolean>(false);
  const [onlyBestSeller, setOnlyBestSeller] = useState<boolean>(false);
  const [onlyNewArrival, setOnlyNewArrival] = useState<boolean>(false);

  // Layout/UI Focus
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isExploreCategoriesOpen, setIsExploreCategoriesOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Cart Storage
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);

  const cartItemCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);
  const [selectedDetailProduct, setSelectedDetailProduct] = useState<Product | null>(null);

  // Auth Modal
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

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const exploreContainerRef = useRef<HTMLDivElement>(null);
  const accountContainerRef = useRef<HTMLDivElement>(null);

  // ---------------------------------------------------------------------------
  // CART SYNC & EFFECTS
  // ---------------------------------------------------------------------------
  const searchParams = useSearchParams();

  useEffect(() => {
    const categoryParam = searchParams.get("category");
    const brandParam = searchParams.get("brand");
    const vendorParam = searchParams.get("vendor");
    const searchParam = searchParams.get("search");
    const typeParam = searchParams.get("type");
    const flashSaleParam = searchParams.get("flashSale") === "true";
    const offersParam = searchParams.get("offers") === "true";
    const sortByParam = searchParams.get("sortBy");
    const featuredParam = searchParams.get("featured") === "true";
    const trendingParam = searchParams.get("trending") === "true";
    const bestSellerParam = searchParams.get("bestSeller") === "true";
    const newArrivalParam = searchParams.get("newArrival") === "true";

    if (categoryParam) setSelectedCategory(categoryParam);
    if (brandParam) setSelectedBrand(brandParam);
    if (vendorParam) setSelectedVendor(vendorParam);
    if (searchParam) setSearchQuery(searchParam);
    if (typeParam) setProductType(typeParam);
    if (flashSaleParam) setOnlyFlashSale(true);
    if (offersParam) setOnlyOffers(true);
    if (sortByParam) setSortBy(sortByParam);
    if (featuredParam) setOnlyFeatured(true);
    if (trendingParam) setOnlyTrending(true);
    if (bestSellerParam) setOnlyBestSeller(true);
    if (newArrivalParam) setOnlyNewArrival(true);
  }, [searchParams]);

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

  const handleAddToCart = (product: Product, size: string, price: number) => {
    const existing = cart.find(
      (item) => item.productId === product.id && item.variantSize === size
    );
    if (existing) {
      const updated = cart.map((item) =>
        item.productId === product.id && item.variantSize === size
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
      saveCart(updated);
    } else {
      const newItem: CartItem = {
        productId: product.id,
        name: product.name,
        image: product.images[0],
        variantSize: size,
        price,
        quantity: 1,
        vendorName: product.vendorName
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

  // Click outside menu handlers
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

  // ---------------------------------------------------------------------------
  // FILTERING LOGIC
  // ---------------------------------------------------------------------------
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.description && p.description.toLowerCase().includes(q)) ||
          p.brandName.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          p.vendorName.toLowerCase().includes(q)
      );
    }

    // Category
    if (selectedCategory) {
      result = result.filter((p) => p.categoryName === selectedCategory);
    }

    // Brand
    if (selectedBrand) {
      result = result.filter((p) => p.brandName === selectedBrand);
    }

    // Vendor / Store
    if (selectedVendor) {
      result = result.filter((p) => p.vendorName === selectedVendor);
    }

    // Product Type (extracted from attributes JSON)
    if (productType) {
      result = result.filter((p) => {
        if (!p.attributes) return false;
        try {
          const attrs = JSON.parse(p.attributes);
          return attrs.productType && attrs.productType.toLowerCase() === productType.toLowerCase();
        } catch (e) {
          return false;
        }
      });
    }

    // Price filters
    if (minPrice !== "") {
      const minVal = parseFloat(minPrice);
      if (!isNaN(minVal)) {
        result = result.filter((p) => parseFloat(p.price) >= minVal);
      }
    }
    if (maxPrice !== "") {
      const maxVal = parseFloat(maxPrice);
      if (!isNaN(maxVal)) {
        result = result.filter((p) => parseFloat(p.price) <= maxVal);
      }
    }

    // Offers & deals only
    if (onlyOffers) {
      result = result.filter((p) => p.comparePrice !== null || p.offerText !== null || p.discountPct !== null);
    }

    // Flash sale only
    if (onlyFlashSale) {
      result = result.filter((p) => p.isFlashSale);
    }

    // Featured choice
    if (onlyFeatured) {
      result = result.filter((p) => p.isFeatured);
    }

    // Trending choice
    if (onlyTrending) {
      result = result.filter((p) => p.isTrending);
    }

    // Best seller choice
    if (onlyBestSeller) {
      result = result.filter((p) => p.isBestSeller);
    }

    // New arrival choice
    if (onlyNewArrival) {
      result = result.filter((p) => p.isNewArrival);
    }

    // -------------------------------------------------------------------------
    // SORTING LOGIC
    // -------------------------------------------------------------------------
    if (sortBy === "price-asc") {
      result.sort((a, b) => parseFloat(a.price) - parseFloat(b.price));
    } else if (sortBy === "price-desc") {
      result.sort((a, b) => parseFloat(b.price) - parseFloat(a.price));
    } else if (sortBy === "newest") {
      result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sortBy === "discount-desc") {
      result.sort((a, b) => {
        const discA = a.discountPct || 0;
        const discB = b.discountPct || 0;
        return discB - discA;
      });
    } else {
      // "featured" default sorting
      result.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
    }

    return result;
  }, [products, searchQuery, selectedCategory, selectedBrand, selectedVendor, productType, minPrice, maxPrice, sortBy, onlyOffers, onlyFlashSale, onlyFeatured, onlyTrending, onlyBestSeller, onlyNewArrival]);

  const handleClearAllFilters = () => {
    setSelectedCategory(null);
    setSelectedBrand(null);
    setSelectedVendor(null);
    setProductType(null);
    setMinPrice("");
    setMaxPrice("");
    setOnlyOffers(false);
    setOnlyFlashSale(false);
    setOnlyFeatured(false);
    setOnlyTrending(false);
    setOnlyBestSeller(false);
    setOnlyNewArrival(false);
    setSortBy("featured");
    setSearchQuery("");
  };

  const handleViewProductDetail = (prod: Product) => {
    router.push(`/products/${prod.slug}`);
  };

  // ---------------------------------------------------------------------------
  // AUTH FORM HANDLERS
  // ---------------------------------------------------------------------------
  const handleLogoutClick = async () => {
    await userLogout();
    window.location.reload();
  };

  const handleCustomerLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);

    if (!loginEmail || !loginPassword) {
      setAuthError("Please fill in email and password fields.");
      return;
    }

    startTransition(async () => {
      const fd = new FormData();
      fd.append("email", loginEmail.trim());
      fd.append("password", loginPassword);

      const res = await userLogin(null, fd);
      if (res?.error) {
        setAuthError(res.error);
      } else {
        setAuthSuccess("Authentication successful! Redirecting...");
        setTimeout(() => {
          setIsAuthModalOpen(false);
          window.location.reload();
        }, 1000);
      }
    });
  };

  const handleSendRegistrationOtp = async () => {
    if (!regEmail || !regEmail.includes("@")) {
      setAuthError("Please specify a valid email address.");
      return;
    }
    setAuthError(null);
    setAuthSuccess(null);
    setIsSendingOtp(true);

    try {
      const res = await sendOtp(regEmail.trim());
      if (res.error) {
        setAuthError(res.error);
      } else {
        setAuthSuccess(res.message || "OTP code sent successfully!");
        setRegStep(2);
      }
    } catch (err) {
      setAuthError("Failed to deliver registration code.");
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleCustomerRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);

    if (!regName || !regPassword || !regOtp) {
      setAuthError("Please fill in verification code, name, and password.");
      return;
    }

    startTransition(async () => {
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
        setAuthSuccess("Account created successfully! Logging you in...");
        setTimeout(() => {
          setIsAuthModalOpen(false);
          window.location.reload();
        }, 1200);
      }
    });
  };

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

      {/* 4. MAIN SHOPPING VIEW (SIDEBAR FILTERS + RESULTS GRID) */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-8 py-6 flex flex-col lg:flex-row gap-8">
        
        {/* Left Side: Desktop Sidebar Filters */}
        <aside className="hidden lg:block w-64 flex-shrink-0 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="font-extrabold text-sm text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <Filter size={14} className="text-[#007e6f]" />
                Filters
              </span>
              <button 
                onClick={handleClearAllFilters} 
                className="text-[10px] font-bold text-rose-600 hover:underline"
              >
                Clear All
              </button>
            </div>

            {/* Product Type Filter */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Product Category Type</label>
              <select
                value={productType || ""}
                onChange={(e) => setProductType(e.target.value || null)}
                className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded p-2 outline-none focus:border-[#007e6f] font-semibold cursor-pointer"
              >
                <option value="">All Category Types</option>
                <option value="General">General / Physical</option>
                <option value="Food">Food & Beverages</option>
                <option value="Electronics">Electronics</option>
                <option value="Fashion">Fashion & Apparel</option>
                <option value="Digital">Digital Goods</option>
                <option value="Services">Services / Bookings</option>
              </select>
            </div>

            {/* Categories checklist */}
            <div className="space-y-2.5">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Categories</label>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 scrollbar-thin">
                {categories.filter(c => !c.parentName).map((cat) => (
                  <label key={cat.id} className="flex items-center gap-2 text-xs font-semibold text-slate-655 hover:text-[#007e6f] transition cursor-pointer select-none">
                    <input 
                      type="radio" 
                      name="shopCategory"
                      checked={selectedCategory === cat.name}
                      onChange={() => setSelectedCategory(selectedCategory === cat.name ? null : cat.name)}
                      className="rounded-full text-[#007e6f] focus:ring-[#007e6f]"
                    />
                    <span>{cat.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Brands checklist */}
            <div className="space-y-2.5">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Brands</label>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 scrollbar-thin">
                {brands.map((b) => (
                  <label key={b.id} className="flex items-center gap-2 text-xs font-semibold text-slate-655 hover:text-[#007e6f] transition cursor-pointer select-none">
                    <input 
                      type="radio" 
                      name="shopBrand"
                      checked={selectedBrand === b.name}
                      onChange={() => setSelectedBrand(selectedBrand === b.name ? null : b.name)}
                      className="rounded-full text-[#007e6f] focus:ring-[#007e6f]"
                    />
                    <span>{b.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Price range inputs */}
            <div className="space-y-2.5">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Price Range (₹)</label>
              <div className="flex items-center gap-2">
                <input 
                  type="number" 
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  placeholder="Min" 
                  className="w-full text-xs text-slate-900 border border-slate-200 rounded p-1.5 outline-none focus:border-[#007e6f] text-center"
                />
                <span className="text-slate-400">-</span>
                <input 
                  type="number" 
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  placeholder="Max" 
                  className="w-full text-xs text-slate-900 border border-slate-200 rounded p-1.5 outline-none focus:border-[#007e6f] text-center"
                />
              </div>
            </div>

            {/* Sellers checklist */}
            <div className="space-y-2.5">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Stores / Sellers</label>
              <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 scrollbar-thin">
                {vendors.map((v) => (
                  <label key={v.id} className="flex items-center gap-2 text-xs font-semibold text-slate-655 hover:text-[#007e6f] transition cursor-pointer select-none">
                    <input 
                      type="radio" 
                      name="shopVendor"
                      checked={selectedVendor === v.storeName}
                      onChange={() => setSelectedVendor(selectedVendor === v.storeName ? null : v.storeName)}
                      className="rounded-full text-[#007e6f] focus:ring-[#007e6f]"
                    />
                    <span>{v.storeName}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Special Filters */}
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Promotional Offers & Badges</label>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-655 hover:text-[#007e6f] cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={onlyOffers}
                    onChange={(e) => setOnlyOffers(e.target.checked)}
                    className="rounded text-[#007e6f] focus:ring-[#007e6f]"
                  />
                  <span>Show Only Deals</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-655 hover:text-[#007e6f] cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={onlyFlashSale}
                    onChange={(e) => setOnlyFlashSale(e.target.checked)}
                    className="rounded text-[#007e6f] focus:ring-[#007e6f]"
                  />
                  <span>Flash Sale Items</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-655 hover:text-[#007e6f] cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={onlyFeatured}
                    onChange={(e) => setOnlyFeatured(e.target.checked)}
                    className="rounded text-[#007e6f] focus:ring-[#007e6f]"
                  />
                  <span>Featured Choices</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-655 hover:text-[#007e6f] cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={onlyTrending}
                    onChange={(e) => setOnlyTrending(e.target.checked)}
                    className="rounded text-[#007e6f] focus:ring-[#007e6f]"
                  />
                  <span>Trending Products</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-655 hover:text-[#007e6f] cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={onlyBestSeller}
                    onChange={(e) => setOnlyBestSeller(e.target.checked)}
                    className="rounded text-[#007e6f] focus:ring-[#007e6f]"
                  />
                  <span>No. 1 Best Sellers</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-655 hover:text-[#007e6f] cursor-pointer select-none">
                  <input 
                    type="checkbox" 
                    checked={onlyNewArrival}
                    onChange={(e) => setOnlyNewArrival(e.target.checked)}
                    className="rounded text-[#007e6f] focus:ring-[#007e6f]"
                  />
                  <span>New Arrivals</span>
                </label>
              </div>
            </div>

          </div>
        </aside>

        {/* Right Side: Filters Top Bar + Products Grid */}
        <section className="flex-1 space-y-6">
          
          {/* Mobile Filter Toggles & Sorting Controls */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button 
                onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)}
                className="lg:hidden flex items-center justify-center gap-1.5 px-3 py-2 border border-slate-200 rounded-md text-xs font-bold text-slate-600 hover:bg-slate-50 transition w-full"
              >
                <SlidersHorizontal size={14} />
                Filters
              </button>
              <div className="text-xs text-slate-500 font-bold hidden sm:block">
                Showing <span className="text-[#007e6f] font-extrabold">{filteredProducts.length}</span> items
              </div>
            </div>

            {/* Sorting controls */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <span className="text-xs text-slate-400 font-bold uppercase tracking-wider whitespace-nowrap">Sort By</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full sm:w-48 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded p-2 outline-none focus:border-[#007e6f] font-bold cursor-pointer"
              >
                <option value="featured">Best Matches ⭐</option>
                <option value="price-asc">Price: Low to High 📈</option>
                <option value="price-desc">Price: High to Low 📉</option>
                <option value="newest">Fresh Arrivals 🆕</option>
                <option value="discount-desc">Biggest Discounts ⚡</option>
              </select>
            </div>
          </div>

          {/* Active Filter Tags */}
          {(selectedCategory || selectedBrand || selectedVendor || productType || minPrice || maxPrice || onlyOffers || onlyFlashSale || onlyFeatured || onlyTrending || onlyBestSeller || searchQuery) && (
            <div className="flex flex-wrap items-center gap-2 bg-indigo-50/20 border border-indigo-100/30 p-3 rounded-lg">
              <span className="text-[10px] font-black uppercase text-indigo-700 tracking-wider mr-1">Active Views:</span>
              
              {searchQuery && (
                <span className="inline-flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1 rounded text-xs font-semibold text-slate-655 shadow-sm">
                  Search: "{searchQuery}"
                  <button onClick={() => setSearchQuery("")} className="hover:text-rose-650 ml-0.5"><X size={11} /></button>
                </span>
              )}
              {productType && (
                <span className="inline-flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1 rounded text-xs font-semibold text-slate-655 shadow-sm">
                  Type: {productType}
                  <button onClick={() => setProductType(null)} className="hover:text-rose-650 ml-0.5"><X size={11} /></button>
                </span>
              )}
              {selectedCategory && (
                <span className="inline-flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1 rounded text-xs font-semibold text-slate-655 shadow-sm">
                  Category: {selectedCategory}
                  <button onClick={() => setSelectedCategory(null)} className="hover:text-rose-650 ml-0.5"><X size={11} /></button>
                </span>
              )}
              {selectedBrand && (
                <span className="inline-flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1 rounded text-xs font-semibold text-slate-655 shadow-sm">
                  Brand: {selectedBrand}
                  <button onClick={() => setSelectedBrand(null)} className="hover:text-rose-650 ml-0.5"><X size={11} /></button>
                </span>
              )}
              {selectedVendor && (
                <span className="inline-flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1 rounded text-xs font-semibold text-slate-655 shadow-sm">
                  Store: {selectedVendor}
                  <button onClick={() => setSelectedVendor(null)} className="hover:text-rose-650 ml-0.5"><X size={11} /></button>
                </span>
              )}
              {(minPrice || maxPrice) && (
                <span className="inline-flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1 rounded text-xs font-semibold text-slate-655 shadow-sm">
                  ₹{minPrice || "0"} - ₹{maxPrice || "Any"}
                  <button onClick={() => { setMinPrice(""); setMaxPrice(""); }} className="hover:text-rose-650 ml-0.5"><X size={11} /></button>
                </span>
              )}
              {onlyOffers && (
                <span className="inline-flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1 rounded text-xs font-semibold text-slate-655 shadow-sm">
                  Offers Only
                  <button onClick={() => setOnlyOffers(false)} className="hover:text-rose-650 ml-0.5"><X size={11} /></button>
                </span>
              )}
              {onlyFlashSale && (
                <span className="inline-flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1 rounded text-xs font-semibold text-slate-655 shadow-sm">
                  Flash Sales Only
                  <button onClick={() => setOnlyFlashSale(false)} className="hover:text-rose-650 ml-0.5"><X size={11} /></button>
                </span>
              )}
              {onlyFeatured && (
                <span className="inline-flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1 rounded text-xs font-semibold text-slate-655 shadow-sm">
                  Featured Only
                  <button onClick={() => setOnlyFeatured(false)} className="hover:text-rose-650 ml-0.5"><X size={11} /></button>
                </span>
              )}
              {onlyTrending && (
                <span className="inline-flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1 rounded text-xs font-semibold text-slate-655 shadow-sm">
                  Trending Only
                  <button onClick={() => setOnlyTrending(false)} className="hover:text-rose-650 ml-0.5"><X size={11} /></button>
                </span>
              )}
              {onlyBestSeller && (
                <span className="inline-flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1 rounded text-xs font-semibold text-slate-655 shadow-sm">
                  Best Sellers Only
                  <button onClick={() => setOnlyBestSeller(false)} className="hover:text-rose-650 ml-0.5"><X size={11} /></button>
                </span>
              )}
              {onlyNewArrival && (
                <span className="inline-flex items-center gap-1 bg-white border border-slate-200 px-2.5 py-1 rounded text-xs font-semibold text-slate-655 shadow-sm">
                  New Arrivals Only
                  <button onClick={() => setOnlyNewArrival(false)} className="hover:text-rose-650 ml-0.5"><X size={11} /></button>
                </span>
              )}
            </div>
          )}

          {/* Catalog Products Grid results */}
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {filteredProducts.map((p) => {
                let attrList: { label: string; value: string }[] = [];
                if (p.attributes) {
                  try {
                    const specs = JSON.parse(p.attributes);
                    Object.keys(specs).forEach((k) => specs[k] && attrList.push({ label: k, value: specs[k] }));
                  } catch (e) {}
                }

                let parsedVariants: VariantRow[] = [];
                if (p.variants) {
                  try {
                    parsedVariants = JSON.parse(p.variants);
                  } catch (e) {}
                }

                return (
                  <ProductCard 
                    key={p.id}
                    product={p}
                    attrs={attrList.slice(0, 2)}
                    variants={parsedVariants}
                    onAdd={handleAddToCart}
                    cart={cart}
                    onQtyChange={handleUpdateQuantity}
                    onViewDetail={handleViewProductDetail}
                    onQuickView={setSelectedDetailProduct}
                    wishlistIds={wishlistIds}
                    onToggleWishlist={handleToggleWishlist}
                  />
                );
              })}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center shadow-sm max-w-lg mx-auto space-y-4">
              <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
                <Search size={28} />
              </div>
              <div className="space-y-1">
                <h3 className="font-extrabold text-slate-800 text-base">No Products Found</h3>
                <p className="text-slate-400 text-xs leading-relaxed max-w-sm mx-auto">We couldn't find any products matching your specific filter combinations. Try resetting filters to browse full catalog.</p>
              </div>
              <button 
                onClick={handleClearAllFilters}
                className="px-5 py-2.5 bg-[#007e6f] hover:bg-[#006357] text-white text-xs font-black rounded uppercase tracking-wider transition cursor-pointer shadow"
              >
                Reset All Filters
              </button>
            </div>
          )}

        </section>
      </main>

      {/* MOBILE COLLAPSIBLE FILTER DRAWER MODULE */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex justify-end animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-[320px] h-full p-5 flex flex-col justify-between shadow-2xl animate-in slide-in-from-right duration-200">
            <div className="space-y-6 overflow-y-auto pb-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <span className="font-extrabold text-sm text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                  <Filter size={14} className="text-[#007e6f]" />
                  Sidebar Filters
                </span>
                <button 
                  onClick={() => setMobileFiltersOpen(false)}
                  className="text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Product Type Filter */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Product Category Type</label>
                <select
                  value={productType || ""}
                  onChange={(e) => setProductType(e.target.value || null)}
                  className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded p-2 outline-none focus:border-[#007e6f] font-semibold cursor-pointer"
                >
                  <option value="">All Category Types</option>
                  <option value="General">General / Physical</option>
                  <option value="Food">Food & Beverages</option>
                  <option value="Electronics">Electronics</option>
                  <option value="Fashion">Fashion & Apparel</option>
                  <option value="Digital">Digital Goods</option>
                  <option value="Services">Services / Bookings</option>
                </select>
              </div>

              {/* Categories */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Categories</label>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 scrollbar-thin">
                  {categories.filter(c => !c.parentName).map((cat) => (
                    <label key={cat.id} className="flex items-center gap-2 text-xs font-semibold text-slate-655 hover:text-[#007e6f] cursor-pointer">
                      <input 
                        type="radio" 
                        name="mobCategory"
                        checked={selectedCategory === cat.name}
                        onChange={() => setSelectedCategory(selectedCategory === cat.name ? null : cat.name)}
                        className="rounded-full text-[#007e6f]"
                      />
                      <span>{cat.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Brands */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Brands</label>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 scrollbar-thin">
                  {brands.map((b) => (
                    <label key={b.id} className="flex items-center gap-2 text-xs font-semibold text-slate-655 hover:text-[#007e6f] cursor-pointer">
                      <input 
                        type="radio" 
                        name="mobBrand"
                        checked={selectedBrand === b.name}
                        onChange={() => setSelectedBrand(selectedBrand === b.name ? null : b.name)}
                        className="rounded-full text-[#007e6f]"
                      />
                      <span>{b.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Price range */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Price Range (₹)</label>
                <div className="flex items-center gap-2">
                  <input 
                    type="number" 
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="Min" 
                    className="w-full text-xs text-slate-900 border border-slate-200 rounded p-1.5 outline-none"
                  />
                  <input 
                    type="number" 
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="Max" 
                    className="w-full text-xs text-slate-900 border border-slate-200 rounded p-1.5 outline-none"
                  />
                </div>
              </div>

              {/* Sellers */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-wider block">Stores / Sellers</label>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1 scrollbar-thin">
                  {vendors.map((v) => (
                    <label key={v.id} className="flex items-center gap-2 text-xs font-semibold text-slate-655 hover:text-[#007e6f] cursor-pointer">
                      <input 
                        type="radio" 
                        name="mobVendor"
                        checked={selectedVendor === v.storeName}
                        onChange={() => setSelectedVendor(selectedVendor === v.storeName ? null : v.storeName)}
                        className="rounded-full text-[#007e6f]"
                      />
                      <span>{v.storeName}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Offers */}
              <div className="space-y-2 pt-3 border-t border-slate-100">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-655 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={onlyOffers}
                    onChange={(e) => setOnlyOffers(e.target.checked)}
                    className="rounded text-[#007e6f]"
                  />
                  <span>Show Only Deals</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-655 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={onlyFlashSale}
                    onChange={(e) => setOnlyFlashSale(e.target.checked)}
                    className="rounded text-[#007e6f]"
                  />
                  <span>Flash Sale Items</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-655 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={onlyFeatured}
                    onChange={(e) => setOnlyFeatured(e.target.checked)}
                    className="rounded text-[#007e6f]"
                  />
                  <span>Featured Choices</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-655 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={onlyTrending}
                    onChange={(e) => setOnlyTrending(e.target.checked)}
                    className="rounded text-[#007e6f]"
                  />
                  <span>Trending Products</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-655 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={onlyBestSeller}
                    onChange={(e) => setOnlyBestSeller(e.target.checked)}
                    className="rounded text-[#007e6f]"
                  />
                  <span>No. 1 Best Sellers</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-655 cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={onlyNewArrival}
                    onChange={(e) => setOnlyNewArrival(e.target.checked)}
                    className="rounded text-[#007e6f]"
                  />
                  <span>New Arrivals</span>
                </label>
              </div>

            </div>

            <button
              onClick={() => setMobileFiltersOpen(false)}
              className="w-full py-3 bg-[#007e6f] hover:bg-[#006357] text-white text-xs font-black rounded uppercase tracking-wider transition"
            >
              Apply Filter Views
            </button>
          </div>
        </div>
      )}

      {/* 5. SHOP DETAILS POPUP MODAL */}
      {selectedDetailProduct && (() => {
        const p = selectedDetailProduct;
        let attrList: { label: string; value: string }[] = [];
        let dietaryTag = "";
        let cookingTime = "";
        let spiceLevel = "";
        if (p.attributes) {
          try {
            const specs = JSON.parse(p.attributes);
            Object.keys(specs).forEach((k) => {
              if (specs[k]) {
                attrList.push({ label: k, value: specs[k] });
                if (k.toLowerCase() === "dietarytag") dietaryTag = specs[k];
                if (k.toLowerCase() === "cookingtime") cookingTime = specs[k];
                if (k.toLowerCase() === "spicelevel") spiceLevel = specs[k];
              }
            });
          } catch (e) {}
        }

        let parsedVariants: VariantRow[] = [];
        if (p.variants) {
          try {
            parsedVariants = JSON.parse(p.variants);
          } catch (e) {}
        }

        return (
          <ProductDetailModal 
            product={p}
            dietaryTag={dietaryTag}
            cookingTime={cookingTime}
            spiceLevel={spiceLevel}
            variants={parsedVariants}
            attrs={attrList}
            onClose={() => setSelectedDetailProduct(null)}
            onAdd={handleAddToCart}
            cart={cart}
            onQtyChange={handleUpdateQuantity}
          />
        );
      })()}

      {/* PURE CUSTOMER SIGN IN & VERIFIED SIGN UP MODAL */}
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
                <form onSubmit={handleCustomerLoginSubmit} className="space-y-3.5">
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
                    disabled={isPending}
                    className="w-full py-2.5 bg-[#007e6f] hover:bg-[#006357] disabled:bg-slate-300 text-white text-xs font-black rounded uppercase tracking-wider cursor-pointer shadow transition"
                  >
                    {isPending ? "Authenticating..." : "Sign In Account"}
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
                <form onSubmit={handleCustomerRegisterSubmit} className="space-y-3.5">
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
                        <label className="text-[9px] font-black uppercase text-slate-400 tracking-wider">Phone number (Optional)</label>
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
                        onClick={handleSendRegistrationOtp}
                        disabled={isSendingOtp}
                        className="w-full py-2.5 bg-[#007e6f] hover:bg-[#006357] text-white text-xs font-black rounded uppercase tracking-wider cursor-pointer shadow transition"
                      >
                        {isSendingOtp ? "Generating OTP..." : "Get OTP Code"}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      <div className="p-3 bg-amber-50 border border-amber-100 text-amber-800 rounded text-[10px] font-bold">
                        OTP Code sent to: <strong>{regEmail}</strong>. Check your console log to retrieve it.
                      </div>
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
                        disabled={isPending}
                        className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black rounded uppercase tracking-wider cursor-pointer shadow transition"
                      >
                        {isPending ? "Creating Account..." : "Confirm & Sign Up"}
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

      {/* 6. CART SIDEBAR OVERLAY DRAWER */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex justify-end animate-in fade-in duration-150">
          <div className="bg-white w-full max-w-[420px] h-full shadow-2xl flex flex-col justify-between animate-in slide-in-from-right duration-250">
            
            {/* Cart Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <ShoppingCart size={18} className="text-[#007e6f]" />
                <span className="font-extrabold text-sm text-slate-800 uppercase tracking-wider">Your Shopping Bag</span>
                <span className="bg-[#007e6f] text-white text-[9px] font-black px-2 py-0.5 rounded-full">
                  {cart.reduce((sum, item) => sum + item.quantity, 0)} items
                </span>
              </div>
              <button 
                onClick={() => setIsCartOpen(false)}
                className="text-slate-400 hover:text-slate-800 transition cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Cart Body */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cart.length > 0 ? (
                cart.map((item, idx) => (
                  <div key={`${item.productId}-${item.variantSize}`} className="flex gap-3 bg-slate-50 border border-slate-150/40 p-3 rounded-lg relative">
                    <img 
                      src={item.image} 
                      alt={item.name} 
                      className="w-16 h-16 object-cover rounded border border-slate-200 flex-shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-extrabold text-xs text-slate-800 truncate">{item.name}</h4>
                      <span className="text-[9px] text-[#007e6f] font-bold block uppercase tracking-wider mt-0.5">
                        Size/Option: {item.variantSize}
                      </span>
                      {item.vendorName && (
                        <span className="text-[8px] text-slate-400 font-bold block mt-0.5">
                          Store: {item.vendorName}
                        </span>
                      )}
                      
                      <div className="flex items-center justify-between mt-2.5">
                        <span className="font-extrabold text-xs text-slate-700">₹{item.price * item.quantity}</span>
                        <div className="flex items-center border border-slate-200 bg-white rounded-full h-6 px-1.5 text-[10px] font-black">
                          <button
                            onClick={() => handleUpdateQuantity(item.productId, item.variantSize, -1)}
                            className="w-4.5 h-4.5 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                          >
                            <Minus size={8} />
                          </button>
                          <span className="w-4 text-center">{item.quantity}</span>
                          <button
                            onClick={() => handleUpdateQuantity(item.productId, item.variantSize, 1)}
                            className="w-4.5 h-4.5 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                          >
                            <Plus size={8} />
                          </button>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => handleUpdateQuantity(item.productId, item.variantSize, -item.quantity)}
                      className="absolute top-2 right-2 text-slate-300 hover:text-rose-600 transition cursor-pointer"
                      title="Remove product"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-3.5">
                  <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
                    <ShoppingCart size={22} />
                  </div>
                  <div>
                    <h5 className="font-extrabold text-slate-800 text-xs">Your bag is empty</h5>
                    <p className="text-slate-400 text-[10px] max-w-[200px] mx-auto mt-0.5">No products added. Start browsing items to fill it up.</p>
                  </div>
                  <button 
                    onClick={() => setIsCartOpen(false)}
                    className="px-4 py-2 bg-[#007e6f] hover:bg-[#006357] text-white text-[10px] font-black rounded uppercase transition cursor-pointer"
                  >
                    Start Shopping
                  </button>
                </div>
              )}
            </div>

            {/* Cart Footer */}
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
      <footer className="bg-slate-900 border-t border-slate-800 p-8 text-center text-slate-400 text-xs select-none mt-12">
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

// -----------------------------------------------------------------------------
// LOCAL PRODUCT CARD REPLICATED FROM HOMEPAGE
// -----------------------------------------------------------------------------
function ProductCard({
  product,
  attrs,
  variants,
  onAdd,
  cart,
  onQtyChange,
  onViewDetail,
  onQuickView,
  wishlistIds = [],
  onToggleWishlist
}: ProductCardProps) {
  const [selectedSize, setSelectedSize] = useState(variants.length > 0 ? variants[0].size : "Default");
  
  const currentPrice = useMemo(() => {
    if (variants.length > 0) {
      const match = variants.find(v => v.size === selectedSize);
      return match ? parseFloat(match.price) : parseFloat(product.price);
    }
    return parseFloat(product.price);
  }, [selectedSize, variants, product]);

  const currentComparePrice = useMemo(() => {
    if (variants.length > 0) {
      const match = variants.find(v => v.size === selectedSize);
      return match && match.comparePrice ? parseFloat(match.comparePrice) : product.comparePrice ? parseFloat(product.comparePrice) : null;
    }
    return product.comparePrice ? parseFloat(product.comparePrice) : null;
  }, [selectedSize, variants, product]);

  const cartMatch = useMemo(() => {
    return cart.find(
      (item) => item.productId === product.id && item.variantSize === selectedSize
    );
  }, [cart, product.id, selectedSize]);

  return (
    <div className="bg-white border border-slate-200/60 rounded-md overflow-hidden shadow-sm hover:shadow-md transition flex flex-col justify-between">
      <div 
        onClick={() => onViewDetail?.(product)}
        className="aspect-[4/3] w-full bg-slate-50 relative overflow-hidden group cursor-pointer"
      >
        <img 
          src={product.images[0]} 
          alt={product.name} 
          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
        />

        {/* Quick View Button on Hover */}
        <div className="absolute inset-0 bg-slate-950/20 opacity-0 group-hover:opacity-100 transition duration-300 flex items-center justify-center z-10">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onQuickView?.(product);
            }}
            className="bg-white text-slate-800 hover:bg-[#007e6f] hover:text-white transition-all duration-200 px-3.5 py-2 rounded-full font-bold text-xs shadow-md flex items-center gap-1.5 transform translate-y-2 group-hover:translate-y-0"
          >
            <Eye size={13} />
            Quick View
          </button>
        </div>
        
        {/* Badges overlay */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-1.5">
          <span className="bg-slate-900/75 backdrop-blur-sm text-white font-extrabold text-[8px] px-1.5 py-0.5 rounded uppercase tracking-wider w-fit">
            {product.categoryName}
          </span>
          {product.isFlashSale && (
            <span className="bg-rose-500 text-white font-extrabold text-[8px] px-1.5 py-0.5 rounded shadow-sm w-fit uppercase tracking-wider">
              Flash Deal ⚡
            </span>
          )}
        </div>

        {/* Heart Wishlist Trigger */}
        {onToggleWishlist && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product);
            }}
            className="absolute top-2.5 right-2.5 z-20 w-7 h-7 rounded-full bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center shadow-md transition cursor-pointer select-none"
            title="Add to Wishlist"
          >
            <Heart 
              size={13} 
              className={wishlistIds.includes(product.id) ? "fill-rose-500 text-rose-500" : ""} 
            />
          </button>
        )}

        {product.brandName !== "None" && (
          <span className="absolute top-11 right-2.5 bg-[#007e6f]/80 text-white font-extrabold text-[8px] px-1.5 py-0.5 rounded uppercase tracking-wider shadow-sm">
            {product.brandName}
          </span>
        )}
      </div>

      <div className="p-4 space-y-3.5 flex-1 flex flex-col justify-between">
        <div className="space-y-1">
          <span className="text-[9px] text-[#007e6f] font-extrabold uppercase tracking-wider block">
            Seller: {product.vendorName}
          </span>
          <h4 
            onClick={() => onViewDetail?.(product)}
            className="font-extrabold text-sm sm:text-base text-slate-800 line-clamp-1 leading-snug cursor-pointer hover:text-[#007e6f] transition"
          >
            {product.name}
          </h4>
          
          <p className="text-[11px] text-slate-400 line-clamp-1 leading-relaxed">
            {product.description || "No description details set for listing."}
          </p>

          {/* Options Variants Row */}
          {variants.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1.5">
              {variants.map((v) => (
                <button
                  key={v.size}
                  type="button"
                  onClick={() => setSelectedSize(v.size)}
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded transition border cursor-pointer ${
                    selectedSize === v.size
                      ? "bg-[#007e6f] border-[#007e6f] text-white font-extrabold"
                      : "border-slate-200 text-slate-550 hover:bg-slate-50"
                  }`}
                >
                  {v.size}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-black text-lg text-slate-800">₹{currentPrice.toLocaleString()}</span>
              {product.discountPct && (
                <span className="text-[9px] font-bold text-rose-600 bg-rose-50 px-1 py-0.5 rounded">
                  {product.discountPct}% OFF
                </span>
              )}
            </div>
            {currentComparePrice && (
              <span className="text-[11px] text-slate-400 line-through">₹{currentComparePrice.toLocaleString()}</span>
            )}
          </div>

          {cartMatch ? (
            <div className="flex items-center bg-[#007e6f] text-white rounded-full h-8 px-2 text-xs font-black">
              <button
                onClick={() => onQtyChange(product.id, selectedSize, -1)}
                className="w-5 h-5 rounded-full hover:bg-[#006357] flex items-center justify-center cursor-pointer"
              >
                <Minus size={10} />
              </button>
              <span className="w-5 text-center">{cartMatch.quantity}</span>
              <button
                onClick={() => onQtyChange(product.id, selectedSize, 1)}
                className="w-5 h-5 rounded-full hover:bg-[#006357] flex items-center justify-center cursor-pointer"
              >
                <Plus size={10} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => onAdd(product, selectedSize, currentPrice)}
              className="flex items-center justify-center gap-1 px-3.5 py-2 bg-[#007e6f] hover:bg-[#006357] text-white text-[10px] font-black rounded shadow-sm transition cursor-pointer uppercase"
            >
              <Plus size={12} />
              Add to Bag
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// -----------------------------------------------------------------------------
// LOCAL PRODUCT DETAIL MODAL REPLICATED FROM HOMEPAGE
// -----------------------------------------------------------------------------
interface ProductDetailModalProps {
  product: Product;
  dietaryTag?: string;
  cookingTime?: string;
  spiceLevel?: string;
  variants: VariantRow[];
  attrs: { label: string; value: string }[];
  onClose: () => void;
  onAdd: (product: Product, size: string, price: number) => void;
  cart: CartItem[];
  onQtyChange: (productId: number, size: string, delta: number) => void;
}

interface ProductCardProps {
  product: Product;
  attrs: { label: string; value: string }[];
  variants: VariantRow[];
  onAdd: (product: Product, size: string, price: number) => void;
  cart: CartItem[];
  onQtyChange: (productId: number, size: string, delta: number) => void;
  onViewDetail?: (product: Product) => void;
  onQuickView?: (product: Product) => void;
  wishlistIds?: number[];
  onToggleWishlist?: (product: Product) => void;
}

function ProductDetailModal({
  product,
  dietaryTag,
  cookingTime,
  spiceLevel,
  variants,
  attrs,
  onClose,
  onAdd,
  cart,
  onQtyChange
}: ProductDetailModalProps) {
  const [selectedSize, setSelectedSize] = useState(variants.length > 0 ? variants[0].size : "Default");

  const currentPrice = useMemo(() => {
    if (variants.length > 0) {
      const match = variants.find(v => v.size === selectedSize);
      return match ? parseFloat(match.price) : parseFloat(product.price);
    }
    return parseFloat(product.price);
  }, [selectedSize, variants, product]);

  const currentComparePrice = useMemo(() => {
    if (variants.length > 0) {
      const match = variants.find(v => v.size === selectedSize);
      return match && match.comparePrice ? parseFloat(match.comparePrice) : product.comparePrice ? parseFloat(product.comparePrice) : null;
    }
    return product.comparePrice ? parseFloat(product.comparePrice) : null;
  }, [selectedSize, variants, product]);

  const cartMatch = useMemo(() => {
    return cart.find(
      (item) => item.productId === product.id && item.variantSize === selectedSize
    );
  }, [cart, product.id, selectedSize]);

  const isFlashSaleActive = product.isFlashSale && product.flashSaleEnd;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150 font-sans">
      <div className="bg-white border border-slate-200 shadow-2xl rounded-lg w-full max-w-[760px] overflow-hidden animate-in scale-in duration-200 flex flex-col md:flex-row relative max-h-[90vh] md:max-h-none overflow-y-auto">
        
        {/* Close Button */}
        <button 
          type="button"
          onClick={onClose}
          className="absolute right-3.5 top-3.5 bg-white/80 hover:bg-white text-slate-500 hover:text-slate-800 p-1.5 rounded-full shadow border border-slate-100 transition cursor-pointer z-30 animate-pulse"
        >
          <X size={16} />
        </button>

        {/* Left Side: Product Image & Badges */}
        <div className="w-full md:w-1/2 bg-slate-50 relative min-h-[250px] md:min-h-none flex items-center justify-center overflow-hidden">
          <img 
            src={product.images[0]} 
            alt={product.name} 
            className="w-full h-full object-cover min-h-[250px] md:absolute md:inset-0"
          />
          
          <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
            <span className="bg-slate-900/75 backdrop-blur-sm text-white font-extrabold text-[9px] px-2 py-0.5 rounded uppercase tracking-wider w-fit">
              {product.categoryName}
            </span>
            {product.isFeatured && (
              <span className="bg-amber-500 text-white font-extrabold text-[9px] px-2 py-0.5 rounded w-fit uppercase tracking-wider shadow-sm">
                Featured ⭐
              </span>
            )}
            {product.isTrending && (
              <span className="bg-rose-500 text-white font-extrabold text-[9px] px-2 py-0.5 rounded w-fit uppercase tracking-wider shadow-sm">
                Trending 🔥
              </span>
            )}
          </div>
        </div>

        {/* Right Side: Details */}
        <div className="w-full md:w-1/2 p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center gap-1 text-[9px] text-[#007e6f] font-extrabold uppercase tracking-wider">
              <Store size={10} />
              <span>Store: {product.vendorName}</span>
            </div>

            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-black text-slate-800 leading-snug">
                {product.name}
              </h2>
              
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {dietaryTag && (
                  <span className={`text-[9px] font-extrabold px-2 py-0.5 rounded border flex items-center gap-1 ${
                    dietaryTag === "Veg" || dietaryTag === "Vegan"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                      : "bg-rose-50 border-rose-200 text-rose-700"
                  }`}>
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    {dietaryTag}
                  </span>
                )}
                {cookingTime && (
                  <span className="text-[9px] font-extrabold bg-blue-50 border border-blue-200 text-blue-700 px-2 py-0.5 rounded flex items-center gap-1">
                    <Clock size={9} />
                    {cookingTime}
                  </span>
                )}
              </div>
            </div>

            {isFlashSaleActive && (
              <div className="p-2 bg-rose-50 border border-rose-100 rounded space-y-0.5">
                <span className="text-rose-700 font-extrabold text-[9px] uppercase tracking-wider block">Flash Sale Active!</span>
                <p className="text-[9px] text-rose-600">
                  Ends on: <strong>{new Date(product.flashSaleEnd!).toLocaleString()}</strong>
                </p>
              </div>
            )}

            <div className="space-y-1">
              <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider block">Description</span>
              <p className="text-xs text-slate-600 leading-relaxed max-h-[80px] overflow-y-auto">
                {product.description || "No description details set for listing."}
              </p>
            </div>

            {/* Specs Table */}
            {attrs.length > 0 && attrs.filter(attr => !["dietarytag", "cookingtime", "spicelevel", "producttype"].includes(attr.label.toLowerCase())).length > 0 && (
              <div className="space-y-1">
                <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider block">Specifications</span>
                <div className="grid grid-cols-2 gap-1.5 text-xs max-h-[80px] overflow-y-auto">
                  {attrs.filter(attr => !["dietarytag", "cookingtime", "spicelevel", "producttype"].includes(attr.label.toLowerCase())).map((attr, idx) => (
                    <div key={idx} className="bg-slate-50 border border-slate-100 p-1.5 rounded">
                      <span className="text-[8px] font-bold text-slate-400 uppercase block leading-none">
                        {attr.label.replace(/([A-Z])/g, ' $1').trim()}
                      </span>
                      <span className="font-semibold text-slate-700 mt-0.5 block truncate">{attr.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Option Variant Selection */}
            {variants.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider block">Select Options</span>
                <div className="flex flex-wrap gap-1.5">
                  {variants.map((v) => (
                    <button
                      key={v.size}
                      type="button"
                      onClick={() => setSelectedSize(v.size)}
                      className={`text-[10px] font-bold px-2 py-1 rounded transition border cursor-pointer ${
                        selectedSize === v.size
                          ? "bg-[#007e6f] border-[#007e6f] text-white font-extrabold"
                          : "border-slate-200 text-slate-550 hover:bg-slate-50"
                      }`}
                    >
                      {v.size} (₹{v.price})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100">
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="font-black text-lg text-slate-800">₹{currentPrice.toLocaleString()}</span>
                {product.discountPct && (
                  <span className="text-[10px] font-black text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded shadow-sm">
                    {product.discountPct}% OFF
                  </span>
                )}
              </div>
              {currentComparePrice && (
                <span className="text-xs text-slate-400 line-through">₹{currentComparePrice.toLocaleString()}</span>
              )}
            </div>

            {cartMatch ? (
              <div className="flex items-center bg-[#007e6f] text-white rounded-full h-9 px-2 text-xs font-black">
                <button
                  onClick={() => onQtyChange(product.id, selectedSize, -1)}
                  className="w-6 h-6 rounded-full hover:bg-[#006357] flex items-center justify-center cursor-pointer"
                >
                  <Minus size={10} />
                </button>
                <span className="w-6 text-center">{cartMatch.quantity}</span>
                <button
                  onClick={() => onQtyChange(product.id, selectedSize, 1)}
                  className="w-6 h-6 rounded-full hover:bg-[#006357] flex items-center justify-center cursor-pointer"
                >
                  <Plus size={10} />
                </button>
              </div>
            ) : (
              <button
                onClick={() => onAdd(product, selectedSize, currentPrice)}
                className="flex items-center justify-center gap-1 px-4.5 py-2.5 bg-[#007e6f] hover:bg-[#006357] text-white text-xs font-black rounded shadow transition cursor-pointer uppercase"
              >
                <Plus size={13} />
                Add to Bag
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
