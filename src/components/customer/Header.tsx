"use client";

import React, { useState } from "react";
import {
    Search,
    ShoppingCart,
    User,
    ChevronDown,
    ChevronRight,
    Headphones,
    Grid2X2,
    Heart,
    PackageSearch,
    Store,
    LogOut,
    LayoutDashboard,
} from "lucide-react";

interface Category {
    id: number;
    name: string;
    slug: string;
    image: string | null;
    parentId: number | null;
    parentName: string | null;
}

interface CategoryGroup extends Category {
    subCategories: Category[];
}

interface SessionUser {
    id: number;
    name: string;
    email: string;
    role: string;
}

interface HeaderProps {
    session: SessionUser | null;
    searchQuery: string;
    setSearchQuery: React.Dispatch<React.SetStateAction<string>>;
    categoryHierarchy: CategoryGroup[];
    selectedCategory: string | null;
    setSelectedCategory: React.Dispatch<React.SetStateAction<string | null>>;
    cartItemCount: number;
    setIsCartOpen: React.Dispatch<React.SetStateAction<boolean>>;
    setIsAuthModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
    setAuthMode: React.Dispatch<React.SetStateAction<"login" | "register">>;
    setAuthError: React.Dispatch<React.SetStateAction<string | null>>;
    setAuthSuccess: React.Dispatch<React.SetStateAction<string | null>>;
    handleClientLogout: () => Promise<void>;
}

