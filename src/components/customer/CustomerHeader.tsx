"use client";

import React, { useState, useMemo, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  Search, 
  User, 
  LogIn, 
  ChevronRight, 
  ChevronDown, 
  ShoppingBag, 
  Layers, 
  LogOut, 
  Store, 
  LayoutDashboard,
  Tag,
  Star,
  Zap,
  Flame,
  Sparkles,
  TrendingUp,
  Percent,
  Plus,
  Heart
} from "lucide-react";
import { userLogout } from "@/actions/auth";

interface CustomerHeaderProps {
  session: any;
  categories: any[];
  vendors: any[];
  products: any[];
  cartItemCount: number;
  cartSubtotal: number;
  onCartOpen: () => void;
  onLoginClick?: () => void;
  onRegisterClick?: () => void;
}

export default function CustomerHeader({
  session,
  categories,
  vendors,
  products,
  cartItemCount,
  cartSubtotal,
  onCartOpen,
  onLoginClick,
  onRegisterClick
}: CustomerHeaderProps) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isExploreCategoriesOpen, setIsExploreCategoriesOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [wishlistCount, setWishlistCount] = useState(0);

  useEffect(() => {
    const updateWishlistCount = () => {
      const saved = localStorage.getItem("gourmet_hub_wishlist");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            setWishlistCount(parsed.length);
          }
        } catch (e) {}
      } else {
        setWishlistCount(0);
      }
    };
    updateWishlistCount();

    window.addEventListener("storage", updateWishlistCount);
    window.addEventListener("wishlist-updated", updateWishlistCount);

    return () => {
      window.removeEventListener("storage", updateWishlistCount);
      window.removeEventListener("wishlist-updated", updateWishlistCount);
    };
  }, []);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const exploreContainerRef = useRef<HTMLDivElement>(null);
  const accountContainerRef = useRef<HTMLDivElement>(null);

  // Close menus on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchFocused(false);
      }
      if (exploreContainerRef.current && !exploreContainerRef.current.contains(event.target as Node)) {
        setIsExploreCategoriesOpen(false);
      }
      if (accountContainerRef.current && !accountContainerRef.current.contains(event.target as Node)) {
        setIsAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Logout Handler
  const handleLogout = async () => {
    await userLogout();
    window.location.reload();
  };

  // Categories Hierarchy
  const categoryHierarchy = useMemo(() => {
    const topLevels = categories.filter((c) => !c.parentId);
    return topLevels.map((top) => {
      const subs = categories.filter((c) => c.parentId === top.id);
      return {
        ...top,
        subCategories: subs
      };
    });
  }, [categories]);

  // Search Suggestions (Optimized & Premium UI)
  const searchSuggestions = useMemo(() => {
    if (!searchQuery.trim()) return { products: [], categories: [], vendors: [] };
    const query = searchQuery.toLowerCase();

    const matchedProducts = products
      .filter((p) => p.name.toLowerCase().includes(query))
      .slice(0, 4);

    const matchedCategories = categories
      .filter((c) => c.name.toLowerCase().includes(query))
      .slice(0, 3);

    const matchedVendors = vendors
      .filter((v) => v.storeName.toLowerCase().includes(query))
      .slice(0, 3);

    return {
      products: matchedProducts,
      categories: matchedCategories,
      vendors: matchedVendors
    };
  }, [searchQuery, products, categories, vendors]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/shop");
    }
    setIsSearchFocused(false);
  };

  return (
    <div className="w-full z-40 bg-white relative">
      {/* 1. TOP ANNOUNCEMENT BAR */}
      <div className="bg-[#005a4e] text-white text-[10px] sm:text-xs font-bold py-2.5 px-4 sm:px-8 flex flex-wrap items-center justify-between gap-2 shadow-inner select-none font-sans">
        <div className="flex items-center gap-1.5">
          <span className="bg-amber-450 text-slate-900 font-extrabold text-[8px] sm:text-[9px] px-2 py-0.5 rounded uppercase tracking-wider animate-bounce">Offer</span>
          <span>Free delivery on orders above ₹499! Shop premium groceries, clothes & spices.</span>
        </div>
        <div className="flex items-center gap-4.5 text-[9px] sm:text-[10px] text-white/95">
          <a href="/shop?offers=true" className="hover:text-amber-200 transition">Todays Deals</a>
          <span className="opacity-30">|</span>
          <a href="/vendor/register" className="hover:text-amber-200 transition">Sell On MultiMarket</a>
          <span className="opacity-30">|</span>
          <a href="/my-orders" className="hover:text-amber-200 transition">Track Orders</a>
        </div>
      </div>

      {/* 2. MAIN HEADER BAR */}
      <header className="bg-white border-b border-slate-100 shadow-sm z-30 px-4 sm:px-8 py-4 flex flex-col md:flex-row items-center justify-between gap-4 relative">
        
        {/* Left Logo */}
        <a href="/" className="flex items-center gap-2 flex-shrink-0">
          <div className="w-10 h-10 rounded-full bg-[#007e6f] text-white flex items-center justify-center shadow font-black text-xl tracking-tighter">
            M
          </div>
          <div className="leading-tight">
            <span className="font-black text-xl tracking-tight text-[#007e6f] block">MultiMarket</span>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mt-0.5">Enterprise Store</span>
          </div>
        </a>

        {/* Center Search Input */}
        <div ref={searchContainerRef} className="relative w-full md:max-w-xl 2xl:max-w-2xl z-50">
          <form 
            onSubmit={handleSearchSubmit}
            className="flex w-full overflow-hidden rounded-full border border-slate-300 focus-within:border-[#007e6f] focus-within:ring-1 focus-within:ring-[#007e6f] transition shadow-sm"
          >
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setIsSearchFocused(true)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for products, brands, categories or sellers..."
              className="flex-1 text-sm text-slate-800 bg-white pl-5 pr-10 py-2.5 outline-none placeholder-slate-400 font-medium"
            />
            <button type="submit" className="bg-[#007e6f] hover:bg-[#006357] text-white px-5 flex items-center justify-center transition cursor-pointer">
              <Search size={16} />
            </button>
          </form>

          {/* SUGGESTIONS BOX (Premium UI Design) */}
          {isSearchFocused && searchQuery.trim() !== "" && (
            <div className="absolute top-12.5 left-0 right-0 bg-white border border-slate-200 shadow-2xl rounded-xl overflow-hidden z-55 animate-in fade-in duration-100 flex flex-col text-left font-sans max-h-[460px] overflow-y-auto">
              
              {/* Category Matches */}
              {searchSuggestions.categories.length > 0 && (
                <div className="p-3.5 border-b border-slate-100/80 bg-slate-50/30">
                  <span className="text-[9px] font-black text-slate-450 uppercase tracking-widest block mb-2 flex items-center gap-1">
                    <Layers size={10} className="text-[#007e6f]" /> Matching Categories
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {searchSuggestions.categories.map((c) => (
                      <a
                        key={c.id}
                        href={`/shop?category=${encodeURIComponent(c.name)}`}
                        onClick={() => setIsSearchFocused(false)}
                        className="text-xs font-extrabold bg-[#007e6f]/5 text-[#007e6f] border border-[#007e6f]/15 px-3 py-1 rounded-full hover:bg-[#007e6f] hover:text-white transition flex items-center gap-1 cursor-pointer"
                      >
                        <Tag size={10} />
                        {c.name}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Sellers Matches */}
              {searchSuggestions.vendors.length > 0 && (
                <div className="p-3.5 border-b border-slate-100/80">
                  <span className="text-[9px] font-black text-slate-450 uppercase tracking-widest block mb-2 flex items-center gap-1">
                    <Store size={10} className="text-amber-600" /> Stores / Sellers
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {searchSuggestions.vendors.map((v) => (
                      <a
                        key={v.id}
                        href={`/shop?vendor=${encodeURIComponent(v.storeName)}`}
                        onClick={() => setIsSearchFocused(false)}
                        className="text-xs font-extrabold bg-amber-50 text-amber-700 border border-amber-200/60 px-3 py-1 rounded-full hover:bg-amber-500 hover:text-white transition flex items-center gap-1 cursor-pointer"
                      >
                        🏪 {v.storeName}
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Product Matches with Thumbnails */}
              {searchSuggestions.products.length > 0 && (
                <div className="p-3.5">
                  <span className="text-[9px] font-black text-slate-455 uppercase tracking-widest block mb-2 flex items-center gap-1">
                    <ShoppingBag size={10} className="text-indigo-600" /> Products Match
                  </span>
                  <div className="divide-y divide-slate-100">
                    {searchSuggestions.products.map((p) => {
                      const image = p.images && p.images[0] ? p.images[0] : "";
                      return (
                        <a
                          key={p.id}
                          href={`/products/${p.slug}`}
                          onClick={() => setIsSearchFocused(false)}
                          className="w-full text-left py-2 hover:bg-slate-50/50 transition flex items-center gap-3 cursor-pointer group"
                        >
                          <div className="w-10 h-10 rounded-md overflow-hidden bg-slate-100 border border-slate-200 flex-shrink-0">
                            <img src={image} alt={p.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-extrabold text-slate-800 truncate group-hover:text-[#007e6f] transition">
                              {p.name}
                            </div>
                            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block mt-0.5">{p.categoryName} · {p.vendorName}</span>
                          </div>
                          <span className="text-[#007e6f] font-black text-xs">₹{parseFloat(p.price).toLocaleString()}</span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Empty suggestions state */}
              {searchSuggestions.products.length === 0 && 
               searchSuggestions.categories.length === 0 && 
               searchSuggestions.vendors.length === 0 && (
                <div className="p-5 text-center text-slate-400 text-xs font-bold bg-slate-50/40">
                  No suggestions matching query. Press Enter to view catalog.
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right tools: Account & Cart */}
        <div className="flex items-center gap-6 flex-shrink-0 font-sans">
          
          {/* Account Dropdown */}
          <div 
            ref={accountContainerRef}
            className="relative"
            onMouseEnter={() => setIsAccountMenuOpen(true)}
            onMouseLeave={() => setIsAccountMenuOpen(false)}
          >
            <button
              onClick={() => setIsAccountMenuOpen(!isAccountMenuOpen)}
              className="flex items-center gap-2.5 text-left cursor-pointer select-none"
            >
              <div className="w-10 h-10 rounded-full bg-slate-100 hover:bg-[#007e6f]/10 text-slate-700 flex items-center justify-center transition">
                <User size={18} />
              </div>
              <div className="leading-tight hidden sm:block">
                <span className="text-[10px] text-slate-400 block font-medium uppercase tracking-wider">Account</span>
                <span className="text-xs font-extrabold text-slate-850 block flex items-center gap-0.5 uppercase tracking-wide">
                  {session ? session.name.split(" ")[0] : "log in"}
                  <ChevronDown size={10} className="text-slate-400" />
                </span>
              </div>
            </button>

            {isAccountMenuOpen && (
              <div className="absolute right-0 top-10.5 w-52 bg-white border border-slate-200 shadow-2xl rounded-lg overflow-hidden z-55 animate-in fade-in duration-100">
                {session ? (
                  <div className="p-1.5 space-y-0.5">
                    <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-100 mb-1.5">
                      <span className="font-extrabold text-xs text-slate-800 block truncate">{session.name}</span>
                      <span className="text-[9px] text-slate-400 block truncate mt-0.5">{session.email}</span>
                    </div>

                    {session.role === "ADMIN" && (
                      <a href="/admin" className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-655 hover:bg-slate-50 hover:text-indigo-650 rounded transition">
                        <LayoutDashboard size={14} />
                        Admin Console
                      </a>
                    )}
                    {session.role === "VENDOR" && (
                      <a href="/vendor/dashboard" className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-655 hover:bg-slate-50 hover:text-[#007e6f] rounded transition">
                        <Store size={14} />
                        Seller Dashboard
                      </a>
                    )}
                    <a href="/my-orders" className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-655 hover:bg-slate-50 hover:text-[#007e6f] rounded transition">
                      <ShoppingBag size={14} />
                      My Orders
                    </a>
                    <a href="/shop" className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-655 hover:bg-slate-50 hover:text-[#007e6f] rounded transition">
                      <ShoppingBag size={14} />
                      Explore Catalog
                    </a>
                    <div className="h-px bg-slate-100 my-1" />
                    <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded transition cursor-pointer text-left">
                      <LogOut size={14} />
                      Logout Account
                    </button>
                  </div>
                ) : (
                  <div className="p-1.5 space-y-0.5">
                    <button
                      onClick={() => {
                        if (onLoginClick) onLoginClick();
                        setIsAccountMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-bold text-slate-655 hover:bg-slate-50 hover:text-[#007e6f] rounded flex items-center gap-2 cursor-pointer"
                    >
                      <LogIn size={14} />
                      Login Account
                    </button>
                    <button
                      onClick={() => {
                        if (onRegisterClick) onRegisterClick();
                        setIsAccountMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-bold text-slate-655 hover:bg-slate-50 hover:text-[#007e6f] rounded flex items-center gap-2 cursor-pointer"
                    >
                      <User size={14} />
                      Register Account
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Wishlist Icon Link */}
          <a
            href="/wishlist"
            className="flex items-center gap-2.5 text-left cursor-pointer select-none"
          >
            <div className="w-10 h-10 rounded-full bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-700 flex items-center justify-center relative transition">
              <Heart size={18} />
              {wishlistCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-[9px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-md animate-pulse">
                  {wishlistCount}
                </span>
              )}
            </div>
            <div className="leading-tight hidden sm:block">
              <span className="text-[10px] text-slate-400 block font-medium uppercase tracking-wider">Saved</span>
              <span className="text-xs font-extrabold text-slate-800 block uppercase tracking-wide">Wishlist</span>
            </div>
          </a>

          <span className="h-6 w-px bg-slate-200 hidden sm:block" />

          {/* Cart Icon & Trigger */}
          <button
            onClick={onCartOpen}
            className="flex items-center gap-2.5 text-left cursor-pointer select-none"
          >
            <div className="w-10 h-10 rounded-full bg-slate-100 hover:bg-[#007e6f]/10 text-slate-700 flex items-center justify-center relative transition">
              <ShoppingBag size={18} />
              {cartItemCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-[9px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center shadow-md animate-pulse">
                  {cartItemCount}
                </span>
              )}
            </div>
            <div className="leading-tight hidden sm:block">
              <span className="text-[10px] text-slate-400 block font-medium uppercase tracking-wider">Cart</span>
              <span className="text-xs font-extrabold text-slate-800 block uppercase tracking-wide">₹{cartSubtotal.toLocaleString()}</span>
            </div>
          </button>

        </div>
      </header>

      {/* 3. NAVIGATION BAR */}
      <nav className="bg-[#007e6f] border-t border-white/5 shadow-sm px-4 sm:px-8 py-3 flex items-center justify-between z-20 relative">
        <div className="flex items-center gap-8">
          
          {/* Explore Dropdown */}
          <div 
            ref={exploreContainerRef}
            className="relative"
            onMouseEnter={() => setIsExploreCategoriesOpen(true)}
            onMouseLeave={() => setIsExploreCategoriesOpen(false)}
          >
            <button
              onClick={() => setIsExploreCategoriesOpen(!isExploreCategoriesOpen)}
              className="bg-[#006357] text-white flex items-center gap-2.5 px-5 py-2.5 rounded text-xs font-black tracking-wide uppercase transition cursor-pointer select-none"
            >
              <Layers size={13} />
              <span>Explore Categories</span>
              <ChevronDown size={13} className={`transition-transform duration-200 ${isExploreCategoriesOpen ? "transform rotate-180" : ""}`} />
            </button>

            {/* Sidebar list dropdown menu with Images / Icons */}
            {isExploreCategoriesOpen && (
              <div className="absolute top-10.5 left-0 w-64 bg-white border border-slate-200 shadow-2xl rounded-xl py-2.5 z-55 animate-in fade-in duration-100">
                {categoryHierarchy.map((top) => (
                  <div key={top.id} className="relative group/sub select-none">
                    <a
                      href={`/shop?category=${encodeURIComponent(top.name)}`}
                      onClick={() => setIsExploreCategoriesOpen(false)}
                      className="w-full text-left px-4 py-2 text-xs font-bold text-slate-655 hover:bg-slate-50 hover:text-[#007e6f] transition flex items-center justify-between cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="w-6 h-6 rounded-full overflow-hidden bg-slate-100 flex-shrink-0 flex items-center justify-center border border-slate-200/60">
                          {top.image ? (
                            <img src={top.image} alt={top.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-[9px] text-slate-400">📦</span>
                          )}
                        </div>
                        <span className="truncate">{top.name}</span>
                      </div>
                      {top.subCategories.length > 0 && <ChevronRight size={12} className="text-slate-400" />}
                    </a>

                    {/* Subcategories */}
                    {top.subCategories.length > 0 && (
                      <div className="absolute top-0 left-full ml-0.5 w-56 bg-white border border-slate-200 shadow-2xl rounded-xl py-2 hidden group-hover/sub:block animate-in fade-in duration-100">
                        {top.subCategories.map((sub: any) => (
                          <a
                            key={sub.id}
                            href={`/shop?category=${encodeURIComponent(sub.name)}`}
                            onClick={() => setIsExploreCategoriesOpen(false)}
                            className="w-full text-left px-4 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-50 hover:text-[#007e6f] transition flex items-center gap-2 cursor-pointer"
                          >
                            <div className="w-1.5 h-1.5 rounded-full bg-[#007e6f]/40" />
                            <span>{sub.name}</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Navigation Links with Filters applied */}
          <div className="hidden lg:flex items-center gap-6 text-white text-[10px] font-black tracking-wider uppercase select-none">
            <a href="/" className="hover:text-amber-300 transition flex items-center gap-0.5">Home</a>
            <a href="/shop?offers=true" className="hover:text-amber-300 transition flex items-center gap-0.5">
              <Percent size={11} /> Hot Deals
            </a>
            <a href="/shop?newArrival=true" className="hover:text-amber-300 transition flex items-center gap-0.5">
              <Sparkles size={11} className="text-amber-350" /> New Arrivals
            </a>
            <a href="/shop?flashSale=true" className="hover:text-amber-300 transition flex items-center gap-0.5">
              <Flame size={11} className="text-amber-450" /> Flash Sale
            </a>
            <a href="/shop?featured=true" className="hover:text-amber-300 transition flex items-center gap-0.5">
              <Star size={11} /> Featured
            </a>
            <a href="/shop?trending=true" className="hover:text-amber-300 transition flex items-center gap-0.5">
              <TrendingUp size={11} /> Trending
            </a>
            <a href="/shop?bestSeller=true" className="hover:text-amber-300 transition flex items-center gap-0.5">
              <Zap size={11} /> Best Sellers
            </a>
            <a href="/shop" className="hover:text-amber-300 transition">Catalog</a>
          </div>

        </div>

        {/* Sell with us link */}
        <div className="hidden sm:block">
          {!session ? (
            <a href="/vendor/register" className="text-xs font-black text-amber-300 hover:text-white transition uppercase tracking-wider flex items-center gap-1">
              Become a Seller <ChevronRight size={13} />
            </a>
          ) : session.role === "VENDOR" ? (
            <a href="/vendor/dashboard" className="text-xs font-black text-amber-300 hover:text-white transition uppercase tracking-wider flex items-center gap-1.5">
              🏪 Seller Panel <ChevronRight size={13} />
            </a>
          ) : null}
        </div>
      </nav>
    </div>
  );
}
