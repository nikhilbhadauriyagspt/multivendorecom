"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Heart, Trash2, ShoppingCart, ArrowRight, Eye, Star } from "lucide-react";
import CustomerHeader from "./CustomerHeader";

interface Category {
  id: number;
  name: string;
  image?: string | null;
}

interface Vendor {
  id: number;
  storeName: string;
}

interface Product {
  id: number;
  name: string;
  slug: string;
  description: string;
  price: string;
  comparePrice: string | null;
  sku: string;
  stock: number;
  status: string;
  images: string[];
  categoryId: number;
  categoryName: string;
  brandName: string;
  vendorName: string;
  offerText: string | null;
  isFlashSale: boolean;
  isFeatured: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
}

interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface WishlistPageClientProps {
  session: SessionUser | null;
  categories: Category[];
  vendors: Vendor[];
  products: Product[];
}

interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  image: string;
  variantSize: string;
  vendorName?: string;
}

export default function WishlistPageClient({
  session,
  categories,
  vendors,
  products
}: WishlistPageClientProps) {
  const router = useRouter();

  // Wishlist local state
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);

  // Load wishlist and cart on mount
  useEffect(() => {
    const savedWishlist = localStorage.getItem("gourmet_hub_wishlist");
    if (savedWishlist) {
      try {
        setWishlistIds(JSON.parse(savedWishlist));
      } catch (e) {}
    }

    const savedCart = localStorage.getItem("gourmet_hub_cart");
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {}
    }
  }, []);

  // Sync cart to local storage when it changes
  const saveCartToStorage = (updatedCart: CartItem[]) => {
    setCart(updatedCart);
    localStorage.setItem("gourmet_hub_cart", JSON.stringify(updatedCart));
  };

  // Sync wishlist to local storage when it changes
  const saveWishlistToStorage = (updatedIds: number[]) => {
    setWishlistIds(updatedIds);
    localStorage.setItem("gourmet_hub_wishlist", JSON.stringify(updatedIds));
    window.dispatchEvent(new Event("wishlist-updated"));
  };

  // Calculate cart counts
  const cartItemCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);

  // Filter products in wishlist
  const wishlistProducts = useMemo(() => {
    return products.filter((p) => wishlistIds.includes(p.id) && p.status === "ACTIVE");
  }, [products, wishlistIds]);

  // Remove from wishlist
  const handleRemoveFromWishlist = (id: number) => {
    const updated = wishlistIds.filter((item) => item !== id);
    saveWishlistToStorage(updated);
  };

  // Move from wishlist to Cart
  const handleMoveToCart = (prod: Product) => {
    const existingIndex = cart.findIndex(
      (item) => item.productId === prod.id && item.variantSize === "Regular"
    );

    const updated = [...cart];
    if (existingIndex > -1) {
      updated[existingIndex].quantity += 1;
    } else {
      updated.push({
        productId: prod.id,
        name: prod.name,
        price: parseFloat(prod.price),
        quantity: 1,
        image: prod.images[0] || "",
        variantSize: "Regular",
        vendorName: prod.vendorName
      });
    }

    saveCartToStorage(updated);
    
    // Remove from wishlist
    handleRemoveFromWishlist(prod.id);
    
    // Open cart drawer
    setIsCartOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans select-none relative text-slate-800">
      
      {/* Customer Header */}
      <CustomerHeader 
        session={session}
        categories={categories}
        vendors={vendors}
        products={products}
        cartItemCount={cartItemCount}
        cartSubtotal={cartSubtotal}
        onCartOpen={() => setIsCartOpen(true)}
        onLoginClick={() => router.push("/")}
        onRegisterClick={() => router.push("/")}
      />

      {/* Main Content */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-8 py-10 space-y-8">
        
        {/* Breadcrumbs */}
        <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
          <a href="/" className="hover:text-[#007e6f] transition">Home</a>
          <span>/</span>
          <span className="text-slate-600">My Wishlist</span>
        </div>

        {/* Title */}
        <div className="border-b border-slate-200 pb-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 flex items-center gap-2 tracking-tight">
              <Heart className="text-rose-500 fill-rose-500" size={28} />
              My Wishlist
            </h1>
            <p className="text-slate-500 text-xs mt-1">Manage items you have saved to purchase later.</p>
          </div>
          <span className="bg-rose-50 text-rose-600 text-xs font-black px-3.5 py-1.5 rounded-full border border-rose-100 self-start">
            {wishlistProducts.length} {wishlistProducts.length === 1 ? "Item" : "Items"} Saved
          </span>
        </div>

        {/* Grid List */}
        {wishlistProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {wishlistProducts.map((p) => {
              const discounted = p.comparePrice && parseFloat(p.comparePrice) > parseFloat(p.price);
              return (
                <div key={p.id} className="bg-white border border-slate-200/70 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition duration-300 flex flex-col justify-between group relative">
                  
                  {/* Image gallery card wrapper */}
                  <div className="relative aspect-[4/3] bg-slate-50 w-full overflow-hidden">
                    <img 
                      src={p.images[0]} 
                      alt={p.name} 
                      className="w-full h-full object-cover group-hover:scale-103 transition duration-300"
                    />
                    
                    {/* Badge badges overlay */}
                    <div className="absolute top-3 left-3 flex flex-col gap-1.5">
                      <span className="bg-slate-900/80 backdrop-blur-sm text-white font-extrabold text-[8px] px-2.5 py-1 rounded uppercase tracking-wider shadow">
                        {p.brandName}
                      </span>
                      {discounted && (
                        <span className="bg-rose-500 text-white font-extrabold text-[8px] px-2 py-0.5 rounded shadow">
                          Discount
                        </span>
                      )}
                    </div>

                    {/* Quick remove button */}
                    <button
                      onClick={() => handleRemoveFromWishlist(p.id)}
                      className="absolute top-3 right-3 bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 p-2 rounded-full border border-slate-200 shadow transition cursor-pointer"
                      title="Remove from Wishlist"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  {/* Core details */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-1">
                      <span className="text-[9px] text-[#007e6f] font-black uppercase tracking-widest block">{p.categoryName}</span>
                      <h3 className="font-extrabold text-sm text-slate-800 line-clamp-2 hover:text-[#007e6f] transition">
                        <a href={`/products/${p.slug}`}>{p.name}</a>
                      </h3>
                      <span className="text-[9px] text-slate-400 font-bold block uppercase tracking-wider">Seller: {p.vendorName}</span>
                    </div>

                    {/* Pricing details */}
                    <div className="flex items-baseline gap-2">
                      <span className="font-black text-base text-slate-900">₹{parseFloat(p.price).toLocaleString()}</span>
                      {discounted && (
                        <span className="text-xs text-slate-400 line-through">₹{parseFloat(p.comparePrice || "0").toLocaleString()}</span>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => router.push(`/products/${p.slug}`)}
                        className="flex items-center justify-center gap-1 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-[10px] font-black text-slate-700 uppercase py-2 rounded-xl transition cursor-pointer"
                      >
                        <Eye size={12} />
                        View
                      </button>

                      <button
                        onClick={() => handleMoveToCart(p)}
                        className="flex items-center justify-center gap-1 bg-[#007e6f] hover:bg-[#006357] text-[10px] font-black text-white uppercase py-2 rounded-xl transition cursor-pointer shadow-sm hover:shadow"
                      >
                        <ShoppingCart size={12} />
                        Add To Cart
                      </button>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        ) : (
          /* Empty state view */
          <div className="bg-white border border-slate-200 rounded-3xl p-10 py-16 flex flex-col items-center justify-center text-center space-y-5 max-w-xl mx-auto shadow-sm">
            <div className="w-16 h-16 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 animate-pulse">
              <Heart size={28} />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-extrabold text-slate-800 text-lg">Your Wishlist is Empty</h3>
              <p className="text-slate-400 text-xs px-4">Browse our premium catalog items and click the heart icon on any product to save it here!</p>
            </div>
            <a
              href="/shop"
              className="inline-flex items-center gap-2 bg-[#007e6f] hover:bg-[#006357] text-white font-black text-xs uppercase px-6 py-3 rounded-full transition shadow-md hover:shadow-lg"
            >
              Continue Shopping
              <ArrowRight size={14} />
            </a>
          </div>
        )}

      </main>

      {/* Cart Drawer */}
      {isCartOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-60 animate-in fade-in duration-200">
          <div className="absolute right-0 top-0 bottom-0 w-full max-w-md bg-white shadow-2xl flex flex-col justify-between z-70 animate-in slide-in-from-right duration-250">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <span className="font-black text-slate-800 text-sm tracking-wide uppercase">Shopping Cart ({cartItemCount})</span>
              <button onClick={() => setIsCartOpen(false)} className="p-1 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer">
                <Trash2 size={16} />
              </button>
            </div>
            
            {/* Scrollable list */}
            <div className="flex-1 overflow-y-auto p-5 divide-y divide-slate-100">
              {cart.map((item, idx) => (
                <div key={idx} className="py-3 flex items-center gap-3">
                  <div className="w-12 h-12 rounded bg-slate-100 border border-slate-200 overflow-hidden flex-shrink-0">
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h5 className="font-bold text-xs text-slate-800 truncate">{item.name}</h5>
                    <span className="text-[10px] text-slate-400 block font-semibold">{item.variantSize} x {item.quantity}</span>
                  </div>
                  <span className="font-extrabold text-xs text-slate-900">₹{(item.price * item.quantity).toLocaleString()}</span>
                </div>
              ))}
              {cart.length === 0 && (
                <div className="text-center py-10 text-slate-400 text-xs">Your cart is empty.</div>
              )}
            </div>

            {/* Footer summary */}
            <div className="p-5 border-t border-slate-100 bg-slate-50 space-y-4">
              <div className="flex justify-between items-baseline">
                <span className="text-xs font-semibold text-slate-500">Subtotal:</span>
                <span className="text-lg font-black text-[#007e6f]">₹{cartSubtotal.toLocaleString()}</span>
              </div>
              <button 
                onClick={() => { setIsCartOpen(false); router.push("/checkout"); }}
                className="w-full bg-[#007e6f] hover:bg-[#006357] text-white py-3 rounded-xl font-black text-xs uppercase tracking-wide transition shadow cursor-pointer text-center block"
              >
                Proceed to Checkout
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