export default function Header({
    session,
    searchQuery,
    setSearchQuery,
    categoryHierarchy,
    selectedCategory,
    setSelectedCategory,
    cartItemCount,
    setIsCartOpen,
    setIsAuthModalOpen,
    setAuthMode,
    setAuthError,
    setAuthSuccess,
    handleClientLogout,
}: HeaderProps) {
    const [openCategories, setOpenCategories] = useState(true);
    const [openProfile, setOpenProfile] = useState(false);
    const [activeCategoryTab, setActiveCategoryTab] = useState<number | null>(
        categoryHierarchy[0]?.id || null
    );

    const openLogin = () => {
        setAuthError(null);
        setAuthSuccess(null);
        setAuthMode("login");
        setIsAuthModalOpen(true);
        setOpenProfile(false);
    };

    return (
        <>
            {/* =========================================================
          SELLZY HEADER - CLEAN MULTIVENDOR MARKETPLACE STYLE
          ========================================================= */}

            <div className="w-full bg-[#0b8378] text-white text-[13px]">
                <div className="max-w-[1680px] mx-auto h-[52px] px-6 lg:px-10 flex items-center justify-between">
                    <div className="flex items-center gap-6">
                        <span className="flex items-center gap-2 font-semibold">
                            <Headphones size={16} />
                            Need Support?
                        </span>

                        <span className="hidden md:flex items-center gap-2 font-semibold">
                            Call Us
                            <b className="bg-[#ffc21a] text-[#0b423d] px-3 py-1 rounded-full text-[12px]">
                                (480) 555-0103
                            </b>
                        </span>

                        <button className="hidden lg:flex items-center gap-2 border-l border-white/25 pl-5">
                            English <ChevronDown size={14} />
                        </button>

                        <button className="hidden lg:flex items-center gap-2 border-l border-white/25 pl-5">
                            USD <ChevronDown size={14} />
                        </button>
                    </div>

                    <div className="hidden md:flex items-center gap-6 font-semibold">
                        <a href="#">About us</a>
                        {!session && <a href="/vendor/login">Become Seller</a>}
                        {session?.role === "VENDOR" && <a href="/vendor/dashboard">Dashboard</a>}
                        <a href="#">My Wishlist</a>
                        <a href="#">Order Tracking</a>
                    </div>
                </div>
            </div>

            <header className="bg-white border-b border-slate-200 relative z-40">
                <div className="max-w-[1680px] mx-auto h-[90px] px-6 lg:px-10 flex items-center gap-10">
                    <a href="/" className="flex items-center gap-3 min-w-[260px]">
                        <div className="w-[54px] h-[54px] rounded-full bg-[#0b8378] text-white flex items-center justify-center font-black text-2xl">
                            S
                        </div>
                        <div className="leading-none">
                            <span className="block text-[46px] font-black tracking-[-2px] text-[#0b8378]">
                                Sellzy
                            </span>
                        </div>
                    </a>

                    <div className="flex-1 max-w-[760px] h-[52px] rounded-full border border-slate-200 bg-white flex items-center overflow-hidden">
                        <input
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search for the Items"
                            className="flex-1 h-full px-6 text-[15px] outline-none placeholder:text-slate-400"
                        />

                        <button className="w-[58px] h-full flex items-center justify-center text-slate-500 hover:text-[#0b8378]">
                            <Search size={23} />
                        </button>
                    </div>

                    <div className="ml-auto flex items-center gap-7">
                        <div className="relative">
                            <button
                                onClick={() => setOpenProfile(!openProfile)}
                                className="flex items-center gap-3"
                            >
                                <span className="w-[52px] h-[52px] rounded-full bg-[#ffc21a] flex items-center justify-center text-[#062f2c]">
                                    <User size={22} />
                                </span>

                                <span className="hidden xl:block text-left leading-tight">
                                    <span className="block text-[14px] text-slate-500">Account</span>
                                    <span className="block text-[16px] font-semibold text-slate-900">
                                        {session ? session.name.split(" ")[0] : "log in"}
                                    </span>
                                </span>

                                <ChevronDown size={16} />
                            </button>

                            {openProfile && (
                                <div className="absolute right-0 top-[64px] w-[255px] bg-white border border-slate-100 rounded-b-xl shadow-[0_12px_30px_rgba(0,0,0,0.08)] overflow-hidden z-50 py-2">
                                    {!session ? (
                                        <>
                                            <button onClick={openLogin} className="w-full flex items-center gap-3 px-5 py-3 text-[15px] text-slate-700 hover:bg-slate-50">
                                                <User size={17} /> Login
                                            </button>
                                            <button onClick={() => { setAuthMode("register"); setIsAuthModalOpen(true); }} className="w-full flex items-center gap-3 px-5 py-3 text-[15px] text-slate-700 hover:bg-slate-50">
                                                <User size={17} /> Register
                                            </button>
                                            <button className="w-full flex items-center gap-3 px-5 py-3 text-[15px] text-slate-700 hover:bg-slate-50">
                                                <PackageSearch size={17} /> Forget Password
                                            </button>
                                            <button className="w-full flex items-center gap-3 px-5 py-3 text-[15px] text-slate-700 hover:bg-slate-50">
                                                <PackageSearch size={17} /> OTP Verification
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <div className="px-5 py-3 border-b border-slate-100">
                                                <p className="font-bold text-slate-900 truncate">{session.name}</p>
                                                <p className="text-[12px] text-slate-500 truncate">{session.email}</p>
                                            </div>

                                            {session.role === "ADMIN" && (
                                                <a href="/admin" className="flex items-center gap-3 px-5 py-3 text-[15px] hover:bg-slate-50">
                                                    <LayoutDashboard size={17} /> Admin Console
                                                </a>
                                            )}

                                            {session.role === "VENDOR" && (
                                                <a href="/vendor/dashboard" className="flex items-center gap-3 px-5 py-3 text-[15px] hover:bg-slate-50">
                                                    <Store size={17} /> Merchant Dashboard
                                                </a>
                                            )}

                                            <a href="#" className="flex items-center gap-3 px-5 py-3 text-[15px] hover:bg-slate-50">
                                                <PackageSearch size={17} /> My Orders
                                            </a>

                                            <button onClick={handleClientLogout} className="w-full flex items-center gap-3 px-5 py-3 text-[15px] text-rose-600 hover:bg-rose-50">
                                                <LogOut size={17} /> Logout
                                            </button>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>

                        <button
                            onClick={() => setIsCartOpen(true)}
                            className="flex items-center gap-3"
                        >
                            <span className="relative w-[52px] h-[52px] rounded-full bg-[#ffc21a] flex items-center justify-center text-[#062f2c]">
                                <ShoppingCart size={24} />
                                {cartItemCount > 0 && (
                                    <b className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] w-5 h-5 rounded-full flex items-center justify-center">
                                        {cartItemCount}
                                    </b>
                                )}
                            </span>

                            <span className="hidden xl:block text-left leading-tight">
                                <span className="block text-[14px] text-slate-500">Cart</span>
                                <span className="block text-[16px] font-semibold text-slate-900">
                                    {cartItemCount} Items
                                </span>
                            </span>
                        </button>
                    </div>
                </div>

                <div className="border-t border-slate-200">
                    <div className="max-w-[1680px] mx-auto h-[72px] px-6 lg:px-10 flex items-center">
                        <div className="relative w-[255px]">
                            <button
                                onClick={() => setOpenCategories(!openCategories)}
                                className="w-full h-[48px] rounded-lg bg-[#0b8378] text-white flex items-center justify-between px-5 font-bold"
                            >
                                <span className="flex items-center gap-2">
                                    <Grid2X2 size={17} />
                                    Explore All Categories
                                </span>
                                <ChevronDown size={16} />
                            </button>

                            {openCategories && (
                                <div className="absolute top-[60px] left-0 w-[255px] bg-white rounded-b-xl border border-slate-100 shadow-[0_10px_25px_rgba(0,0,0,0.06)] overflow-hidden z-30">
                                    {categoryHierarchy.slice(0, 10).map((cat) => (
                                        <button
                                            key={cat.id}
                                            onMouseEnter={() => setActiveCategoryTab(cat.id)}
                                            onClick={() => setSelectedCategory(cat.name)}
                                            className="w-full h-[49px] px-4 flex items-center justify-between border-b border-slate-100 text-[15px] text-slate-700 hover:text-[#0b8378] hover:bg-slate-50"
                                        >
                                            <span className="flex items-center gap-3">
                                                <span className="w-[28px] h-[28px] rounded-full bg-[#bff7df] flex items-center justify-center text-[#0b8378]">
                                                    <Grid2X2 size={14} />
                                                </span>
                                                {cat.name}
                                            </span>
                                            <ChevronRight size={15} />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        <nav className="hidden lg:flex items-center gap-10 ml-[120px] text-[15px] font-semibold text-slate-900">
                            <a href="/" className="text-[#0b8378]">Home</a>
                            <a href="#">About Us</a>
                            <a href="#">Shop</a>
                            <a href="#">Sellers</a>
                            <a href="#">Mega Menu</a>
                            <a href="#">Blog</a>
                            <a href="#">Pages</a>
                        </nav>

                        <div className="ml-auto hidden xl:flex items-center gap-3">
                            <span className="w-[45px] h-[45px] rounded-full bg-slate-100 flex items-center justify-center">
                                <Headphones size={20} />
                            </span>
                            <span className="leading-tight">
                                <span className="block text-[13px] text-slate-500">24/7 Support</span>
                                <b className="text-[15px] text-slate-900">888-777-999</b>
                            </span>
                        </div>
                    </div>
                </div>
            </header>
        </>
    );
}