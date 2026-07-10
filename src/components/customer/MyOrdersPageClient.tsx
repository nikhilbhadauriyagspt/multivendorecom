"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { 
  ShoppingBag, 
  Calendar, 
  MapPin, 
  IndianRupee, 
  CheckCircle, 
  Clock, 
  Truck, 
  Package, 
  FileText, 
  RotateCcw,
  ArrowRight,
  TrendingUp
} from "lucide-react";
import CustomerHeader from "./CustomerHeader";

interface Category {
  id: number;
  name: string;
}

interface Vendor {
  id: number;
  storeName: string;
}

interface Product {
  id: number;
  name: string;
  slug: string;
  images: string[];
}

interface OrderItem {
  id: number;
  productId: number;
  quantity: number;
  price: string;
  productName: string;
  productImage: string;
  productSlug: string;
}

interface Order {
  id: number;
  totalAmount: string;
  shippingAddress: string;
  status: "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";
  createdAt: string;
  items: OrderItem[];
}

interface SessionUser {
  id: number;
  name: string;
  email: string;
  role: string;
}

interface MyOrdersPageClientProps {
  session: SessionUser;
  initialOrders: Order[];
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

export default function MyOrdersPageClient({
  session,
  initialOrders,
  categories,
  vendors,
  products
}: MyOrdersPageClientProps) {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState<Order | null>(null);

  // Load cart on mount
  useEffect(() => {
    const savedCart = localStorage.getItem("gourmet_hub_cart");
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {}
    }
  }, []);

