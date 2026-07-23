"use client";

import React, { useState, useMemo, useEffect, useTransition, useRef } from "react";
import { useRouter } from "next/navigation";
import { userLogout, userLogin, userRegister, sendOtp } from "@/actions/auth";
import CustomerHeader from "./CustomerHeader";
import { 
  ShoppingBag, 
  Search, 
  MapPin, 
  User, 
  LogIn, 
  ChevronRight, 
  ChevronLeft,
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
  Compass,
  Layers,
  LogOut,
  Mail,
  Lock,
  Phone,
  KeyRound,
  Store,
  Loader2,
  Globe,
  Tag,
  ShoppingBag as BagIcon,
  HelpCircle,
  Truck,
  CreditCard,
  RotateCcw,
  MessageSquare,
  Gift,
  Flame,
  Clock3,
  Zap,
  Trophy,
  Eye,
  Heart
} from "lucide-react";

interface Category {
  id: number;
  name: string;
  slug: string;
  image: string | null;
  parentId: number | null;
  parentName: string | null;
}

interface Brand {
  id: number;
  name: string;
  slug: string;
  image: string | null;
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
  categoryId: number;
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

interface CustomerHomepageProps {
  categories: Category[];
  brands: Brand[];
  products: Product[];
  vendors: Vendor[];
  session: SessionUser | null;
  initialBanners?: BannerOption[];
}

interface BannerOption {
  id: number;
  title: string | null;
  subtitle: string | null;
  image: string;
  link: string | null;
  isActive: boolean;
  type: string;
  bgGradient: string;
}

interface CartItem {
  productId: number;
  name: string;
  image: string;
  variantSize: string;
  price: number;
  quantity: number;
  vendorName: string;
}

export default function CustomerHomepage({
  categories,
  brands,
  products,
  vendors,
  session,
  initialBanners = []
}: CustomerHomepageProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedVendor, setSelectedVendor] = useState<string | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);

  // Focus and Hover states
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isExploreCategoriesOpen, setIsExploreCategoriesOpen] = useState(false);
  const [isAccountMenuOpen, setIsAccountMenuOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Cart Storage
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);

  // Product Detail Modal State
  const [selectedDetailProduct, setSelectedDetailProduct] = useState<Product | null>(null);
  const discountSliderRef = useRef<HTMLDivElement>(null);

  // Auth Modal
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [regStep, setRegStep] = useState<1 | 2>(1);

  // Form states
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginMode, setLoginMode] = useState<"phone" | "email">("phone");
  const [loginPhone, setLoginPhone] = useState("");
  const [loginOtp, setLoginOtp] = useState("");
  const [loginOtpSent, setLoginOtpSent] = useState(false);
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

  // Click outside listener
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

  // Generic Banners Fallback
  const fallbackBanners = [
    {
      title: "Discover Premium Brands & Sellers 🛍️",
      subtitle: "Explore high-quality products across all categories with express delivery networks.",
      image: "https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=1600&auto=format&fit=crop&q=80",
      link: "#"
    },
    {
      title: "Super Saver Deals Live Now ⚡",
      subtitle: "Get free delivery on orders above ₹499! Use coupon code: GOURMET50",
      image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1600&auto=format&fit=crop&q=80",
      link: "#"
    }
  ];

  const fallbackPromoBanners = [
    {
      id: -1,
      title: "Apparels Carnival",
      subtitle: "Min. 50% OFF on Clothes",
      image: "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=400&auto=format&fit=crop&q=80",
      link: "Fashion",
      isActive: true,
      type: "PROMO",
      bgGradient: "from-indigo-900 to-indigo-700"
    },
    {
      id: -2,
      title: "Super Tech Week",
      subtitle: "Up to 40% OFF on Gadgets",
      image: "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=400&auto=format&fit=crop&q=80",
      link: "Electronics",
      isActive: true,
      type: "PROMO",
      bgGradient: "from-[#007e6f] to-[#005a4e]"
    },
    {
      id: -3,
      title: "Organic Grocer",
      subtitle: "Flat ₹100 Cashback",
      image: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=400&auto=format&fit=crop&q=80",
      link: "Grocery",
      isActive: true,
      type: "PROMO",
      bgGradient: "from-amber-800 to-amber-700"
    }
  ];

  const banners = useMemo(() => {
    if (initialBanners && initialBanners.length > 0) {
      const filtered = initialBanners.filter(b => b.type === "HERO" || !b.type);
      if (filtered.length > 0) {
        return filtered.map(b => ({
          title: b.title,
          subtitle: b.subtitle,
          image: b.image,
          link: b.link
        }));
      }
    }
    return fallbackBanners;
  }, [initialBanners]);

  const promoBanners = useMemo(() => {
    if (initialBanners && initialBanners.length > 0) {
      const filtered = initialBanners.filter(b => b.type === "PROMO");
      if (filtered.length > 0) {
        return filtered;
      }
    }
    return fallbackPromoBanners;
  }, [initialBanners]);

  const [activeBanner, setActiveBanner] = useState(0);

  useEffect(() => {
    if (banners.length === 0) return;
    const timer = setInterval(() => {
      setActiveBanner((prev) => (prev >= banners.length - 1 ? 0 : prev + 1));
    }, 7000);
    return () => clearInterval(timer);
  }, [banners.length]);

  // Load Cart
  useEffect(() => {
    const local = localStorage.getItem("gourmet_hub_cart");
    if (local) {
      try {
        setCart(JSON.parse(local));
      } catch (e) {
        console.error("Cart load failed", e);
      }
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

  const cartItemCount = useMemo(() => cart.reduce((acc, item) => acc + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((acc, item) => acc + (item.price * item.quantity), 0), [cart]);
  const cartGst = cartSubtotal * 0.05;
  const deliveryFee = cartSubtotal > 499 || cartSubtotal === 0 ? 0 : 40;
  const cartTotal = cartSubtotal + cartGst + deliveryFee;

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

  // Search Suggestions Under Bar
  const searchSuggestions = useMemo(() => {
    if (!searchQuery.trim()) return { products: [], categories: [], vendors: [] };
    const query = searchQuery.toLowerCase();

    const matchedProducts = products.filter(p => p.name.toLowerCase().includes(query)).slice(0, 4);
    const matchedCategories = categories.filter(c => c.name.toLowerCase().includes(query)).slice(0, 3);
    const matchedVendors = vendors.filter(v => v.storeName.toLowerCase().includes(query)).slice(0, 3);

    return {
      products: matchedProducts,
      categories: matchedCategories,
      vendors: matchedVendors
    };
  }, [searchQuery, products, categories, vendors]);

  // Filter Products Catalog
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.categoryName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.vendorName.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesCategory =
        !selectedCategory || p.categoryName === selectedCategory;

      const matchesVendor =
        !selectedVendor || p.vendorName === selectedVendor;

      const matchesBrand =
        !selectedBrand || p.brandName === selectedBrand;

      return matchesSearch && matchesCategory && matchesVendor && matchesBrand;
    });
  }, [products, searchQuery, selectedCategory, selectedVendor, selectedBrand]);

  // DYNAMIC SECTION 1: TODAY'S HOT DISCOUNTS (Products where comparePrice > price)
  const discountProducts = useMemo(() => {
    return products
      .filter((p) => {
        const priceNum = parseFloat(p.price);
        const compareNum = p.comparePrice ? parseFloat(p.comparePrice) : 0;
        return compareNum > priceNum;
      })
      .slice(0, 4); // Limit to top 4 hot discount items
  }, [products]);

  // DYNAMIC SECTION 2: NEW ARRIVALS (Sorted by createdAt desc)
  const newArrivals = useMemo(() => {
    return [...products]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 4); // Top 4 fresh arrivals
  }, [products]);

  // DYNAMIC SECTION 3: FLASH SALE PRODUCTS
  const flashSaleProducts = useMemo(() => {
    return products.filter((p) => p.isFlashSale).slice(0, 4);
  }, [products]);

  // DYNAMIC SECTION 4: FEATURED PRODUCTS
  const featuredProducts = useMemo(() => {
    return products.filter((p) => p.isFeatured).slice(0, 4);
  }, [products]);

  // DYNAMIC SECTION 5: TRENDING PRODUCTS
  const trendingProducts = useMemo(() => {
    return products.filter((p) => p.isTrending).slice(0, 4);
  }, [products]);

  // DYNAMIC SECTION 6: BEST SELLER PRODUCTS
  const bestSellerProducts = useMemo(() => {
    return products.filter((p) => p.isBestSeller).slice(0, 4);
  }, [products]);

  // Dynamic Category Sections with active products
  const categoriesWithProducts = useMemo(() => {
    return categories.filter(cat => {
      const directProducts = products.filter(p => p.categoryId === cat.id);
      const subCategoryIds = categories.filter(c => c.parentId === cat.id).map(c => c.id);
      const subProducts = products.filter(p => subCategoryIds.includes(p.categoryId));
      const totalCount = directProducts.length + subProducts.length;
      return cat.parentId === null && totalCount > 0;
    });
  }, [categories, products]);

  const getProductsForCategory = (catId: number) => {
    const directProducts = products.filter(p => p.categoryId === catId);
    const subCategoryIds = categories.filter(c => c.parentId === catId).map(c => c.id);
    const subProducts = products.filter(p => subCategoryIds.includes(p.categoryId));
    return [...directProducts, ...subProducts];
  };

  const scrollLeft = (ref: React.RefObject<HTMLDivElement | null>) => {
    if (ref.current) {
      ref.current.scrollBy({ left: -320, behavior: "smooth" });
    }
  };

  const scrollRight = (ref: React.RefObject<HTMLDivElement | null>) => {
    if (ref.current) {
      ref.current.scrollBy({ left: 320, behavior: "smooth" });
    }
  };

  // Helper to count active products listed by a vendor
  const vendorProductCount = (vendorName: string) => {
    return products.filter(p => p.vendorName === vendorName).length;
  };

  // Handle click on banners
  const handleBannerClick = (e: React.MouseEvent, link: string | null) => {
    if (!link) return;
    if (link.startsWith("#product-")) {
      e.preventDefault();
      const pId = parseInt(link.replace("#product-", ""));
      if (!isNaN(pId)) {
        const matching = products.find(p => p.id === pId);
        if (matching) {
          router.push(`/products/${matching.slug}`);
        } else {
          router.push(`/products/${pId}`);
        }
      }
    } else if (!link.startsWith("#")) {
      e.preventDefault();
      router.push(`/shop?category=${encodeURIComponent(link)}`);
    }
  };

  const handleViewProductDetail = (prod: Product) => {
    router.push(`/products/${prod.slug}`);
  };

  const handleAddToCart = (product: Product, size: string, price: number) => {
    const existingIndex = cart.findIndex(
      (item) => item.productId === product.id && item.variantSize === size
    );

    const updated = [...cart];
    if (existingIndex > -1) {
      updated[existingIndex].quantity += 1;
    } else {
      updated.push({
        productId: product.id,
        name: product.name,
        image: product.images[0],
        variantSize: size,
        price: price,
        quantity: 1,
        vendorName: product.vendorName
      });
    }
    saveCart(updated);
    setIsCartOpen(true);
  };

  const handleUpdateQuantity = (productId: number, size: string, delta: number) => {
    const idx = cart.findIndex(
      (item) => item.productId === productId && item.variantSize === size
    );
    if (idx === -1) return;

    const updated = [...cart];
    const newQty = updated[idx].quantity + delta;

    if (newQty <= 0) {
      updated.splice(idx, 1);
    } else {
      updated[idx].quantity = newQty;
    }
    saveCart(updated);
  };

  const handleClientLogout = async () => {
    await userLogout();
    window.location.reload();
  };

  const handleCustomerLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);

    if (loginMode === "phone") {
      if (!loginPhone || !loginOtp) {
        setAuthError("Please enter your phone number and OTP.");
        return;
      }
      startTransition(async () => {
        const fd = new FormData();
        fd.append("phone", loginPhone.trim());
        fd.append("otp", loginOtp.trim());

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
    } else {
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
    }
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

      {/* 3. HERO SLIDER */}
      <section className="relative h-[250px] sm:h-[360px] w-full overflow-hidden bg-slate-900">
        {(() => {
          const banner = banners[activeBanner];
          const hasText = !!(banner?.title || banner?.subtitle);
          
          return (
            <>
              <div className="absolute inset-0">
                <img 
                  src={banner.image} 
                  alt="Hero Banner" 
                  className={`w-full h-full object-cover transition-all duration-750 ease-in-out scale-105 filter ${
                    hasText ? "brightness-[0.45]" : "brightness-100"
                  }`}
                />
              </div>

              {hasText ? (
                <>
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-transparent to-transparent" />
                  
                  <div className="absolute inset-0 flex flex-col justify-center px-8 sm:px-16 max-w-2xl text-white space-y-4 z-10 animate-in fade-in duration-350">
                    <div className="inline-flex items-center gap-1 bg-white/10 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-extrabold tracking-wider uppercase text-amber-300 w-fit">
                      <Sparkles size={11} className="animate-spin" />
                      Top Deal of the Week
                    </div>
                    {banner.title && (
                      <h2 className="text-2xl sm:text-4xl font-black tracking-tight leading-tight sm:leading-none">
                        {banner.title}
                      </h2>
                    )}
                    {banner.subtitle && (
                      <p className="text-slate-200 text-sm sm:text-base font-medium leading-relaxed">
                        {banner.subtitle}
                      </p>
                    )}
                    <a
                      href={banner.link || "/shop"}
                      onClick={(e) => handleBannerClick(e, banner.link)}
                      className="flex items-center gap-1.5 bg-[#007e6f] hover:bg-[#006357] text-white text-sm font-bold px-6 py-3 rounded-full transition w-fit shadow-md cursor-pointer mt-2"
                    >
                      Shop Catalog Now
                      <ArrowRight size={14} />
                    </a>
                  </div>
                </>
              ) : (
                <a
                  href={banner.link || "#"}
                  onClick={(e) => handleBannerClick(e, banner.link)}
                  className="absolute inset-0 z-10 cursor-pointer"
                  title="Click to view details"
                />
              )}
            </>
          );
        })()}

        <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 flex gap-1.5 z-15">
          {banners.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setActiveBanner(idx)}
              className={`w-2 h-2 rounded-full transition-all ${
                activeBanner === idx ? "bg-white w-4" : "bg-white/40 hover:bg-white"
              }`}
            />
          ))}
        </div>
      </section>

      {/* TRUST PROP VALS */}
      <section className="bg-white border-b border-slate-200/50 py-7">
        <div className="max-w-[1600px] mx-auto px-6 sm:px-8 grid grid-cols-2 md:grid-cols-4 gap-6">
          <div className="flex items-center gap-3.5 select-none">
            <div className="w-10 h-10 rounded-full bg-[#007e6f]/10 text-[#007e6f] flex items-center justify-center flex-shrink-0">
              <Truck size={18} />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-xs sm:text-sm text-slate-800 block">Fast Courier Shipping</span>
              <span className="text-[10px] sm:text-xs text-slate-400 block mt-0.5">Free delivery above ₹499</span>
            </div>
          </div>

          <div className="flex items-center gap-3.5 select-none">
            <div className="w-10 h-10 rounded-full bg-[#007e6f]/10 text-[#007e6f] flex items-center justify-center flex-shrink-0">
              <CreditCard size={18} />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-xs sm:text-sm text-slate-800 block">Protected Checkout</span>
              <span className="text-[10px] sm:text-xs text-slate-400 block mt-0.5">100% verified SSL portals</span>
            </div>
          </div>

          <div className="flex items-center gap-3.5 select-none">
            <div className="w-10 h-10 rounded-full bg-[#007e6f]/10 text-[#007e6f] flex items-center justify-center flex-shrink-0">
              <RotateCcw size={18} />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-xs sm:text-sm text-slate-800 block">Easy Claims Return</span>
              <span className="text-[10px] sm:text-xs text-slate-400 block mt-0.5">7-day replacement warranty</span>
            </div>
          </div>

          <div className="flex items-center gap-3.5 select-none">
            <div className="w-10 h-10 rounded-full bg-[#007e6f]/10 text-[#007e6f] flex items-center justify-center flex-shrink-0">
              <MessageSquare size={18} />
            </div>
            <div className="leading-tight">
              <span className="font-extrabold text-xs sm:text-sm text-slate-800 block">Active Portal Help</span>
              <span className="text-[10px] sm:text-xs text-slate-400 block mt-0.5">Full customer query tickets</span>
            </div>
          </div>
        </div>
      </section>

      {/* 4. SHOP BY CATEGORY */}
      <section className="px-6 sm:px-8 py-8 space-y-4 max-w-[1600px] w-full mx-auto">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-extrabold tracking-tight text-slate-800">Shop by Category</h3>
            <p className="text-slate-400 text-xs mt-0.5">Explore listed collections and item categories.</p>
          </div>
          
          {selectedCategory && (
            <button
              onClick={() => setSelectedCategory(null)}
              className="text-sm text-[#007e6f] hover:underline font-bold"
            >
              Clear Category Filter [✕]
            </button>
          )}
        </div>

        <div className="flex items-center gap-6 overflow-x-auto pb-4 scrollbar-hide">
          {categories.map((cat) => {
            const isSel = selectedCategory === cat.name;
            const img = cat.image || "https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=150&auto=format&fit=crop&q=80";
            return (
              <button
                key={cat.id}
                onClick={() => router.push("/shop?category=" + encodeURIComponent(cat.name))}
                className="flex flex-col items-center gap-2.5 group flex-shrink-0 cursor-pointer"
              >
                <div 
                  className={`w-20 h-20 sm:w-22 sm:h-22 rounded-full border overflow-hidden p-1 shadow-sm transition-all duration-200 ${
                    isSel 
                      ? "border-[#007e6f] bg-[#007e6f]/5 ring-4 ring-[#007e6f]/5" 
                      : "border-slate-100 bg-white group-hover:scale-105 group-hover:border-indigo-200"
                  }`}
                >
                  <img src={img} alt={cat.name} className="w-full h-full object-cover rounded-full" />
                </div>
                <span 
                  className={`text-xs sm:text-sm font-semibold tracking-tight transition ${
                    isSel ? "text-[#007e6f] font-extrabold" : "text-slate-655 group-hover:text-[#007e6f]"
                  }`}
                >
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* PROMO DISCOUNT CARDS GRID */}
      {promoBanners.length > 0 && (
        <section className="px-6 sm:px-8 py-4 max-w-[1600px] w-full mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          {promoBanners.slice(0, 3).map((b) => (
            <div 
              key={b.id} 
              className={`bg-gradient-to-br ${b.bgGradient} text-white rounded-md p-6 relative overflow-hidden group shadow-sm flex flex-col justify-between h-48 select-none`}
            >
              <div className="absolute -right-10 -bottom-10 w-36 h-36 rounded-full bg-white/5 group-hover:scale-110 transition duration-300 pointer-events-none" />
              <div className="space-y-1.5 z-10">
                <span className="text-[9px] font-extrabold bg-white/20 text-white px-2.5 py-0.5 rounded-full uppercase w-fit block tracking-wider">
                  {b.title}
                </span>
                <h4 className="font-black text-lg tracking-tight leading-tight">
                  {b.subtitle}
                </h4>
              </div>
              <button 
                onClick={(e) => handleBannerClick(e, b.link)} 
                className="flex items-center gap-1 bg-white text-slate-800 hover:bg-slate-50 text-[10px] font-black px-3.5 py-2 rounded w-fit transition z-10 cursor-pointer shadow-sm uppercase"
              >
                <span>Explore Details</span>
                <ChevronRight size={12} />
              </button>
            </div>
          ))}
        </section>
      )}

      {/* NEW DYNAMIC SECTION 1: TODAY'S HOT DISCOUNTS (100% Dynamic from comparePrice checks) */}
      {discountProducts.length > 0 && (
        <section id="hot-discounts" className="px-6 sm:px-8 py-8 space-y-5 max-w-[1600px] w-full mx-auto select-none bg-rose-50/20 border border-rose-100/40 rounded-md my-4 relative group">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="text-rose-500 animate-pulse" size={22} />
              <div>
                <h3 className="text-lg font-extrabold tracking-tight text-slate-800">Today's Hot Discounts</h3>
                <p className="text-rose-600/80 text-xs mt-0.5 font-medium">High-saving price slashes directly from vendor stock clearances.</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              {/* Slider controls */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => scrollLeft(discountSliderRef)}
                  className="w-7 h-7 rounded-full bg-white border border-slate-200 shadow-sm hover:bg-slate-50 flex items-center justify-center text-slate-600 transition cursor-pointer"
                  title="Scroll Left"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  onClick={() => scrollRight(discountSliderRef)}
                  className="w-7 h-7 rounded-full bg-white border border-slate-200 shadow-sm hover:bg-slate-50 flex items-center justify-center text-slate-600 transition cursor-pointer"
                  title="Scroll Right"
                >
                  <ChevronRight size={14} />
                </button>
              </div>

              <a 
                href="/shop?offers=true" 
                className="inline-flex items-center gap-1 text-xs text-[#007e6f] hover:text-[#006357] font-extrabold uppercase tracking-wider transition bg-[#007e6f]/5 px-3 py-1.5 rounded hover:bg-[#007e6f]/10 cursor-pointer"
              >
                <span>View All</span>
                <ChevronRight size={12} />
              </a>
            </div>
          </div>

          <div 
            ref={discountSliderRef}
            className="flex gap-6 overflow-x-auto scroll-smooth scrollbar-none pb-3 select-none"
          >
            {discountProducts.map((p) => {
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
                <div key={`discount-${p.id}`} className="w-[285px] sm:w-[320px] flex-shrink-0">
                  <DiscountCard 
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
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* NEW DYNAMIC SECTION 2: NEW ARRIVALS (100% Dynamic from database createdAt fields) */}
      {newArrivals.length > 0 && (
        <section id="new-arrivals" className="px-6 sm:px-8 py-6 space-y-4 max-w-[1600px] w-full mx-auto">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock3 className="text-[#007e6f] animate-pulse" size={20} />
              <div>
                <h3 className="text-lg font-extrabold text-slate-800">Fresh Listings / New Arrivals</h3>
                <p className="text-slate-400 text-xs mt-0.5 font-medium">Newly listed products from verified marketplace vendors.</p>
              </div>
            </div>
            <a 
              href="/shop?sortBy=newest" 
              className="inline-flex items-center gap-1 text-xs text-[#007e6f] hover:text-[#006357] font-extrabold uppercase tracking-wider transition bg-[#007e6f]/5 px-3 py-1.5 rounded hover:bg-[#007e6f]/10 cursor-pointer"
            >
              <span>View All</span>
              <ChevronRight size={12} />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {newArrivals.map((p) => {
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
                <div key={`new-${p.id}`}>
                  <NewArrivalCard 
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
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* NEW DYNAMIC SECTION 3: FLASH SALE PROMOTIONS */}
      {flashSaleProducts.length > 0 && (
        <section id="flash-sale" className="px-6 sm:px-8 py-8 space-y-5 max-w-[1600px] w-full mx-auto select-none bg-slate-950 border border-slate-900 rounded-xl my-4 text-white">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Zap className="text-yellow-400 animate-bounce" size={24} />
              <div>
                <h3 className="text-lg sm:text-xl font-black tracking-tight text-white uppercase">Lightning Flash Sale</h3>
                <p className="text-slate-400 text-xs mt-0.5 font-medium">Crazy price drops on high-demand items. Ends in a few hours!</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
              {/* Countdown Mock Timer */}
              <div className="flex items-center gap-1.5 bg-slate-900 px-3.5 py-1.5 rounded-full border border-slate-800 text-xs font-black tracking-wider text-yellow-400 w-fit">
                <Clock size={13} className="animate-spin" />
                <span>ENDS IN: 03h 44m 12s</span>
              </div>
              <a 
                href="/shop?flashSale=true" 
                className="inline-flex items-center gap-1 text-yellow-400 hover:text-yellow-500 font-extrabold uppercase tracking-wider transition bg-white/5 border border-white/10 px-3 py-1.5 rounded cursor-pointer"
              >
                <span>View All</span>
                <ChevronRight size={12} />
              </a>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {flashSaleProducts.map((p) => {
              let parsedVariants: VariantRow[] = [];
              if (p.variants) {
                try {
                  parsedVariants = JSON.parse(p.variants);
                } catch (e) {}
              }
              return (
                <FlashSaleCard 
                  key={`flash-${p.id}`} 
                  product={p} 
                  attrs={[]} 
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
        </section>
      )}

      {/* NEW DYNAMIC SECTION 4: FEATURED CATALOGUE */}
      {featuredProducts.length > 0 && (
        <section id="featured-choices" className="px-6 sm:px-8 py-6 space-y-4 max-w-[1600px] w-full mx-auto border-t border-slate-200/25 mt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="text-indigo-600 animate-pulse" size={20} />
              <div>
                <h3 className="text-lg font-extrabold text-slate-800">Featured Premium Choices</h3>
                <p className="text-slate-400 text-xs mt-0.5 font-medium">Handpicked premium products from verified marketplace stores.</p>
              </div>
            </div>
            <a 
              href="/shop?featured=true" 
              className="inline-flex items-center gap-1 text-xs text-[#007e6f] hover:text-[#006357] font-extrabold uppercase tracking-wider transition bg-[#007e6f]/5 px-3 py-1.5 rounded hover:bg-[#007e6f]/10 cursor-pointer"
            >
              <span>View All</span>
              <ChevronRight size={12} />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {featuredProducts.map((p) => {
              let parsedVariants: VariantRow[] = [];
              if (p.variants) {
                try {
                  parsedVariants = JSON.parse(p.variants);
                } catch (e) {}
              }
              return (
                <FeaturedCard 
                  key={`featured-${p.id}`} 
                  product={p} 
                  attrs={[]} 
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
        </section>
      )}

      {/* NEW DYNAMIC SECTION 5: TRENDING COLLECTIONS */}
      {trendingProducts.length > 0 && (
        <section id="trending-now" className="px-6 sm:px-8 py-6 space-y-4 max-w-[1600px] w-full mx-auto border-t border-slate-200/25 mt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Flame className="text-rose-600 animate-pulse" size={20} />
              <div>
                <h3 className="text-lg font-extrabold text-slate-800">Trending Now / Hot Selling</h3>
                <p className="text-slate-400 text-xs mt-0.5 font-medium">Popular products with high customer engagement and reviews this week.</p>
              </div>
            </div>
            <a 
              href="/shop?trending=true" 
              className="inline-flex items-center gap-1 text-xs text-[#007e6f] hover:text-[#006357] font-extrabold uppercase tracking-wider transition bg-[#007e6f]/5 px-3 py-1.5 rounded hover:bg-[#007e6f]/10 cursor-pointer"
            >
              <span>View All</span>
              <ChevronRight size={12} />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {trendingProducts.map((p, idx) => {
              let parsedVariants: VariantRow[] = [];
              if (p.variants) {
                try {
                  parsedVariants = JSON.parse(p.variants);
                } catch (e) {}
              }
              return (
                <TrendingCard 
                  key={`trending-${p.id}`} 
                  product={p} 
                  attrs={[]} 
                  variants={parsedVariants}
                  onAdd={handleAddToCart}
                  cart={cart}
                  onQtyChange={handleUpdateQuantity}
                  onViewDetail={handleViewProductDetail}
                  onQuickView={setSelectedDetailProduct}
                  rank={idx + 1}
                  wishlistIds={wishlistIds}
                  onToggleWishlist={handleToggleWishlist}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* NEW DYNAMIC SECTION 6: BEST SELLING GRID */}
      {bestSellerProducts.length > 0 && (
        <section id="best-sellers" className="px-6 sm:px-8 py-6 space-y-4 max-w-[1600px] w-full mx-auto border-t border-slate-200/25 mt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="text-amber-500 animate-bounce" size={20} />
              <div>
                <h3 className="text-lg font-extrabold text-slate-800">No. 1 Best Sellers</h3>
                <p className="text-slate-400 text-xs mt-0.5 font-medium">Top selling items with maximum buyer ratings and repeat purchase orders.</p>
              </div>
            </div>
            <a 
              href="/shop?bestSeller=true" 
              className="inline-flex items-center gap-1 text-xs text-[#007e6f] hover:text-[#006357] font-extrabold uppercase tracking-wider transition bg-[#007e6f]/5 px-3 py-1.5 rounded hover:bg-[#007e6f]/10 cursor-pointer"
            >
              <span>View All</span>
              <ChevronRight size={12} />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {bestSellerProducts.map((p) => {
              let parsedVariants: VariantRow[] = [];
              if (p.variants) {
                try {
                  parsedVariants = JSON.parse(p.variants);
                } catch (e) {}
              }
              return (
                <BestSellerCard 
                  key={`bestseller-${p.id}`} 
                  product={p} 
                  attrs={[]} 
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
        </section>
      )}

      {/* 5. SHOP BY SELLER / VENDOR WITH DYNAMIC LISTING COUNTS */}
      {vendors.length > 0 && (
        <section className="px-6 sm:px-8 py-6 space-y-4 max-w-[1600px] w-full mx-auto border-t border-slate-200/40 mt-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-extrabold tracking-tight text-slate-800">Featured Sellers & Stores</h3>
              <p className="text-slate-400 text-xs mt-0.5">Direct ordering from certified marketplace merchant networks.</p>
            </div>

            {selectedVendor && (
              <button
                onClick={() => setSelectedVendor(null)}
                className="text-sm text-[#007e6f] hover:underline font-bold"
              >
                Clear Seller Filter [✕]
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-5">
            {vendors.map((v) => {
              const isSel = selectedVendor === v.storeName;
              const activeCount = vendorProductCount(v.storeName);
              const vendorProducts = products.filter(p => p.vendorName === v.storeName);
              const activeOffers = Array.from(new Set(
                vendorProducts
                  .map(p => p.offerText)
                  .filter((text): text is string => typeof text === 'string' && text.trim() !== '')
              ));
              return (
                <div
                  key={v.id}
                  onClick={() => {
                    router.push("/shop?vendor=" + encodeURIComponent(v.storeName));
                  }}
                  className={`bg-white border rounded-md p-4.5 flex gap-4 items-center cursor-pointer transition shadow-sm select-none ${
                    isSel 
                      ? "border-[#007e6f] ring-2 ring-[#007e6f]/5" 
                      : "border-slate-200/60 hover:border-[#007e6f] hover:shadow"
                  }`}
                >
                  <div className="w-13 h-13 rounded bg-[#007e6f]/10 text-[#007e6f] flex items-center justify-center font-bold text-xl flex-shrink-0 shadow-sm">
                    {v.storeName.charAt(0).toUpperCase()}
                  </div>
                  
                  <div className="min-w-0">
                    <h4 className="font-bold text-sm sm:text-base text-slate-800 truncate">{v.storeName}</h4>
                    <p className="text-xs text-slate-400 truncate mt-1">{v.description || "Active Marketplace Merchant"}</p>
                    <span className="text-[10px] text-[#007e6f] font-extrabold block mt-1.5">
                      {activeCount > 0 ? `🏪 ${activeCount} Active Listings` : "🏪 View Storefront"}
                    </span>
                    {activeOffers.length > 0 && (
                      <span className="text-[10px] text-emerald-600 bg-emerald-50 border border-emerald-100 px-2.5 py-0.5 rounded font-black block mt-1.5 w-fit animate-pulse">
                        🎁 Deal: {activeOffers[0]}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* DYNAMIC CATEGORY SLIDERS */}
      {categoriesWithProducts.map((cat) => {
        const catProducts = getProductsForCategory(cat.id);
        return (
          <CategorySection
            key={`section-cat-${cat.id}`}
            category={cat}
            products={catProducts}
            cart={cart}
            wishlistIds={wishlistIds}
            onAdd={handleAddToCart}
            onQtyChange={handleUpdateQuantity}
            onViewDetail={handleViewProductDetail}
            onQuickView={setSelectedDetailProduct}
            onToggleWishlist={handleToggleWishlist}
          />
        );
      })}

      {/* 6. MAIN PRODUCTS GRID */}
      <section id="products-catalog" className="px-6 sm:px-8 py-8 space-y-6 max-w-[1600px] w-full mx-auto flex-1 font-sans border-t border-slate-200/40">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/60 pb-4">
          <div>
            <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-800">Popular Products Catalog</h3>
            <p className="text-slate-400 text-xs sm:text-sm mt-0.5">Explore fresh items listed by verified independent vendors.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(selectedCategory || selectedVendor || selectedBrand || searchQuery) && (
              <button
                onClick={() => {
                  setSelectedCategory(null);
                  setSelectedVendor(null);
                  setSelectedBrand(null);
                  setSearchQuery("");
                }}
                className="text-xs font-bold text-[#007e6f] bg-[#007e6f]/5 border border-[#007e6f]/10 px-3 py-1.5 rounded-full hover:bg-[#007e6f]/10 transition cursor-pointer"
              >
                Reset All Filters [✕]
              </button>
            )}
            <span className="text-sm bg-slate-100 font-bold px-3 py-1.5 rounded-full text-slate-655 font-sans">
              {filteredProducts.length} Items Found
            </span>
          </div>
        </div>

        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredProducts.map((p) => {
              let attrList: { label: string; value: string }[] = [];
              if (p.attributes) {
                try {
                  const specs = JSON.parse(p.attributes);
                  Object.keys(specs).forEach((key) => {
                    if (specs[key]) {
                      attrList.push({ label: key, value: specs[key] });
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
          <div className="p-16 text-center select-none bg-white rounded-md border border-slate-200/50 max-w-md mx-auto">
            <div className="w-14 h-14 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 mx-auto mb-3 shadow-sm">
              <Package size={22} />
            </div>
            <h3 className="text-sm font-bold text-slate-700">No Listings Found</h3>
            <p className="text-slate-400 text-xs mt-0.5">Try searching another term, or clear filters to view active listings.</p>
          </div>
        )}
      </section>

      {/* UPGRADE SECTION 3: FEATURED BRANDS COMPASS */}
      {brands.length > 0 && (
        <section className="px-6 sm:px-8 py-6 max-w-[1600px] w-full mx-auto space-y-4 border-t border-slate-200/40">
          <div>
            <h3 className="text-base font-extrabold text-slate-800">Shop by Brand</h3>
            <p className="text-slate-400 text-xs mt-0.5">Filter products by active catalogue brands.</p>
          </div>
          <div className="flex items-center gap-4 overflow-x-auto pb-4 scrollbar-hide select-none">
            {brands.map((b) => {
              const isSel = selectedBrand === b.name;
              return (
                <button
                  key={b.id}
                  onClick={() => router.push("/shop?brand=" + encodeURIComponent(b.name))}
                  className={`px-5 py-2.5 rounded-full border text-xs font-bold transition flex items-center gap-2 cursor-pointer flex-shrink-0 ${
                    isSel
                      ? "bg-indigo-50 border-[#007e6f] text-[#007e6f] ring-2 ring-[#007e6f]/5"
                      : "bg-white border-slate-200 text-slate-655 hover:bg-slate-50 hover:border-slate-300"
                  }`}
                >
                  <Tag size={12} className={isSel ? "text-[#007e6f]" : "text-slate-400"} />
                  <span>{b.name}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* UPGRADE SECTION 4: NEWSLETTER SUBSCRIBE */}
      <section className="bg-slate-900 text-white py-14 px-6 sm:px-8 border-t border-slate-800">
        <div className="max-w-4xl mx-auto text-center space-y-4 select-none">
          <div className="w-12 h-12 rounded-full bg-[#007e6f]/20 text-[#007e6f] flex items-center justify-center mx-auto mb-2 shadow-inner">
            <Mail size={22} />
          </div>
          <h3 className="text-2xl sm:text-3xl font-black tracking-tight">Stay Updated on Hot Deals!</h3>
          <p className="text-slate-400 text-xs sm:text-sm max-w-lg mx-auto leading-relaxed">
            Subscribe to our newsletter to receive exclusive coupon codes, seasonal sales, new vendor promotions, and custom e-commerce offers.
          </p>
          
          <div className="flex flex-col sm:flex-row max-w-md mx-auto overflow-hidden rounded-full border border-slate-800 focus-within:border-[#007e6f] bg-slate-800 p-1.5 mt-4 gap-2 sm:gap-0">
            <input
              type="email"
              placeholder="Enter your email address..."
              className="flex-1 bg-transparent px-4 py-2.5 text-xs sm:text-sm outline-none text-white placeholder-slate-550 min-w-0"
            />
            <button 
              onClick={() => alert("🎉 Thank you! You have been successfully subscribed to MultiMarket Newsletters.")} 
              className="bg-[#007e6f] hover:bg-[#006357] text-white px-6 py-2.5 text-xs font-bold rounded-full transition cursor-pointer shadow-md"
            >
              Subscribe
            </button>
          </div>
        </div>
      </section>

      {/* SLIDING CART DRAWER */}
      <div 
        className={`fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300 ${
          isCartOpen ? "opacity-100 visible" : "opacity-0 invisible pointer-events-none"
        }`}
        onClick={() => setIsCartOpen(false)}
      >
        <div 
          className={`fixed right-0 top-0 bottom-0 w-full max-w-[420px] bg-white h-full shadow-2xl flex flex-col transition-transform duration-300 ease-out z-55 ${
            isCartOpen ? "translate-x-0" : "translate-x-full"
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="p-5 border-b border-slate-150 flex items-center justify-between bg-slate-50 select-none">
            <div className="flex items-center gap-2 text-slate-800">
              <ShoppingBag size={18} className="text-[#007e6f]" />
              <h4 className="font-extrabold text-sm uppercase tracking-wider">My Shopping Cart ({cartItemCount})</h4>
            </div>
            <button
              onClick={() => setIsCartOpen(false)}
              className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {cart.length > 0 ? (
              cart.map((item, idx) => (
                <div key={`${item.productId}-${item.variantSize}`} className="flex gap-3 pb-4 border-b border-slate-100">
                  <img 
                    src={item.image} 
                    alt={item.name} 
                    className="w-14 h-14 rounded-md object-cover flex-shrink-0 border border-slate-200" 
                  />
                  
                  <div className="min-w-0 flex-1 leading-tight space-y-1">
                    <span className="font-bold text-xs text-slate-800 block truncate">{item.name}</span>
                    
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-400 font-bold bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded">
                        Option: {item.variantSize}
                      </span>
                      <span className="text-[9px] text-slate-400 font-medium">by {item.vendorName}</span>
                    </div>
                    
                    <span className="font-extrabold text-xs text-slate-800 block pt-0.5">₹{item.price * item.quantity}</span>
                  </div>

                  <div className="flex items-center bg-slate-100 border border-slate-200/60 rounded-full h-8 px-1.5 self-center">
                    <button
                      onClick={() => handleUpdateQuantity(item.productId, item.variantSize, -1)}
                      className="w-5 h-5 rounded-full hover:bg-slate-200 text-slate-655 flex items-center justify-center cursor-pointer text-xs"
                    >
                      <Minus size={11} />
                    </button>
                    <span className="w-6 text-center text-xs font-bold text-slate-700">{item.quantity}</span>
                    <button
                      onClick={() => handleUpdateQuantity(item.productId, item.variantSize, 1)}
                      className="w-5 h-5 rounded-full hover:bg-slate-200 text-slate-655 flex items-center justify-center cursor-pointer text-xs"
                    >
                      <Plus size={11} />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center select-none py-20 text-slate-400 space-y-3">
                <ShoppingBag size={36} className="text-slate-300" />
                <div>
                  <h5 className="font-bold text-xs text-slate-600">Your Shopping Cart is Empty</h5>
                  <p className="text-[10px] mt-0.5 max-w-[200px] mx-auto text-slate-400">Add products from the categories grid or list to configure checkout details.</p>
                </div>
              </div>
            )}
          </div>

          {cart.length > 0 && (
            <div className="p-5 border-t border-slate-150 bg-slate-50 space-y-4">
              <div className="space-y-1.5 text-xs text-slate-500 font-medium">
                <div className="flex justify-between">
                  <span>Cart Subtotal</span>
                  <span className="font-bold text-slate-800">₹{cartSubtotal}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST (5%)</span>
                  <span className="font-bold text-slate-800">₹{cartGst.toFixed(0)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Delivery Partner Fee</span>
                  <span className="font-bold text-slate-800">
                    {deliveryFee === 0 ? <strong className="text-emerald-600">FREE</strong> : `₹${deliveryFee}`}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200/60 pt-2 text-sm font-bold text-slate-800">
                  <span>To Pay</span>
                  <span className="text-[#007e6f] font-extrabold">₹{cartTotal.toFixed(0)}</span>
                </div>
              </div>

              <button
                onClick={() => { setIsCartOpen(false); router.push("/checkout"); }}
                className="w-full flex items-center justify-center gap-2 py-3 bg-[#007e6f] hover:bg-[#006357] text-white font-extrabold text-xs rounded-md shadow-md hover:shadow transition cursor-pointer"
              >
                <ShieldCheck size={15} />
                Proceed to Checkout (₹{cartTotal.toFixed(0)})
              </button>
            </div>
          )}
        </div>
      </div>

      {/* PRODUCT DETAIL MODAL */}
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
            
            <div className="px-5 py-4.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <LogIn size={15} className="text-[#007e6f]" />
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800">
                  {authMode === "login" ? "Sign In to MultiMarket" : "Create MultiMarket Account"}
                </h4>
              </div>
              <button 
                onClick={() => setIsAuthModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 hover:bg-slate-100 rounded transition cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {authError && (
                <div className="p-3 bg-rose-50 border border-rose-100 rounded text-[11px] text-rose-700 font-semibold flex items-center gap-1.5">
                  <X size={14} className="flex-shrink-0" />
                  <span>{authError}</span>
                </div>
              )}

              {authSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded text-[11px] text-emerald-700 font-semibold flex items-center gap-1.5">
                  <Check size={14} className="flex-shrink-0" />
                  <span>{authSuccess}</span>
                </div>
              )}

              {authMode === "login" ? (
                <form onSubmit={handleCustomerLoginSubmit} className="space-y-4">
                  {/* Tab Selectors */}
                  <div className="flex border-b border-slate-100 pb-3 mb-3">
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMode("phone");
                        setAuthError(null);
                      }}
                      className={`flex-1 text-center pb-2 text-[11px] font-bold transition select-none cursor-pointer ${
                        loginMode === "phone"
                          ? "text-[#007e6f] border-b-2 border-[#007e6f]"
                          : "text-slate-400 hover:text-slate-600"
                      }`}
                    >
                      Phone & OTP
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLoginMode("email");
                        setAuthError(null);
                      }}
                      className={`flex-1 text-center pb-2 text-[11px] font-bold transition select-none cursor-pointer ${
                        loginMode === "email"
                          ? "text-[#007e6f] border-b-2 border-[#007e6f]"
                          : "text-slate-400 hover:text-slate-600"
                      }`}
                    >
                      Email & Password
                    </button>
                  </div>

                  {loginMode === "phone" ? (
                    <>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Phone Number</label>
                        <div className="flex gap-2">
                          <div className="relative flex-1">
                            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-500 pointer-events-none text-xs font-bold font-sans">
                              +91
                            </span>
                            <input
                              type="tel"
                              required
                              maxLength={10}
                              value={loginPhone}
                              onChange={(e) => setLoginPhone(e.target.value.replace(/\D/g, ""))}
                              placeholder="9876543210"
                              className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-10 pr-3 py-2 outline-none focus:border-[#007e6f] transition placeholder-slate-400 font-bold font-mono"
                            />
                          </div>
                          {!loginOtpSent && (
                            <button
                              type="button"
                              onClick={() => {
                                if (loginPhone.length < 10) {
                                  setAuthError("Please enter a valid 10-digit mobile number.");
                                  return;
                                }
                                setAuthError(null);
                                setLoginOtpSent(true);
                                setAuthSuccess("OTP sent! Use static 123456.");
                                setTimeout(() => setAuthSuccess(null), 5000);
                              }}
                              className="bg-[#007e6f] hover:bg-[#006357] text-white text-[10px] font-bold px-3 py-2 rounded-md transition cursor-pointer"
                            >
                              Get OTP
                            </button>
                          )}
                        </div>
                      </div>

                      {loginOtpSent && (
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Verification Code (OTP)</label>
                          <div className="relative">
                            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                              <Lock size={13} />
                            </span>
                            <input
                              type="text"
                              required
                              maxLength={6}
                              value={loginOtp}
                              onChange={(e) => setLoginOtp(e.target.value.replace(/\D/g, ""))}
                              placeholder="Enter 6-digit OTP"
                              className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-8.5 pr-3 py-2 outline-none focus:border-[#007e6f] transition placeholder-slate-400"
                            />
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Email Address</label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                            <Mail size={13} />
                          </span>
                          <input
                            type="email"
                            required
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            placeholder="name@example.com"
                            className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-8.5 pr-3 py-2 outline-none focus:border-[#007e6f] transition placeholder-slate-400"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Password</label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                            <Lock size={13} />
                          </span>
                          <input
                            type="password"
                            required
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-8.5 pr-3 py-2 outline-none focus:border-[#007e6f] transition placeholder-slate-400"
                          />
                        </div>
                      </div>
                    </>
                  )}

                  <button
                    type="submit"
                    disabled={isPending}
                    className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-[#007e6f] hover:bg-[#006357] disabled:bg-slate-400 text-white font-bold text-xs rounded-md shadow-sm transition cursor-pointer mt-2"
                  >
                    {isPending ? (
                      <>
                        <Loader2 size={13} className="animate-spin" />
                        Signing in...
                      </>
                    ) : (
                      <>
                        <LogIn size={13} />
                        {loginMode === "phone" ? "Verify & Login" : "Login Account"}
                      </>
                    )}
                  </button>

                  <div className="text-center pt-2 select-none font-sans">
                    <span className="text-[10px] text-slate-400 font-semibold">
                      New to MultiMarket?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setAuthError(null);
                          setAuthSuccess(null);
                          setAuthMode("register");
                          setRegStep(1);
                        }}
                        className="text-[#007e6f] font-bold hover:underline cursor-pointer"
                      >
                        Create an Account
                      </button>
                    </span>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleCustomerRegisterSubmit} className="space-y-4">
                  {regStep === 1 ? (
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Email Address</label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                            <Mail size={13} />
                          </span>
                          <input
                            type="email"
                            required
                            value={regEmail}
                            onChange={(e) => setRegEmail(e.target.value)}
                            placeholder="name@example.com"
                            className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-8.5 pr-3 py-2 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={handleSendRegistrationOtp}
                        disabled={isSendingOtp}
                        className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-[#007e6f] hover:bg-[#006357] disabled:bg-slate-400 text-white font-bold text-xs rounded-md shadow-sm transition cursor-pointer"
                      >
                        {isSendingOtp ? (
                          <>
                            <Loader2 size={13} className="animate-spin" />
                            Sending OTP Code...
                          </>
                        ) : (
                          <>
                            <Mail size={13} />
                            Send Verification OTP
                          </>
                        )}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3 animate-in fade-in duration-200">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-[#007e6f] tracking-wider flex items-center gap-0.5">
                          <KeyRound size={11} />
                          Enter 6-Digit OTP Code
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={6}
                          value={regOtp}
                          onChange={(e) => setRegOtp(e.target.value)}
                          placeholder="e.g. 123456"
                          className="w-full text-center text-sm font-black tracking-widest text-slate-900 bg-indigo-50/50 border border-indigo-200 rounded-md py-2 outline-none focus:border-indigo-550 transition placeholder-slate-300"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Full Name</label>
                        <input
                          type="text"
                          required
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="Nikhil Kumar"
                          className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md p-2 outline-none focus:border-indigo-550 transition placeholder-slate-400"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Phone (Optional)</label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                            <Phone size={13} />
                          </span>
                          <input
                            type="text"
                            value={regPhone}
                            onChange={(e) => setRegPhone(e.target.value)}
                            placeholder="9876543210"
                            className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-8.5 pr-3 py-2 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Choose Password</label>
                        <div className="relative">
                          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                            <Lock size={13} />
                          </span>
                          <input
                            type="password"
                            required
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            placeholder="••••••••"
                            className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-8.5 pr-3 py-2 outline-none focus:border-indigo-500 transition placeholder-slate-400"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isPending}
                        className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-[#007e6f] hover:bg-[#006357] disabled:bg-slate-400 text-white font-bold text-xs rounded-md shadow-sm transition cursor-pointer mt-2"
                      >
                        {isPending ? (
                          <>
                            <Loader2 size={13} className="animate-spin" />
                            Registering Account...
                          </>
                        ) : (
                          <>
                            <Check size={13} />
                            Create Account & Sign In
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setRegStep(1);
                          setAuthError(null);
                        }}
                        className="w-full text-[10px] text-slate-400 hover:underline text-center"
                      >
                        Change email address
                      </button>
                    </div>
                  )}

                  <div className="text-center pt-2 select-none border-t border-slate-100 mt-2">
                    <span className="text-[10px] text-slate-400">
                      Already have an account?{" "}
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

      {/* FOOTER */}
      <footer className="bg-slate-900 border-t border-slate-800 p-8 text-center text-slate-400 text-xs select-none">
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

/* =========================================================================
   REUSABLE ENTERPRISE PRODUCT DETAIL MODAL
   ========================================================================= */

interface ProductDetailModalProps {
  product: Product;
  dietaryTag: string;
  cookingTime: string;
  spiceLevel: string;
  variants: VariantRow[];
  attrs: { label: string; value: string }[];
  onClose: () => void;
  onAdd: (product: Product, size: string, price: number) => void;
  cart: CartItem[];
  onQtyChange: (productId: number, size: string, delta: number) => void;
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
          className="absolute right-3.5 top-3.5 bg-white/80 hover:bg-white text-slate-500 hover:text-slate-800 p-1.5 rounded-full shadow border border-slate-100 transition cursor-pointer z-30"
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
          
          {/* Top Overlay Badges */}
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
            {product.isNewArrival && (
              <span className="bg-blue-500 text-white font-extrabold text-[9px] px-2 py-0.5 rounded w-fit uppercase tracking-wider shadow-sm">
                New Arrival 🆕
              </span>
            )}
            {product.isBestSeller && (
              <span className="bg-indigo-500 text-white font-extrabold text-[9px] px-2 py-0.5 rounded w-fit uppercase tracking-wider shadow-sm">
                Best Seller 🏆
              </span>
            )}
          </div>

          <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-10">
            {product.brandName !== "None" && (
              <span className="bg-[#007e6f] text-white font-extrabold text-[9px] px-2 py-0.5 rounded uppercase tracking-wider shadow-sm">
                {product.brandName}
              </span>
            )}
          </div>
        </div>

        {/* Right Side: Details & Actions */}
        <div className="w-full md:w-1/2 p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            {/* Store details */}
            <div className="flex items-center gap-1 text-[9px] text-[#007e6f] font-extrabold uppercase tracking-wider">
              <Store size={10} />
              <span>Store: {product.vendorName}</span>
            </div>

            {/* Name & Badges */}
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-black text-slate-800 leading-snug">
                {product.name}
              </h2>
              
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {/* Dietary preference badge */}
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
                
                {spiceLevel && spiceLevel !== "None" && (
                  <span className="text-[9px] font-extrabold bg-amber-50 border border-amber-200 text-amber-700 px-2 py-0.5 rounded flex items-center gap-0.5">
                    🌶️ {spiceLevel}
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

            {/* Flash Sale Promo */}
            {isFlashSaleActive && (
              <div className="p-2 bg-rose-50 border border-rose-100 rounded space-y-0.5">
                <div className="flex items-center gap-1 text-rose-700 font-extrabold text-[9px] uppercase tracking-wider">
                  <Flame size={11} className="text-rose-500 animate-pulse" />
                  <span>Flash Sale Offer!</span>
                </div>
                <p className="text-[9px] text-rose-600">
                  Ends on: <strong>{new Date(product.flashSaleEnd!).toLocaleString()}</strong>
                </p>
              </div>
            )}

            {/* Offer/Deal Badge */}
            {product.offerText && (
              <div className="flex items-center gap-1 text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-100 rounded p-2 font-bold">
                <Gift size={12} className="text-emerald-500 flex-shrink-0 animate-bounce" />
                <span>Deal: {product.offerText}</span>
              </div>
            )}

            {/* Description */}
            <div className="space-y-1">
              <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider block">Description</span>
              <p className="text-xs text-slate-600 leading-relaxed max-h-[100px] overflow-y-auto pr-1">
                {product.description || "No description provided for this catalog listing."}
              </p>
            </div>

            {/* Configurable Attributes Table */}
            {attrs.length > 0 && attrs.filter(attr => !["dietarytag", "cookingtime", "spicelevel", "producttype"].includes(attr.label.toLowerCase())).length > 0 && (
              <div className="space-y-1">
                <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider block">Specifications</span>
                <div className="grid grid-cols-2 gap-1.5 text-xs max-h-[100px] overflow-y-auto pr-1">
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
                      className={`text-[11px] font-bold px-2 py-1 rounded transition border cursor-pointer ${
                        selectedSize === v.size
                          ? "bg-[#007e6f] border-[#007e6f] text-white font-extrabold"
                          : "border-slate-200 text-slate-500 hover:bg-slate-50"
                      }`}
                    >
                      {v.size} (₹{v.price})
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Order Limits and Coupon Eligibility Badges */}
            <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-slate-50">
              {product.couponEligible && (
                <span className="text-[9px] font-bold text-slate-655 flex items-center gap-0.5">
                  <Check size={11} className="text-emerald-500" />
                  Coupons Eligible
                </span>
              )}
              {product.minOrderQty && product.minOrderQty > 1 && (
                <span className="text-[9px] font-bold text-slate-500">
                  Min Qty: <strong>{product.minOrderQty}</strong>
                </span>
              )}
              {product.maxOrderQty && (
                <span className="text-[9px] font-bold text-slate-500">
                  Max Qty: <strong>{product.maxOrderQty}</strong>
                </span>
              )}
            </div>
          </div>

          {/* Pricing Row and Cart Actions */}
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
              <div className="flex items-center bg-[#007e6f] text-white rounded-full h-8 px-2 shadow-md">
                <button
                  type="button"
                  onClick={() => onQtyChange(product.id, selectedSize, -1)}
                  className="w-5 h-5 rounded-full hover:bg-[#006357] flex items-center justify-center cursor-pointer text-xs"
                >
                  <Minus size={11} />
                </button>
                <span className="w-6 text-center text-xs font-bold">{cartMatch.quantity}</span>
                <button
                  type="button"
                  onClick={() => {
                    if (product.maxOrderQty && cartMatch.quantity >= product.maxOrderQty) return;
                    onQtyChange(product.id, selectedSize, 1);
                  }}
                  className="w-5 h-5 rounded-full hover:bg-[#006357] flex items-center justify-center cursor-pointer text-xs"
                >
                  <Plus size={11} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onAdd(product, selectedSize, currentPrice)}
                className="flex items-center justify-center gap-1 px-4 py-2 bg-[#007e6f] hover:bg-[#006357] text-white text-xs font-extrabold rounded shadow-sm hover:shadow transition cursor-pointer"
              >
                <Plus size={12} />
                Add to Bag
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

/* =========================================================================
   REUSABLE DYNAMIC PRODUCT CARD
   ========================================================================= */

interface ProductCardProps {
  product: Product;
  attrs: { label: string; value: string }[];
  variants: VariantRow[];
  onAdd: (product: Product, size: string, price: number) => void;
  cart: CartItem[];
  onQtyChange: (productId: number, size: string, delta: number) => void;
  onViewDetail?: (product: Product) => void;
  onQuickView?: (product: Product) => void;
  rank?: number;
  wishlistIds?: number[];
  onToggleWishlist?: (product: Product) => void;
}

interface VariantRow {
  size: string;
  sku: string;
  price: string;
  comparePrice: string;
  stock: string;
}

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
    <div className="bg-white border border-slate-200/50 rounded-md overflow-hidden hover:border-slate-300 transition duration-300 flex flex-col justify-between">
      
      {/* Product Image */}
      <div 
        onClick={() => onViewDetail?.(product)}
        className="aspect-[4/3] w-full bg-slate-100 relative overflow-hidden group cursor-pointer"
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

        {/* Dynamic Category Tag */}
        <span className="absolute top-2.5 left-2.5 bg-slate-900/65 backdrop-blur-sm text-white font-extrabold text-xs px-2.5 py-1 rounded uppercase shadow-sm">
          {product.categoryName}
        </span>

        {/* Heart Wishlist Trigger */}
        {onToggleWishlist && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product);
            }}
            className="absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center shadow-md transition cursor-pointer select-none"
            title="Add to Wishlist"
          >
            <Heart 
              size={15} 
              className={wishlistIds.includes(product.id) ? "fill-rose-500 text-rose-500" : ""} 
            />
          </button>
        )}

        {/* Brand Badge */}
        {product.brandName !== "None" && (
          <span className="absolute top-12 right-2.5 bg-[#007e6f] text-white font-extrabold text-[10px] px-2.5 py-1 rounded uppercase shadow-sm">
            {product.brandName}
          </span>
        )}
      </div>

      {/* Description Content */}
      <div className="p-4.5 space-y-2.5 flex-1 flex flex-col justify-between">
        <div className="space-y-1.5">
          {/* Vendor/Store Name */}
          <span className="text-xs text-[#007e6f] font-bold uppercase tracking-wider">
            Store: {product.vendorName}
          </span>
          
          <h4 
            onClick={() => onViewDetail?.(product)}
            className="font-extrabold text-sm sm:text-base text-slate-800 line-clamp-1 leading-snug cursor-pointer hover:text-[#007e6f] transition"
          >
            {product.name}
          </h4>

          {product.offerText && (
            <div className="flex items-center gap-1 text-[11px] text-emerald-600 bg-emerald-50 border border-emerald-100 rounded px-2 py-0.5 font-bold w-fit mt-1 select-none">
              <Gift size={11} className="text-emerald-500 flex-shrink-0" />
              <span>Deal: {product.offerText}</span>
            </div>
          )}

          {/* DYNAMIC GENERIC KEY-VALUE ATTRIBUTES RENDERER */}
          {attrs.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {attrs.map((attr, idx) => (
                <span key={idx} className="text-xs bg-slate-50 border border-slate-200 text-slate-500 font-bold px-2 py-0.5 rounded">
                  {attr.label}: {attr.value}
                </span>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-1 pt-0.5 text-xs text-slate-400 font-medium">
              <Truck size={12} className="text-emerald-500" />
              <span>Standard delivery eligible</span>
            </div>
          )}
        </div>

        {/* Option Variant Buttons */}
        {variants.length > 0 && (
          <div className="space-y-1.5 pt-1.5">
            <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Options</span>
            <div className="flex flex-wrap gap-1.5">
              {variants.map((v) => (
                <button
                  key={v.size}
                  type="button"
                  onClick={() => setSelectedSize(v.size)}
                  className={`text-xs font-bold px-2.5 py-1 rounded transition border cursor-pointer ${
                    selectedSize === v.size
                      ? "bg-indigo-50 border-[#007e6f] text-[#007e6f] font-extrabold"
                      : "border-slate-200 text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  {v.size} (₹{v.price})
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Price tag & add actions */}
        <div className="flex items-center justify-between pt-3.5 border-t border-slate-100 mt-2">
          <div className="flex flex-col leading-tight">
            <span className="font-black text-base text-slate-800 font-sans">₹{currentPrice.toLocaleString()}</span>
            {currentComparePrice && (
              <span className="text-xs text-slate-400 line-through">₹{currentComparePrice.toLocaleString()}</span>
            )}
          </div>

          {cartMatch ? (
            <div className="flex items-center bg-[#007e6f] text-white rounded-full h-8 px-2.5 shadow-sm">
              <button
                onClick={() => onQtyChange(product.id, selectedSize, -1)}
                className="w-5 h-5 rounded-full hover:bg-[#006357] flex items-center justify-center cursor-pointer text-xs"
              >
                <Minus size={12} />
              </button>
              <span className="w-6 text-center text-xs font-bold">{cartMatch.quantity}</span>
              <button
                onClick={() => onQtyChange(product.id, selectedSize, 1)}
                className="w-5 h-5 rounded-full hover:bg-[#006357] flex items-center justify-center cursor-pointer text-xs"
              >
                <Plus size={12} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => onAdd(product, selectedSize, currentPrice)}
              className="flex items-center justify-center gap-1 px-3.5 py-2 bg-[#007e6f] hover:bg-[#006357] text-white text-xs font-extrabold rounded shadow-sm hover:shadow transition cursor-pointer"
            >
              <Plus size={14} />
              Add to Bag
            </button>
          )}
        </div>

      </div>

    </div>
  );
}

/* =========================================================================
   SPECIALIZED PROMOTIONAL CARD LAYOUTS
   ========================================================================= */

function FlashSaleCard({
  product,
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

  const pctOff = useMemo(() => {
    const priceNum = currentPrice;
    const compareNum = currentComparePrice || priceNum * 1.25;
    return Math.round(((compareNum - priceNum) / compareNum) * 100);
  }, [currentPrice, currentComparePrice]);

  const claimedPct = useMemo(() => {
    return 60 + (product.id % 4) * 9;
  }, [product.id]);

  return (
    <div className="bg-slate-900 text-white border border-amber-500/20 rounded-xl overflow-hidden hover:border-amber-500/40 transition duration-300 flex flex-col justify-between select-none relative h-full">
      <div className="absolute top-2.5 left-2.5 bg-gradient-to-r from-red-600 to-amber-500 text-white font-extrabold text-[10px] tracking-wider uppercase px-2.5 py-1 rounded z-10 flex items-center gap-1">
        <Zap size={11} className="animate-pulse" />
        Flash Deal
      </div>

      <span className="absolute top-2.5 right-2.5 bg-yellow-400 text-slate-950 font-black text-[10px] px-2.5 py-1 rounded shadow-md z-10">
        -{pctOff}% OFF
      </span>

      <div 
        onClick={() => onViewDetail?.(product)}
        className="aspect-[4/3] w-full bg-slate-950 relative overflow-hidden group cursor-pointer border-b border-slate-800"
      >
        <img 
          src={product.images[0]} 
          alt={product.name} 
          className="w-full h-full object-cover group-hover:scale-105 transition duration-300 opacity-90 group-hover:opacity-100"
        />
        
        {/* Quick View Button on Hover */}
        <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 transition duration-300 flex items-center justify-center z-10">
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

        {/* Heart Wishlist Trigger */}
        {onToggleWishlist && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product);
            }}
            className="absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full bg-slate-900/60 hover:bg-slate-900/80 hover:text-rose-500 text-slate-300 flex items-center justify-center shadow-md transition cursor-pointer select-none"
            title="Add to Wishlist"
          >
            <Heart 
              size={14} 
              className={wishlistIds.includes(product.id) ? "fill-rose-500 text-rose-500" : ""} 
            />
          </button>
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent pointer-events-none" />
      </div>

      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between bg-slate-900">
        <div className="space-y-1.5">
          <span className="text-[10px] text-amber-400 font-extrabold uppercase tracking-wider block">
            {product.vendorName} • {product.categoryName}
          </span>
          <h4 
            onClick={() => onViewDetail?.(product)}
            className="font-black text-sm sm:text-base text-slate-100 line-clamp-1 leading-snug cursor-pointer hover:text-amber-400 transition"
          >
            {product.name}
          </h4>

          <div className="space-y-1 pt-1.5">
            <div className="flex items-center justify-between text-[9px] text-slate-400 font-bold uppercase">
              <span>{claimedPct}% Claimed</span>
              <span className="text-amber-400 font-black animate-pulse">Limited Stock!</span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-red-500 to-amber-400 rounded-full" 
                style={{ width: `${claimedPct}%` }}
              />
            </div>
          </div>
        </div>

        {variants.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1 select-none">
            {variants.map((v) => (
              <button
                key={v.size}
                type="button"
                onClick={() => setSelectedSize(v.size)}
                className={`text-[9px] font-bold px-2 py-0.5 rounded transition border cursor-pointer ${
                  selectedSize === v.size
                    ? "bg-amber-400 border-amber-400 text-slate-950 font-black"
                    : "border-slate-800 text-slate-400 hover:text-slate-200"
                }`}
              >
                {v.size}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-slate-800/80 mt-1.5">
          <div className="flex flex-col">
            <span className="font-black text-base text-yellow-400">₹{currentPrice}</span>
            {currentComparePrice && (
              <span className="text-[10px] text-slate-500 line-through">₹{currentComparePrice}</span>
            )}
          </div>

          {cartMatch ? (
            <div className="flex items-center bg-amber-500 text-slate-955 rounded-full h-7 px-2 shadow-sm font-black text-xs">
              <button
                onClick={() => onQtyChange(product.id, selectedSize, -1)}
                className="w-4.5 h-4.5 rounded-full hover:bg-amber-600 flex items-center justify-center cursor-pointer"
              >
                <Minus size={10} />
              </button>
              <span className="w-5 text-center">{cartMatch.quantity}</span>
              <button
                onClick={() => onQtyChange(product.id, selectedSize, 1)}
                className="w-4.5 h-4.5 rounded-full hover:bg-amber-600 flex items-center justify-center cursor-pointer"
              >
                <Plus size={10} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => onAdd(product, selectedSize, currentPrice)}
              className="flex items-center justify-center gap-1 px-3 py-1.5 bg-gradient-to-r from-red-600 to-amber-500 hover:brightness-110 text-white text-[10px] font-extrabold rounded shadow cursor-pointer transition uppercase tracking-wider"
            >
              <Plus size={11} />
              Buy Deal
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function FeaturedCard({
  product,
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

  const mockRating = useMemo(() => {
    return (4.5 + (product.id % 6) * 0.1).toFixed(1);
  }, [product.id]);

  return (
    <div className="bg-gradient-to-b from-[#007e6f]/5 via-white to-white border border-[#007e6f]/20 rounded-xl overflow-hidden hover:-translate-y-1 hover:border-[#007e6f]/40 transition duration-300 flex flex-col justify-between select-none relative h-full">
      <div className="absolute top-2.5 left-2.5 bg-slate-900 text-white font-extrabold text-[9px] tracking-wider uppercase px-2.5 py-0.5 rounded z-10 flex items-center gap-1 border border-slate-700">
        <Sparkles size={9} className="text-yellow-400 animate-spin" />
        Featured Choice
      </div>

      <div 
        onClick={() => onViewDetail?.(product)}
        className="aspect-[4/3] w-full bg-slate-50 relative overflow-hidden group cursor-pointer"
      >
        <img 
          src={product.images[0]} 
          alt={product.name} 
          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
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

        {/* Heart Wishlist Trigger */}
        {onToggleWishlist && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product);
            }}
            className="absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center shadow-md transition cursor-pointer select-none"
            title="Add to Wishlist"
          >
            <Heart 
              size={15} 
              className={wishlistIds.includes(product.id) ? "fill-rose-500 text-rose-500" : ""} 
            />
          </button>
        )}
      </div>

      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between bg-white">
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-indigo-600 font-bold uppercase tracking-wider">
              {product.brandName !== "None" ? product.brandName : "Marketplace"}
            </span>
            <div className="flex items-center gap-0.5 text-xs text-amber-500 font-bold">
              <Star size={11} fill="currentColor" />
              <span>{mockRating}</span>
            </div>
          </div>
          <h4 
            onClick={() => onViewDetail?.(product)}
            className="font-black text-sm sm:text-base text-slate-800 line-clamp-1 leading-snug cursor-pointer hover:text-[#007e6f] transition"
          >
            {product.name}
          </h4>
          <span className="text-[10px] text-slate-400 block font-medium">Merchant Store: {product.vendorName}</span>
        </div>

        <div className="flex items-center justify-between pt-3.5 border-t border-slate-100 mt-2">
          <div className="flex flex-col leading-tight">
            <span className="font-extrabold text-base text-slate-900">₹{currentPrice.toLocaleString()}</span>
            {currentComparePrice && (
              <span className="text-[10px] text-slate-400 line-through">₹{currentComparePrice.toLocaleString()}</span>
            )}
          </div>

          {cartMatch ? (
            <div className="flex items-center bg-[#007e6f] text-white rounded-full h-8 px-2 shadow-sm text-xs">
              <button
                onClick={() => onQtyChange(product.id, selectedSize, -1)}
                className="w-5 h-5 rounded-full hover:bg-[#006357] flex items-center justify-center cursor-pointer"
              >
                <Minus size={10} />
              </button>
              <span className="w-5 text-center font-bold">{cartMatch.quantity}</span>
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
              className="flex items-center justify-center gap-1 px-3.5 py-2 bg-[#007e6f] hover:bg-[#006357] text-white text-[10px] font-black rounded-full shadow-sm hover:shadow transition cursor-pointer uppercase tracking-wide"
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

function TrendingCard({
  product,
  variants,
  onAdd,
  cart,
  onQtyChange,
  onViewDetail,
  onQuickView,
  rank,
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

  const popularityRank = useMemo(() => {
    return 90 + (product.id % 10);
  }, [product.id]);

  return (
    <div className="bg-white border border-rose-100 rounded-xl overflow-hidden hover:border-rose-200 transition duration-300 flex flex-row items-stretch select-none h-40 relative">
      {rank && (
        <span className="absolute right-2.5 top-0 font-black text-6xl text-slate-100 select-none pointer-events-none font-sans z-0 leading-none">
          {rank.toString().padStart(2, '0')}
        </span>
      )}
      <div 
        onClick={() => onViewDetail?.(product)}
        className="w-1/3 min-w-[100px] bg-slate-50 relative overflow-hidden group cursor-pointer flex-shrink-0"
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
            className="bg-white text-slate-800 hover:bg-[#007e6f] hover:text-white transition-all duration-200 p-1.5 rounded-full font-bold shadow-md flex items-center justify-center"
            title="Quick View"
          >
            <Eye size={12} />
          </button>
        </div>

        {/* Heart Wishlist Trigger */}
        {onToggleWishlist && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product);
            }}
            className="absolute top-1.5 right-1.5 z-20 w-6 h-6 rounded-full bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center shadow-md transition cursor-pointer select-none"
            title="Add to Wishlist"
          >
            <Heart 
              size={12} 
              className={wishlistIds.includes(product.id) ? "fill-rose-500 text-rose-500" : ""} 
            />
          </button>
        )}

        <div className="absolute top-1.5 left-1.5 bg-rose-600 text-white font-extrabold text-[8px] px-1.5 py-0.5 rounded shadow flex items-center gap-0.5">
          <Flame size={8} className="animate-bounce" />
          HOT
        </div>
      </div>

      <div className="p-3.5 flex-1 flex flex-col justify-between min-w-0">
        <div className="space-y-0.5 min-w-0">
          <span className="text-[9px] text-[#007e6f] font-bold uppercase tracking-wider block truncate">
            {product.vendorName}
          </span>
          <h4 
            onClick={() => onViewDetail?.(product)}
            className="font-extrabold text-sm text-slate-800 hover:text-[#007e6f] transition cursor-pointer truncate"
          >
            {product.name}
          </h4>
          
          <div className="flex items-center gap-1 pt-1 text-[9px] text-rose-600 font-bold">
            <span className="bg-rose-50 border border-rose-100 px-1 rounded">{popularityRank}% Popularity score</span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          <div className="flex flex-col leading-tight">
            <span className="font-extrabold text-sm text-slate-800 font-sans">₹{currentPrice}</span>
            {currentComparePrice && (
              <span className="text-[9px] text-slate-400 line-through">₹{currentComparePrice}</span>
            )}
          </div>

          {cartMatch ? (
            <div className="flex items-center bg-rose-600 text-white rounded-full h-7 px-1.5 text-[10px]">
              <button
                onClick={() => onQtyChange(product.id, selectedSize, -1)}
                className="w-4 h-4 rounded-full hover:bg-rose-700 flex items-center justify-center cursor-pointer"
              >
                <Minus size={8} />
              </button>
              <span className="w-4 text-center font-bold">{cartMatch.quantity}</span>
              <button
                onClick={() => onQtyChange(product.id, selectedSize, 1)}
                className="w-4 h-4 rounded-full hover:bg-rose-700 flex items-center justify-center cursor-pointer"
              >
                <Plus size={8} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => onAdd(product, selectedSize, currentPrice)}
              className="flex items-center justify-center gap-0.5 px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-[9px] font-black rounded cursor-pointer transition uppercase"
            >
              <Plus size={10} />
              Grab It
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function BestSellerCard({
  product,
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

  const mockSales = useMemo(() => {
    return 100 + (product.id * 17) % 800;
  }, [product.id]);

  return (
    <div className="bg-white border border-amber-300/30 rounded-xl overflow-hidden hover:border-amber-400 transition duration-300 flex flex-col justify-between select-none relative h-full">
      <div className="absolute top-2.5 left-2.5 bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-900 font-extrabold text-[9px] tracking-wide uppercase px-2.5 py-0.5 rounded z-10 flex items-center gap-0.5">
        <Trophy size={9} className="text-slate-950" />
        No. 1 Best Seller
      </div>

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

        {/* Heart Wishlist Trigger */}
        {onToggleWishlist && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product);
            }}
            className="absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center shadow-md transition cursor-pointer select-none"
            title="Add to Wishlist"
          >
            <Heart 
              size={15} 
              className={wishlistIds.includes(product.id) ? "fill-rose-500 text-rose-500" : ""} 
            />
          </button>
        )}
      </div>

      <div className="p-4 space-y-3.5 flex-1 flex flex-col justify-between bg-white">
        <div className="space-y-1">
          <span className="text-[10px] text-amber-600 font-bold uppercase tracking-wider block">
            {mockSales}+ items ordered this week
          </span>
          <h4 
            onClick={() => onViewDetail?.(product)}
            className="font-black text-sm sm:text-base text-slate-800 line-clamp-1 leading-snug cursor-pointer hover:text-[#007e6f] transition"
          >
            {product.name}
          </h4>
          <span className="text-[10px] text-slate-400 block font-medium">By {product.vendorName}</span>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100 mt-2">
          <div className="flex flex-col leading-tight">
            <span className="font-extrabold text-base text-slate-800">₹{currentPrice}</span>
            {currentComparePrice && (
              <span className="text-[10px] text-slate-400 line-through">₹{currentComparePrice}</span>
            )}
          </div>

          {cartMatch ? (
            <div className="flex items-center bg-amber-500 text-slate-900 rounded-full h-8 px-2 text-xs font-black">
              <button
                onClick={() => onQtyChange(product.id, selectedSize, -1)}
                className="w-5 h-5 rounded-full hover:bg-amber-600 flex items-center justify-center cursor-pointer"
              >
                <Minus size={10} />
              </button>
              <span className="w-5 text-center">{cartMatch.quantity}</span>
              <button
                onClick={() => onQtyChange(product.id, selectedSize, 1)}
                className="w-5 h-5 rounded-full hover:bg-amber-600 flex items-center justify-center cursor-pointer"
              >
                <Plus size={10} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => onAdd(product, selectedSize, currentPrice)}
              className="flex items-center justify-center gap-1 px-3.5 py-2 bg-[#007e6f] hover:bg-[#006357] text-white text-[10px] font-black rounded-md shadow-sm transition cursor-pointer uppercase"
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

function DiscountCard({
  product,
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

  const pctOff = useMemo(() => {
    const priceNum = currentPrice;
    const compareNum = currentComparePrice || priceNum * 1.25;
    return Math.round(((compareNum - priceNum) / compareNum) * 100);
  }, [currentPrice, currentComparePrice]);

  return (
    <div className="bg-rose-50/5 border border-rose-300 rounded-xl overflow-hidden hover:border-rose-450 transition flex flex-col justify-between select-none relative h-full">
      <div className="absolute top-3 left-3 bg-red-600 text-white font-black text-[10px] w-12 h-12 rounded-full flex flex-col items-center justify-center border border-red-500 transform -rotate-12 z-10 select-none">
        <span>-{pctOff}%</span>
        <span className="text-[7px] uppercase font-bold tracking-tight">OFF</span>
      </div>

      <div 
        onClick={() => onViewDetail?.(product)}
        className="aspect-[4/3] w-full bg-slate-100 relative overflow-hidden group cursor-pointer"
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
        {/* Heart Wishlist Trigger */}
        {onToggleWishlist && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product);
            }}
            className="absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center shadow-md transition cursor-pointer select-none"
            title="Add to Wishlist"
          >
            <Heart 
              size={15} 
              className={wishlistIds.includes(product.id) ? "fill-rose-500 text-rose-500" : ""} 
            />
          </button>
        )}

        <span className="absolute bottom-2.5 right-2.5 bg-rose-600 text-white font-extrabold text-[8px] uppercase tracking-wider px-2 py-0.5 rounded shadow">
          Stock Deal
        </span>
      </div>

      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
        <div className="space-y-1">
          <span className="text-[9px] text-rose-600 font-extrabold uppercase tracking-wider block">
            {product.vendorName}
          </span>
          <h4 
            onClick={() => onViewDetail?.(product)}
            className="font-extrabold text-sm sm:text-base text-slate-800 line-clamp-1 leading-snug cursor-pointer hover:text-rose-600 transition"
          >
            {product.name}
          </h4>

          {product.offerText && (
            <div className="flex items-center gap-1 text-[10px] text-rose-600 bg-rose-50 border border-rose-100 rounded px-1.5 py-0.5 font-bold w-fit mt-1">
              <Gift size={10} className="text-rose-500 flex-shrink-0" />
              <span>{product.offerText}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100 mt-1">
          <div className="flex flex-col leading-tight">
            <span className="font-extrabold text-base text-rose-600 font-sans">₹{currentPrice}</span>
            {currentComparePrice && (
              <span className="text-xs text-slate-400 line-through font-sans">₹{currentComparePrice}</span>
            )}
          </div>

          {cartMatch ? (
            <div className="flex items-center bg-rose-600 text-white rounded-full h-8 px-2 text-xs font-black">
              <button
                onClick={() => onQtyChange(product.id, selectedSize, -1)}
                className="w-5 h-5 rounded-full hover:bg-rose-700 flex items-center justify-center cursor-pointer"
              >
                <Minus size={10} />
              </button>
              <span className="w-5 text-center">{cartMatch.quantity}</span>
              <button
                onClick={() => onQtyChange(product.id, selectedSize, 1)}
                className="w-5 h-5 rounded-full hover:bg-rose-700 flex items-center justify-center cursor-pointer"
              >
                <Plus size={10} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => onAdd(product, selectedSize, currentPrice)}
              className="flex items-center justify-center gap-1 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-black rounded cursor-pointer transition uppercase"
            >
              <Plus size={12} />
              Claim
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function NewArrivalCard({
  product,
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
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-slate-300 transition duration-300 flex flex-col justify-between select-none relative h-full">
      <div className="absolute top-0 right-0 w-16 h-16 overflow-hidden pointer-events-none z-10">
        <div className="absolute top-2.5 -right-6 w-24 bg-blue-600 text-white font-extrabold text-[8px] text-center py-0.5 uppercase tracking-wider transform rotate-45 shadow-sm">
          NEW
        </div>
      </div>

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

        {/* Heart Wishlist Trigger */}
        {onToggleWishlist && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(product);
            }}
            className="absolute top-2.5 right-2.5 z-20 w-8 h-8 rounded-full bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center shadow-md transition cursor-pointer select-none"
            title="Add to Wishlist"
          >
            <Heart 
              size={15} 
              className={wishlistIds.includes(product.id) ? "fill-rose-500 text-rose-500" : ""} 
            />
          </button>
        )}

        <span className="absolute bottom-2.5 left-2.5 bg-blue-50 border border-blue-100 text-blue-700 font-bold text-[8px] uppercase tracking-wider px-2 py-0.5 rounded shadow">
          Just Listed
        </span>
      </div>

      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
        <div className="space-y-1">
          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">
            Store: {product.vendorName}
          </span>
          <h4 
            onClick={() => onViewDetail?.(product)}
            className="font-extrabold text-sm sm:text-base text-slate-800 line-clamp-1 leading-snug cursor-pointer hover:text-blue-600 transition"
          >
            {product.name}
          </h4>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100 mt-1">
          <div className="flex flex-col leading-tight">
            <span className="font-extrabold text-base text-slate-800 font-sans">₹{currentPrice}</span>
            {currentComparePrice && (
              <span className="text-xs text-slate-400 line-through font-sans">₹{currentComparePrice}</span>
            )}
          </div>

          {cartMatch ? (
            <div className="flex items-center bg-blue-600 text-white rounded-full h-8 px-2 text-xs font-black">
              <button
                onClick={() => onQtyChange(product.id, selectedSize, -1)}
                className="w-5 h-5 rounded-full hover:bg-blue-700 flex items-center justify-center cursor-pointer"
              >
                <Minus size={10} />
              </button>
              <span className="w-5 text-center">{cartMatch.quantity}</span>
              <button
                onClick={() => onQtyChange(product.id, selectedSize, 1)}
                className="w-5 h-5 rounded-full hover:bg-blue-700 flex items-center justify-center cursor-pointer"
              >
                <Plus size={10} />
              </button>
            </div>
          ) : (
            <button
              onClick={() => onAdd(product, selectedSize, currentPrice)}
              className="flex items-center justify-center gap-1 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-black rounded shadow-sm transition cursor-pointer uppercase"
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

// =========================================================================
// CategoryProductCard (Unique Horizontal Card UI for Category Sliders)
// =========================================================================
interface CategoryProductCardProps {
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

function CategoryProductCard({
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
}: CategoryProductCardProps) {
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

  const pctOff = useMemo(() => {
    if (currentComparePrice && currentComparePrice > currentPrice) {
      return Math.round(((currentComparePrice - currentPrice) / currentComparePrice) * 100);
    }
    return 0;
  }, [currentPrice, currentComparePrice]);

  return (
    <div className="bg-slate-50/50 border border-slate-200/50 rounded-xl overflow-hidden hover:border-[#007e6f]/40 transition duration-300 flex flex-row items-center select-none h-44 relative w-[340px] sm:w-[380px] p-2 gap-3 flex-shrink-0">
      {/* Product Image */}
      <div 
        onClick={() => onViewDetail?.(product)}
        className="w-28 h-28 sm:w-32 sm:h-32 bg-slate-100 rounded-lg relative overflow-hidden group cursor-pointer flex-shrink-0"
      >
        <img 
          src={product.images[0]} 
          alt={product.name} 
          className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
        />

        {/* Discount Badge */}
        {pctOff > 0 && (
          <span className="absolute top-1.5 left-1.5 bg-rose-600 text-white font-black text-[9px] px-1.5 py-0.5 rounded shadow-sm z-10">
            -{pctOff}%
          </span>
        )}
      </div>

      {/* Info & Details */}
      <div className="flex-1 flex flex-col justify-between h-32 min-w-0 pr-1">
        <div>
          {/* Brand & Title */}
          <div className="flex items-center justify-between gap-1">
            <span className="text-[9px] font-bold text-[#007e6f] uppercase tracking-wider truncate">
              {product.brandName !== "None" ? product.brandName : "Gourmet"}
            </span>
            {onToggleWishlist && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleWishlist(product);
                }}
                className="w-6 h-6 rounded-full bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center shadow-xs transition"
              >
                <Heart 
                  size={12} 
                  className={wishlistIds.includes(product.id) ? "fill-rose-500 text-rose-500" : ""} 
                />
              </button>
            )}
          </div>
          <h4 
            onClick={() => onViewDetail?.(product)}
            className="text-xs font-bold text-slate-800 hover:text-[#007e6f] transition cursor-pointer truncate mt-0.5"
          >
            {product.name}
          </h4>

          {/* Attributes List */}
          {attrs.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1">
              {attrs.slice(0, 1).map((a, i) => (
                <span key={i} className="text-[8px] font-semibold text-slate-400 bg-slate-100 px-1 py-0.5 rounded">
                  {a.label}: {a.value}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Size Selection */}
        {variants.length > 0 && (
          <div className="flex items-center gap-1.5 mt-1">
            <span className="text-[8px] font-bold text-slate-400 uppercase tracking-wide">Size:</span>
            <select
              value={selectedSize}
              onChange={(e) => setSelectedSize(e.target.value)}
              className="text-[9px] font-bold text-slate-700 bg-white border border-slate-200 rounded px-1.5 py-0.5 focus:border-[#007e6f] focus:outline-none"
            >
              {variants.map((v) => (
                <option key={v.size} value={v.size}>
                  {v.size}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Price & Add to Cart */}
        <div className="flex items-center justify-between gap-1.5 mt-2 pt-2 border-t border-slate-100">
          <div className="flex items-baseline gap-1">
            <span className="text-sm font-black text-slate-900">₹{currentPrice}</span>
            {currentComparePrice && currentComparePrice > currentPrice && (
              <span className="text-[9px] text-slate-400 line-through">₹{currentComparePrice}</span>
            )}
          </div>

          <div>
            {cartMatch ? (
              <div className="flex items-center border border-[#007e6f] rounded-md h-7 overflow-hidden bg-white select-none">
                <button
                  type="button"
                  onClick={() => onQtyChange(product.id, selectedSize, -1)}
                  className="w-6 h-full flex items-center justify-center text-[#007e6f] hover:bg-[#007e6f]/5 transition font-bold text-xs"
                >
                  -
                </button>
                <span className="px-2 text-xs font-black text-slate-800 min-w-4 text-center">
                  {cartMatch.quantity}
                </span>
                <button
                  type="button"
                  onClick={() => onQtyChange(product.id, selectedSize, 1)}
                  className="w-6 h-full flex items-center justify-center text-[#007e6f] hover:bg-[#007e6f]/5 transition font-bold text-xs"
                >
                  +
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onAdd(product, selectedSize, currentPrice)}
                className="h-7 px-3 bg-[#007e6f] hover:bg-[#006357] text-white text-[10px] font-black rounded-md shadow-xs hover:shadow transition uppercase tracking-wider"
              >
                Add
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// =========================================================================
// CategorySection (Section Slider Wrapper for Category wise Carousels)
// =========================================================================
interface CategorySectionProps {
  category: Category;
  products: Product[];
  cart: CartItem[];
  wishlistIds: number[];
  onAdd: (product: Product, size: string, price: number) => void;
  onQtyChange: (productId: number, size: string, delta: number) => void;
  onViewDetail?: (product: Product) => void;
  onQuickView?: (product: Product) => void;
  onToggleWishlist?: (product: Product) => void;
}

function CategorySection({
  category,
  products,
  cart,
  wishlistIds,
  onAdd,
  onQtyChange,
  onViewDetail,
  onQuickView,
  onToggleWishlist
}: CategorySectionProps) {
  const sliderRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (sliderRef.current) {
      const { scrollLeft, clientWidth } = sliderRef.current;
      const scrollAmount = clientWidth * 0.75;
      sliderRef.current.scrollTo({
        left: direction === "left" ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
        behavior: "smooth"
      });
    }
  };

  return (
    <section className="px-6 sm:px-8 py-6 space-y-4 max-w-[1600px] w-full mx-auto border-t border-slate-200/40 mt-4 select-none relative group">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-extrabold tracking-tight text-slate-800">{category.name} Collections</h3>
          <p className="text-slate-400 text-xs mt-0.5">Premium fresh handpicked products from our {category.name.toLowerCase()} catalog.</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            <button
              onClick={() => scroll("left")}
              className="w-7 h-7 rounded-full bg-white border border-slate-200 shadow-sm hover:bg-slate-50 flex items-center justify-center text-slate-600 transition cursor-pointer"
              title="Scroll Left"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              onClick={() => scroll("right")}
              className="w-7 h-7 rounded-full bg-white border border-slate-200 shadow-sm hover:bg-slate-50 flex items-center justify-center text-slate-600 transition cursor-pointer"
              title="Scroll Right"
            >
              <ChevronRight size={14} />
            </button>
          </div>

          <a 
            href={`/shop?category=${encodeURIComponent(category.slug)}`}
            className="inline-flex items-center gap-1 text-xs text-[#007e6f] hover:text-[#006357] font-extrabold uppercase tracking-wider transition bg-[#007e6f]/5 px-3 py-1.5 rounded hover:bg-[#007e6f]/10 cursor-pointer"
          >
            <span>View All</span>
            <ChevronRight size={12} />
          </a>
        </div>
      </div>

      <div 
        ref={sliderRef}
        className="flex gap-4 overflow-x-auto scroll-smooth scrollbar-none pb-3 select-none"
      >
        {products.map((p) => {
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
            <CategoryProductCard 
              key={`cat-prod-${p.id}`}
              product={p}
              attrs={attrList.slice(0, 2)}
              variants={parsedVariants}
              onAdd={onAdd}
              cart={cart}
              onQtyChange={onQtyChange}
              onViewDetail={onViewDetail}
              onQuickView={onQuickView}
              wishlistIds={wishlistIds}
              onToggleWishlist={onToggleWishlist}
            />
          );
        })}
      </div>
    </section>
  );
}