  const cartItemCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);
  const cartSubtotal = useMemo(() => cart.reduce((sum, item) => sum + item.price * item.quantity, 0), [cart]);

  // Re-order button handler
  const handleReorder = (order: Order) => {
    const updatedCart = [...cart];
    order.items.forEach((item) => {
      const existingIdx = updatedCart.findIndex(
        (cItem) => cItem.productId === item.productId && cItem.variantSize === "Regular"
      );
      if (existingIdx > -1) {
        updatedCart[existingIdx].quantity += item.quantity;
      } else {
        updatedCart.push({
          productId: item.productId,
          name: item.productName,
          price: parseFloat(item.price),
          quantity: item.quantity,
          image: item.productImage || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100&auto=format&fit=crop&q=80",
          variantSize: "Regular"
        });
      }
    });

    setCart(updatedCart);
    localStorage.setItem("gourmet_hub_cart", JSON.stringify(updatedCart));
    setIsCartOpen(true);
  };

  // Status Colors & Labels
  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return <span className="bg-amber-50 text-amber-700 border border-amber-100 font-extrabold px-2 py-0.5 rounded text-[10px]">AWAITING PAYMENT</span>;
      case "PAID":
        return <span className="bg-blue-50 text-blue-700 border border-blue-100 font-extrabold px-2 py-0.5 rounded text-[10px]">PROCESSING</span>;
      case "SHIPPED":
        return <span className="bg-[#007e6f]/10 text-[#007e6f] border border-[#007e6f]/20 font-extrabold px-2 py-0.5 rounded text-[10px]">SHIPPED</span>;
      case "DELIVERED":
        return <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 font-extrabold px-2 py-0.5 rounded text-[10px]">DELIVERED</span>;
      case "CANCELLED":
        return <span className="bg-rose-50 text-rose-700 border border-rose-100 font-extrabold px-2 py-0.5 rounded text-[10px]">CANCELLED</span>;
      default:
        return <span className="bg-slate-50 text-slate-700 border border-slate-100 font-extrabold px-2 py-0.5 rounded text-[10px]">{status}</span>;
    }
  };

  // Client-side printer trigger
  const handlePrintInvoice = (order: Order) => {
    setActiveInvoiceOrder(order);
    setTimeout(() => {
      window.print();
    }, 500);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans print:bg-white">
      
      {/* Hide Header on print */}
      <div className="print:hidden">
        <CustomerHeader
          session={session}
          categories={categories}
          vendors={vendors}
          products={products}
          cartItemCount={cartItemCount}
          cartSubtotal={cartSubtotal}
          onCartOpen={() => setIsCartOpen(true)}
        />
      </div>

      {/* Main Order Dashboard Page */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 py-8 md:py-12 print:p-0 print:max-w-full">
        
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-200/60 pb-6 mb-8 print:hidden">
          <div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">Purchase History</h1>
            <p className="text-slate-400 text-xs mt-0.5">Track your packages, download sales receipts, and re-order catalog products.</p>
          </div>
          <button
            onClick={() => router.push("/shop")}
            className="self-start md:self-center px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold rounded-md transition shadow-xs flex items-center gap-1 cursor-pointer"
          >
            Explore More Products
            <ArrowRight size={14} />
          </button>
        </div>

        {/* Empty orders page state */}
        {orders.length === 0 ? (
          <div className="bg-white border border-slate-200/60 shadow-sm rounded-lg p-12 text-center max-w-lg mx-auto print:hidden">
            <div className="w-16 h-16 rounded-full bg-slate-50 text-slate-400 flex items-center justify-center mx-auto mb-4 border border-slate-100">
              <ShoppingBag size={24} />
            </div>
            <h2 className="text-lg font-bold text-slate-800">No Orders Logged</h2>
            <p className="text-slate-400 text-xs mt-1 max-w-[300px] mx-auto leading-relaxed">
              It looks like you haven't completed any transaction logs on our marketplace yet.
            </p>
            <button
              onClick={() => router.push("/shop")}
              className="mt-6 inline-flex items-center gap-1 px-5 py-2.5 bg-[#007e6f] hover:bg-[#00665a] text-white text-xs font-bold rounded-md shadow-sm transition cursor-pointer"
            >
              Start Shopping
              <ArrowRight size={14} />
            </button>
          </div>
        ) : (
          /* List of orders */
          <div className="space-y-6 print:hidden">
            {orders.map((order) => {
              // Parse date
              const orderDate = new Date(order.createdAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit"
              });

              // Status tracker steps completion details
              const getActiveStepIndex = (status: string) => {
                if (status === "PENDING") return 0;
                if (status === "PAID") return 1;
                if (status === "SHIPPED") return 2;
                if (status === "DELIVERED") return 3;
                return -1; // Cancelled
              };

              const activeStep = getActiveStepIndex(order.status);

              return (
                <div key={order.id} className="bg-white border border-slate-200/60 shadow-xs rounded-lg overflow-hidden">
                  
                  {/* Top order summary header info row */}
                  <div className="bg-slate-50/50 border-b border-slate-150 px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs">
                      <div>
                        <span className="text-slate-400 font-medium">ORDER LOGID</span>
                        <p className="font-extrabold text-slate-800">#ORD-{10000 + order.id}</p>
                      </div>
                      <div>
                        <span className="text-slate-400 font-medium">DATE PLACED</span>
                        <p className="font-bold text-slate-600 flex items-center gap-1">
                          <Calendar size={13} className="text-slate-400" />
                          {orderDate}
                        </p>
                      </div>
                      <div>
                        <span className="text-slate-400 font-medium">TOTAL PAYABLE</span>
                        <p className="font-extrabold text-[#007e6f] flex items-center">
                          <IndianRupee size={12} className="stroke-[2.5]" />
                          {parseFloat(order.totalAmount).toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {getStatusBadge(order.status)}
                    </div>
                  </div>

                  {/* Body grid (items preview & status tracker bar) */}
                  <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
                    
                    {/* Left: Items list details */}
                    <div className="lg:col-span-7 space-y-4">
                      <div className="divide-y divide-slate-100">
                        {order.items.map((item) => (
                          <div key={item.id} className="py-3.5 flex gap-4 first:pt-0 last:pb-0">
                            <img
                              src={item.productImage || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=120&auto=format&fit=crop&q=80"}
                              alt={item.productName}
                              className="w-12 h-12 object-cover rounded bg-slate-50 flex-shrink-0 border border-slate-100"
                            />
                            <div className="min-w-0 flex-1">
                              <a
                                href={`/products/${item.productSlug}`}
                                className="text-xs font-bold text-slate-800 hover:text-[#007e6f] transition hover:underline"
                              >
                                {item.productName}
                              </a>
                              <div className="text-[10px] text-slate-400 font-semibold mt-0.5 flex items-center gap-3">
                                <span>Unit: ₹{parseFloat(item.price).toFixed(2)}</span>
                                <span>Qty: {item.quantity}</span>
                              </div>
                            </div>
                            <span className="text-xs font-extrabold text-slate-700 flex-shrink-0">
                              ₹{(parseFloat(item.price) * item.quantity).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Delivery Address block */}
                      <div className="border-t border-slate-100 pt-4 text-xs">
                        <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px] block mb-1">Shipping Details</span>
                        <p className="text-slate-600 font-medium leading-relaxed flex items-start gap-1">
                          <MapPin size={13} className="text-[#007e6f] mt-0.5 flex-shrink-0" />
                          {order.shippingAddress}
                        </p>
                      </div>
                    </div>

                    {/* Right: Status Visual tracker + Actions */}
                    <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-slate-100 pt-6 lg:pt-0 lg:pl-8 flex flex-col justify-between space-y-6">
                      
                      {/* Interactive Visual Tracker */}
                      {order.status !== "CANCELLED" ? (
                        <div className="space-y-4">
                          <span className="text-slate-400 font-bold uppercase tracking-wider text-[10px] block">Live Package Tracker</span>
                          
                          <div className="relative pl-6 space-y-5">
                            {/* Vertical Line */}
                            <div className="absolute top-2 bottom-2 left-2.5 w-0.5 bg-slate-200" />

                            {/* Step 1: Pending */}
                            <div className="flex items-start gap-3 relative">
                              <div className={`absolute -left-5 w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center ${activeStep >= 0 ? "border-[#007e6f] bg-white text-[#007e6f]" : "border-slate-300 bg-slate-100 text-slate-400"}`}>
                                {activeStep >= 0 ? <CheckCircle size={10} className="fill-current text-white stroke-[3]" /> : <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />}
                              </div>
                              <div>
                                <h4 className={`text-xs font-extrabold ${activeStep >= 0 ? "text-[#007e6f]" : "text-slate-400"}`}>Order Confirmed</h4>
                                <p className="text-[10px] text-slate-400 mt-0.5">We received your transaction log.</p>
                              </div>
                            </div>

                            {/* Step 2: Processing (Paid) */}
                            <div className="flex items-start gap-3 relative">
                              <div className={`absolute -left-5 w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center ${activeStep >= 1 ? "border-[#007e6f] bg-white text-[#007e6f]" : "border-slate-300 bg-slate-100 text-slate-400"}`}>
                                {activeStep >= 1 ? <CheckCircle size={10} className="fill-current text-white stroke-[3]" /> : <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />}
                              </div>
                              <div>
                                <h4 className={`text-xs font-extrabold ${activeStep >= 1 ? "text-[#007e6f]" : "text-slate-400"}`}>Store Processing</h4>
                                <p className="text-[10px] text-slate-400 mt-0.5">Partner merchant is preparing packaging.</p>
                              </div>
                            </div>

                            {/* Step 3: Shipped */}
                            <div className="flex items-start gap-3 relative">
                              <div className={`absolute -left-5 w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center ${activeStep >= 2 ? "border-[#007e6f] bg-white text-[#007e6f]" : "border-slate-300 bg-slate-100 text-slate-400"}`}>
                                {activeStep >= 2 ? <CheckCircle size={10} className="fill-current text-white stroke-[3]" /> : <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />}
                              </div>
                              <div>
                                <h4 className={`text-xs font-extrabold ${activeStep >= 2 ? "text-[#007e6f]" : "text-slate-400"}`}>Dispatched & Shipped</h4>
                                <p className="text-[10px] text-slate-400 mt-0.5">Logistics delivery agent has picked up the packet.</p>
                              </div>
                            </div>

                            {/* Step 4: Delivered */}
                            <div className="flex items-start gap-3 relative">
                              <div className={`absolute -left-5 w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center ${activeStep >= 3 ? "border-emerald-600 bg-white text-emerald-600" : "border-slate-300 bg-slate-100 text-slate-400"}`}>
                                {activeStep >= 3 ? <CheckCircle size={10} className="fill-current text-white stroke-[3]" /> : <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />}
                              </div>
                              <div>
                                <h4 className={`text-xs font-extrabold ${activeStep >= 3 ? "text-emerald-700" : "text-slate-400"}`}>Packet Delivered</h4>
                                <p className="text-[10px] text-slate-400 mt-0.5">Delivered safely at your designated billing point.</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="p-4 bg-rose-50 border border-rose-100 text-rose-700 rounded-md text-xs space-y-1">
                          <p className="font-extrabold flex items-center gap-1">
                            <Clock size={14} />
                            Order Cancelled
                          </p>
                          <p className="text-slate-500 font-medium">This order transaction has been cancelled. Refunds (if applicable) are credited back within 3 business days.</p>
                        </div>
                      )}

                      {/* Action buttons */}
                      <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100">
                        <button
                          onClick={() => handlePrintInvoice(order)}
                          className="flex items-center justify-center gap-1 py-2 px-3 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-extrabold rounded-md shadow-xs transition cursor-pointer"
                        >
                          <FileText size={13} />
                          Invoice
                        </button>
                        <button
                          onClick={() => handleReorder(order)}
                          className="flex items-center justify-center gap-1 py-2 px-3 bg-slate-800 hover:bg-slate-900 text-white text-xs font-extrabold rounded-md shadow-xs transition cursor-pointer"
                        >
                          <RotateCcw size={13} />
                          Re-Order
                        </button>
                      </div>

                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        )}

      </main>

      {/* =========================================================================
         PDF PRINTABLE INVOICE SHEET VIEW (renders only when printed via windows hook)
         ========================================================================= */}
      {activeInvoiceOrder && (
        <div className="hidden print:block p-8 bg-white max-w-[800px] mx-auto text-slate-900 font-sans leading-normal">
          <div className="flex justify-between items-start border-b-2 border-[#007e6f] pb-6">
            <div>
              <h1 className="text-2xl font-black text-[#007e6f]">GourmetHub Marketplace</h1>
              <p className="text-xs text-slate-400 mt-1">Multi-Vendor E-Commerce Platform</p>
            </div>
            <div className="text-right">
              <h2 className="text-xl font-bold text-slate-800">SALES INVOICE</h2>
              <p className="text-xs text-slate-500 mt-1">Invoice ID: #ORD-{10000 + activeInvoiceOrder.id}</p>
              <p className="text-xs text-slate-500">Date: {new Date(activeInvoiceOrder.createdAt).toLocaleDateString()}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 my-8 text-xs">
            <div>
              <span className="font-bold text-slate-400 uppercase text-[10px] block">Customer Details</span>
              <p className="font-extrabold text-slate-800 text-sm mt-1">{session.name}</p>
              <p className="text-slate-500">{session.email}</p>
            </div>
            <div>
              <span className="font-bold text-slate-400 uppercase text-[10px] block">Shipping Address</span>
              <p className="text-slate-650 mt-1 leading-relaxed">{activeInvoiceOrder.shippingAddress}</p>
            </div>
          </div>

          <table className="w-full border-collapse mt-8 text-xs">
            <thead>
              <tr className="border-b-2 border-slate-200 bg-slate-50 text-left font-bold text-slate-700">
                <th className="p-3">Product Name</th>
                <th className="p-3 text-center">Unit Price</th>
                <th className="p-3 text-center">Qty</th>
                <th className="p-3 text-right">Total Price</th>
              </tr>
            </thead>
            <tbody>
              {activeInvoiceOrder.items.map((item) => (
                <tr key={item.id} className="border-b border-slate-100">
                  <td className="p-3 font-semibold text-slate-800">{item.productName}</td>
                  <td className="p-3 text-center">₹{parseFloat(item.price).toFixed(2)}</td>
                  <td className="p-3 text-center">{item.quantity}</td>
                  <td className="p-3 text-right font-bold text-slate-800">
                    ₹{(parseFloat(item.price) * item.quantity).toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="flex justify-end mt-8">
            <div className="w-[280px] space-y-2.5 text-xs">
              <div className="flex justify-between text-slate-500 font-medium">
                <span>Subtotal:</span>
                <span>₹{activeInvoiceOrder.items.reduce((sum, item) => sum + parseFloat(item.price) * item.quantity, 0).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-500 font-medium">
                <span>Taxes & GST (5%):</span>
                <span>₹{(parseFloat(activeInvoiceOrder.totalAmount) - activeInvoiceOrder.items.reduce((sum, item) => sum + parseFloat(item.price) * item.quantity, 0)).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-500 font-medium border-b border-slate-100 pb-2">
                <span>Shipping cost:</span>
                <span className="text-emerald-700 font-bold">FREE</span>
              </div>
              <div className="flex justify-between font-extrabold text-slate-800 text-sm">
                <span>Total Amount Paid:</span>
                <span>₹{parseFloat(activeInvoiceOrder.totalAmount).toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 mt-16 pt-6 text-center text-[10px] text-slate-400">
            <p>Thank you for shopping on GourmetHub. All vendor terms and conditions apply.</p>
            <p className="mt-1">This is a system-generated document. No signatures are required.</p>
          </div>
        </div>
      )}

    </div>
  );
}
