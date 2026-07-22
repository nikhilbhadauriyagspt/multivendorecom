"use client";

import React, { useState, useTransition, useEffect, useRef } from "react";
import { updateOrderStatusAction, assignDeliveryBoyAction, getAllOrders, OrderStatus } from "@/actions/order";
import { 
  Eye, 
  Search, 
  Filter, 
  Loader2, 
  MapPin, 
  User, 
  Calendar, 
  DollarSign,
  AlertCircle,
  CheckCircle,
  Truck,
  Package,
  XCircle,
  ArrowUpRight,
  Printer,
  Download,
  Clock,
  Compass,
  Navigation,
  Phone,
  ShieldCheck,
  Building2,
  Receipt
} from "lucide-react";

interface OrderItem {
  id: number;
  productId: number;
  quantity: number;
  price: string;
  productName: string;
  vendorName: string;
}

interface Order {
  id: number;
  totalAmount: string;
  shippingAddress: string;
  status: OrderStatus;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  deliveryBoyId: number | null;
  deliveryBoyName: string | null;
  items: OrderItem[];
}

interface DeliveryBoy {
  id: number;
  name: string;
  phone: string | null;
  email: string;
  status: string;
  isActive: boolean;
  vehicleNumber?: string;
  licenseNumber?: string;
}

interface OrdersDashboardProps {
  initialOrders: Order[];
  deliveryBoys: DeliveryBoy[];
}

export default function OrdersDashboard({ initialOrders, deliveryBoys }: OrdersDashboardProps) {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedDriverId, setSelectedDriverId] = useState<string>("");
  
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Synthesized double-chime notification sound (Zomato/Swiggy style!)
  const playNotificationSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const playTone = (freq: number, duration: number, startTime: number) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        
        osc.type = "sine";
        osc.frequency.value = freq;
        
        gain.gain.setValueAtTime(0.3, startTime);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);
        
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        
        osc.start(startTime);
        osc.stop(startTime + duration);
      };

      const now = audioCtx.currentTime;
      playTone(587.33, 0.15, now);       // D5 note
      playTone(880.00, 0.3, now + 0.12);  // A5 note
    } catch (err) {
      console.log("Audio playback blocked or failed:", err);
    }
  };

  // Keep refs of state so the interval closure always gets the latest variables without restarting
  const ordersRef = useRef(orders);
  ordersRef.current = orders;

  const selectedOrderRef = useRef(selectedOrder);
  selectedOrderRef.current = selectedOrder;

  // Real-time Order Polling Effect (Zomato/Swiggy Auto-Refresh)
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const freshOrders = await getAllOrders();
        if (freshOrders) {
          const currentOrders = ordersRef.current;
          const currentMaxId = currentOrders.length > 0 ? Math.max(...currentOrders.map(o => o.id)) : 0;
          const freshMaxId = freshOrders.length > 0 ? Math.max(...freshOrders.map(o => o.id)) : 0;
          
          // If there is a brand new order, play the chime!
          if (freshMaxId > currentMaxId && currentMaxId > 0) {
            playNotificationSound();
          }
          
          setOrders(freshOrders);

          // If the admin has a details modal open, update its status automatically if it changed
          const activeSelected = selectedOrderRef.current;
          if (activeSelected) {
            const updatedSelected = freshOrders.find(o => o.id === activeSelected.id);
            if (updatedSelected && (
              updatedSelected.status !== activeSelected.status || 
              updatedSelected.deliveryBoyId !== activeSelected.deliveryBoyId
            )) {
              setSelectedOrder(updatedSelected);
            }
          }
        }
      } catch (err) {
        console.error("Error polling fresh orders:", err);
      }
    }, 6000); // Poll every 6 seconds for high responsiveness

    return () => clearInterval(interval);
  }, []);

  // Group orders by vendor for simple display
  const pendingOrProcessingOrders = orders.filter(
    (o) => o.status === "PENDING" || o.status === "PAID"
  );

  // Filter orders based on search and status
  const filteredOrders = orders.filter((order) => {
    const matchesSearch = 
      order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.id.toString().includes(searchTerm) ||
      order.shippingAddress.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "ALL" || order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Handle status update
  const handleUpdateStatus = (orderId: number, nextStatus: OrderStatus) => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await updateOrderStatusAction(orderId, nextStatus);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        // Update local state
        setOrders(prev => 
          prev.map(o => o.id === orderId ? { ...o, status: nextStatus } : o)
        );
        // Update selected order modal if open
        if (selectedOrder && selectedOrder.id === orderId) {
          setSelectedOrder(prev => prev ? { ...prev, status: nextStatus } : null);
        }
      }
    });
  };

  // Handle manual driver assignment
  const handleAssignDriver = (orderId: number) => {
    if (!selectedDriverId) return;
    setErrorMsg(null);
    const driverIdNum = parseInt(selectedDriverId);
    const driverObj = deliveryBoys.find(d => d.id === driverIdNum);
    
    startTransition(async () => {
      const res = await assignDeliveryBoyAction(orderId, driverIdNum);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        // Update local state
        setOrders(prev => 
          prev.map(o => o.id === orderId ? { 
            ...o, 
            status: "SHIPPED", 
            deliveryBoyId: driverIdNum,
            deliveryBoyName: driverObj ? driverObj.name : "Driver Assigned"
          } : o)
        );
        // Update modal view
        if (selectedOrder && selectedOrder.id === orderId) {
          setSelectedOrder(prev => prev ? { 
            ...prev, 
            status: "SHIPPED", 
            deliveryBoyId: driverIdNum,
            deliveryBoyName: driverObj ? driverObj.name : "Driver Assigned"
          } : null);
        }
      }
    });
  };

  // Print Invoice Generator Window
  const handlePrintInvoice = (order: Order) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const itemsHtml = order.items
      .map((item, idx) => `
        <tr style="border-bottom: 1px solid #f1f5f9;">
          <td style="padding: 12px 8px; font-weight: 600; color: #1e293b;">${idx + 1}</td>
          <td style="padding: 12px 8px;">
            <div style="font-weight: 700; color: #0f172a;">${item.productName}</div>
            <div style="font-size: 11px; color: #64748b;">Seller: ${item.vendorName}</div>
          </td>
          <td style="padding: 12px 8px; text-align: center; font-weight: 600;">${item.quantity}</td>
          <td style="padding: 12px 8px; text-align: right; font-weight: 600;">₹${parseFloat(item.price).toLocaleString("en-IN")}</td>
          <td style="padding: 12px 8px; text-align: right; font-weight: 700; color: #0f172a;">₹${(parseFloat(item.price) * item.quantity).toLocaleString("en-IN")}</td>
        </tr>
      `).join("");

    const total = parseFloat(order.totalAmount);
    const tax = Math.round(total * 0.18 * 100) / 100; // 18% GST estimate
    const subtotal = total - tax;

    printWindow.document.write(`
      <html>
        <head>
          <title>Invoice - #ORD-${10000 + order.id}</title>
          <style>
            body { font-family: 'Inter', sans-serif; margin: 40px; color: #334155; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; }
            .logo { font-size: 24px; font-weight: 800; color: #0f172a; }
            .invoice-details { text-align: right; }
            .addresses { display: flex; justify-content: space-between; margin-top: 30px; margin-bottom: 30px; }
            .address-box { width: 45%; }
            .table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            .th { background-color: #f8fafc; padding: 12px 8px; font-size: 11px; text-transform: uppercase; color: #475569; font-weight: 700; text-align: left; }
            .totals { float: right; width: 300px; margin-top: 30px; border-top: 2px solid #e2e8f0; padding-top: 15px; }
            .total-row { display: flex; justify-content: space-between; margin-bottom: 8px; font-size: 13px; }
          </style>
        </head>
        <body onload="window.print()">
          <div class="header">
            <div>
              <div class="logo">PRINTER E-COMMERCE</div>
              <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Premium Multi-Vendor Printing Marketplace</div>
            </div>
            <div class="invoice-details">
              <div style="font-size: 18px; font-weight: 800; color: #0f172a;">TAX INVOICE</div>
              <div style="font-size: 12px; margin-top: 6px;"><strong>Invoice No:</strong> #INV-${10000 + order.id}</div>
              <div style="font-size: 12px;"><strong>Order Date:</strong> ${new Date(order.createdAt).toLocaleDateString("en-IN")}</div>
            </div>
          </div>
          
          <div class="addresses">
            <div class="address-box">
              <h4 style="margin: 0 0 8px 0; font-size: 11px; text-transform: uppercase; color: #64748b;">Customer Details</h4>
              <strong style="color: #0f172a; font-size: 14px;">${order.customerName}</strong>
              <div style="font-size: 12px; color: #475569; margin-top: 4px;">Email: ${order.customerEmail}</div>
            </div>
            <div class="address-box" style="text-align: right;">
              <h4 style="margin: 0 0 8px 0; font-size: 11px; text-transform: uppercase; color: #64748b;">Shipping Address</h4>
              <div style="font-size: 12px; color: #475569; line-height: 1.5;">${order.shippingAddress}</div>
            </div>
          </div>
          
          <table class="table">
            <thead>
              <tr>
                <th class="th" style="width: 50px;">S.No</th>
                <th class="th">Product Detail</th>
                <th class="th" style="text-align: center; width: 60px;">Qty</th>
                <th class="th" style="text-align: right; width: 100px;">Price</th>
                <th class="th" style="text-align: right; width: 120px;">Total</th>
              </tr>
            </thead>
            <tbody>
              ${itemsHtml}
            </tbody>
          </table>
          
          <div class="totals">
            <div class="total-row">
              <span style="color: #64748b;">Subtotal (excl. Tax)</span>
              <strong style="color: #334155;">₹${subtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong>
            </div>
            <div class="total-row">
              <span style="color: #64748b;">GST (18% Integrated)</span>
              <strong style="color: #334155;">₹${tax.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong>
            </div>
            <div class="total-row" style="font-size: 16px; margin-top: 10px; border-top: 1px dashed #cbd5e1; padding-top: 10px;">
              <span style="color: #0f172a; font-weight: 800;">Grand Total</span>
              <strong style="color: #0f172a; font-weight: 800;">₹${total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</strong>
            </div>
          </div>
          
          <div style="margin-top: 120px; font-size: 11px; color: #94a3b8; text-align: center; border-top: 1px solid #f1f5f9; padding-top: 20px;">
            This is a computer-generated invoice. No physical signature is required.
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Group items in order by vendor to show marketplace distribution
  const groupItemsByVendor = (items: OrderItem[]) => {
    const map: Record<string, OrderItem[]> = {};
    items.forEach((item) => {
      if (!map[item.vendorName]) {
        map[item.vendorName] = [];
      }
      map[item.vendorName].push(item);
    });
    return map;
  };

  // Helper for Status color pills
  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return <span className="bg-amber-50 text-amber-700 font-extrabold px-2.5 py-1 rounded text-[10px] tracking-wide border border-amber-100 uppercase">Awaiting Payment</span>;
      case "PAID":
        return <span className="bg-blue-50 text-blue-700 font-extrabold px-2.5 py-1 rounded text-[10px] tracking-wide border border-blue-100 uppercase">Paid / In Prep</span>;
      case "SHIPPED":
        return <span className="bg-indigo-50 text-indigo-700 font-extrabold px-2.5 py-1 rounded text-[10px] tracking-wide border border-indigo-100 uppercase">Out for Delivery</span>;
      case "DELIVERED":
        return <span className="bg-emerald-50 text-emerald-700 font-extrabold px-2.5 py-1 rounded text-[10px] tracking-wide border border-emerald-100 uppercase">Completed</span>;
      case "CANCELLED":
        return <span className="bg-rose-50 text-rose-700 font-extrabold px-2.5 py-1 rounded text-[10px] tracking-wide border border-rose-100 uppercase">Cancelled</span>;
      default:
        return <span className="bg-slate-50 text-slate-700 font-extrabold px-2.5 py-1 rounded text-[10px] border border-slate-100 uppercase">{status}</span>;
    }
  };

  // Get active delivery boys
  const activeDeliveryBoys = deliveryBoys.filter(d => d.status === "APPROVED" && d.isActive);

  return (
    <div className="space-y-6">
      
      {/* 1. BOLD ALERTS PANEL FOR NEW ORDERS (Non-dev friendly) */}
      {pendingOrProcessingOrders.length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-lg p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm animate-pulse">
          <div className="flex items-center gap-3.5">
            <div className="bg-amber-500 text-white p-2.5 rounded-full shadow-xs">
              <AlertCircle size={20} />
            </div>
            <div>
              <h3 className="font-extrabold text-slate-800 text-sm 2xl:text-base">New Orders Pending Attention!</h3>
              <p className="text-slate-600 text-xs mt-0.5 font-medium">There are {pendingOrProcessingOrders.length} orders that need to be processed or assigned to delivery riders.</p>
            </div>
          </div>
          <button 
            onClick={() => setStatusFilter("PAID")}
            className="bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-md shadow-xs transition cursor-pointer"
          >
            Show Pending Paid Orders
          </button>
        </div>
      )}

      {/* Error Message banner */}
      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-150 text-rose-700 rounded-md text-xs font-semibold flex items-center gap-2.5 shadow-xs">
          <AlertCircle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* 2. FILTERS & SEARCH CONTROL BAR */}
      <div className="bg-white border border-slate-200/60 shadow-xs rounded-lg p-5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-5">
        
        {/* Search Input */}
        <div className="relative max-w-md w-full">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400">
            <Search size={15} />
          </span>
          <input
            type="text"
            placeholder="Search Order ID, Customer name, email or address..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-10 pr-4 py-3 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 focus:outline-none transition"
          />
        </div>

        {/* Filter Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: "All Orders", key: "ALL" },
            { label: "Pending Payment", key: "PENDING" },
            { label: "Processing (Paid)", key: "PAID" },
            { label: "Out for Delivery", key: "SHIPPED" },
            { label: "Delivered", key: "DELIVERED" },
            { label: "Cancelled", key: "CANCELLED" }
          ].map((item) => (
            <button
              key={item.key}
              onClick={() => setStatusFilter(item.key)}
              className={`px-3.5 py-2.5 rounded-md text-xs font-bold transition duration-150 cursor-pointer ${
                statusFilter === item.key
                  ? "bg-slate-800 text-white shadow-xs"
                  : "bg-slate-50 border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-100"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3. MAIN ORDERS LISTING TABLE */}
      <div className="bg-white border border-slate-200/60 shadow-sm rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/60 border-b border-slate-150 text-[10px] 2xl:text-xs font-extrabold uppercase text-slate-400 tracking-wider">
                <th className="p-4 pl-6">Order ID</th>
                <th className="p-4">Customer Details</th>
                <th className="p-4">Date & Time</th>
                <th className="p-4">Fulfillment Partners</th>
                <th className="p-4">Total Amount</th>
                <th className="p-4">Current Status</th>
                <th className="p-4 text-center pr-6">Operations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-16 text-center text-slate-400 text-xs font-medium">
                    No order transactions matches the selection.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const oDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                  });

                  // Extract list of unique vendors for this order
                  const vendorNames = Array.from(new Set(order.items.map(i => i.vendorName)));

                  return (
                    <tr key={order.id} className="hover:bg-slate-50/20 transition text-xs 2xl:text-sm">
                      <td className="p-4 pl-6 font-extrabold text-slate-800">
                        #ORD-{10000 + order.id}
                      </td>
                      <td className="p-4">
                        <div className="leading-tight">
                          <p className="font-bold text-slate-800">{order.customerName}</p>
                          <span className="text-[10px] text-slate-400 font-medium">{order.customerEmail}</span>
                        </div>
                      </td>
                      <td className="p-4 text-slate-500 font-medium">{oDate}</td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-1">
                          {vendorNames.map((v, i) => (
                            <span key={i} className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[9px] font-bold border border-slate-200/50">
                              {v}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-4 font-bold text-slate-900">
                        ₹{parseFloat(order.totalAmount).toLocaleString("en-IN")}
                      </td>
                      <td className="p-4">
                        {getStatusBadge(order.status)}
                      </td>
                      <td className="p-4 text-center pr-6">
                        <button
                          onClick={() => {
                            setSelectedOrder(order);
                            setSelectedDriverId(order.deliveryBoyId ? order.deliveryBoyId.toString() : "");
                          }}
                          className="px-3 py-1.5 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded text-slate-700 font-bold text-[10px] uppercase tracking-wider inline-flex items-center gap-1.5 transition shadow-2xs cursor-pointer"
                        >
                          <Eye size={12} className="text-slate-500" />
                          View Order
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* =========================================================================
         4. ULTRA-PREMIUM ORDER DETAILS AUDIT PANEL (MODAL SHEET)
         ========================================================================= */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 shadow-2xl rounded-xl max-w-4xl w-full p-6 space-y-6 animate-in zoom-in-95 duration-200 max-h-[95vh] overflow-y-auto relative">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">Fulfillment Hub</span>
                <h2 className="text-lg 2xl:text-xl font-extrabold text-slate-800 mt-1">Order #ORD-{10000 + selectedOrder.id}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handlePrintInvoice(selectedOrder)}
                  className="bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 px-3.5 py-2 rounded-md font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
                >
                  <Printer size={13} className="text-slate-500" />
                  Print Invoice
                </button>
                <button
                  onClick={() => setSelectedOrder(null)}
                  className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3.5 py-2 rounded-md font-bold text-xs transition cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>

            {/* A. VISUAL TIMELINE / PROGRESS TRACKER (Zomato/Swiggy Style) */}
            <div className="bg-slate-50 border border-slate-200/50 rounded-lg p-5">
              <h4 className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px] text-left mb-4 flex items-center gap-1.5">
                <Clock size={12} className="text-[#007e6f]" />
                Order Journey Progress
              </h4>
              
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-center relative">
                {[
                  { label: "Placed", key: "PENDING", desc: "Order recorded in system" },
                  { label: "Paid & Confirmed", key: "PAID", desc: "Payment received" },
                  { label: "Driver Allotted", key: "DRIVER_ASSIGN", desc: "Delivery partner assigned" },
                  { label: "Out for Delivery", key: "SHIPPED", desc: "In transit to destination" },
                  { label: "Delivered", key: "DELIVERED", desc: "Handover completed" }
                ].map((step, idx) => {
                  let isCurrent = false;
                  let isCompleted = false;

                  const orderStatus = selectedOrder.status;
                  const hasDriver = selectedOrder.deliveryBoyId !== null;

                  if (step.key === "DRIVER_ASSIGN") {
                    isCompleted = hasDriver || orderStatus === "SHIPPED" || orderStatus === "DELIVERED";
                    isCurrent = hasDriver && orderStatus === "PAID";
                  } else {
                    const statusRank: Record<OrderStatus, number> = {
                      "PENDING": 1,
                      "PAID": 2,
                      "SHIPPED": 4,
                      "DELIVERED": 5,
                      "CANCELLED": 0
                    };
                    const stepRank = idx + 1 + (idx >= 2 ? 1 : 0); // adjust index to make space for driver_assign
                    const currentRank = statusRank[orderStatus];

                    isCompleted = currentRank >= stepRank && orderStatus !== "CANCELLED";
                    isCurrent = currentRank === stepRank && orderStatus !== "CANCELLED";
                  }

                  if (selectedOrder.status === "CANCELLED") {
                    isCompleted = false;
                    isCurrent = false;
                  }

                  return (
                    <div key={idx} className="flex flex-col items-center space-y-1">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center border font-bold text-xs shadow-2xs transition ${
                        isCompleted 
                          ? "bg-emerald-500 border-emerald-500 text-white" 
                          : isCurrent 
                            ? "bg-indigo-600 border-indigo-600 text-white animate-pulse" 
                            : "bg-white border-slate-200 text-slate-400"
                      }`}>
                        {isCompleted ? "✓" : idx + 1}
                      </div>
                      <span className={`text-[11px] font-bold ${isCurrent ? "text-indigo-600" : isCompleted ? "text-emerald-700" : "text-slate-500"}`}>{step.label}</span>
                      <span className="text-[9px] text-slate-400 hidden md:block max-w-[120px] mx-auto leading-tight">{step.desc}</span>
                    </div>
                  );
                })}
              </div>

              {selectedOrder.status === "CANCELLED" && (
                <div className="mt-4 bg-rose-50 border border-rose-100 text-rose-700 rounded-md p-3.5 text-center text-xs font-bold uppercase tracking-wider">
                  ⚠️ This order was cancelled.
                </div>
              )}
            </div>

            {/* B. MULTI-VENDOR SPLIT fulfillment (Flipkart Style) */}
            <div className="space-y-3">
              <h4 className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px] border-b border-slate-100 pb-1.5 flex items-center gap-1.5">
                <Building2 size={13} className="text-[#007e6f]" />
                Fulfillment by Vendor
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(groupItemsByVendor(selectedOrder.items)).map(([vendor, items]) => (
                  <div key={vendor} className="bg-slate-50 border border-slate-200/60 rounded-lg p-4 space-y-3 shadow-3xs">
                    <div className="flex items-center justify-between border-b border-slate-200/50 pb-2">
                      <strong className="text-slate-800 font-extrabold text-xs">{vendor}</strong>
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 text-[9px] font-extrabold px-1.5 py-0.5 rounded tracking-wide uppercase">
                        READY FOR TRANSIT
                      </span>
                    </div>
                    
                    <div className="space-y-2">
                      {items.map((item) => (
                        <div key={item.id} className="flex justify-between items-center text-xs">
                          <div>
                            <p className="font-bold text-slate-800 leading-tight">{item.productName}</p>
                            <span className="text-[10px] text-slate-400 font-medium">Qty: {item.quantity}</span>
                          </div>
                          <strong className="text-slate-700">₹{(parseFloat(item.price) * item.quantity).toLocaleString("en-IN")}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* C. CUSTOMER & DELIVERY MAP OVERLAY */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              
              {/* Delivery Assignment Panel */}
              <div className="space-y-3">
                <h4 className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px] flex items-center gap-1.5 border-b border-slate-100 pb-1.5">
                  <User size={13} className="text-[#007e6f]" />
                  Delivery Partner Allocation
                </h4>

                {selectedOrder.deliveryBoyId ? (
                  <div className="bg-emerald-50/40 border border-emerald-200/60 rounded-lg p-4 flex items-center justify-between gap-4 shadow-3xs">
                    <div className="flex items-center gap-3">
                      <div className="bg-emerald-500 text-white p-2 rounded-full shadow-xs">
                        <Truck size={16} />
                      </div>
                      <div>
                        <strong className="text-slate-800 font-bold text-sm block">{selectedOrder.deliveryBoyName}</strong>
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Assigned Rider (Active)</span>
                      </div>
                    </div>
                    <a 
                      href={`tel:${deliveryBoys.find(d => d.id === selectedOrder.deliveryBoyId)?.phone || ""}`}
                      className="p-2 border border-emerald-300 rounded hover:bg-emerald-100 text-emerald-700 transition"
                    >
                      <Phone size={14} />
                    </a>
                  </div>
                ) : selectedOrder.status === "CANCELLED" || selectedOrder.status === "DELIVERED" ? (
                  <p className="text-xs text-slate-400 font-medium italic">Rider assignment not applicable for this status.</p>
                ) : (
                  <div className="bg-slate-50 border border-slate-200/60 rounded-lg p-4 space-y-4">
                    <p className="text-xs text-slate-500 font-medium">Assign a verified delivery boy to dispatch this order:</p>
                    
                    <div className="flex gap-2">
                      <select
                        value={selectedDriverId}
                        onChange={(e) => setSelectedDriverId(e.target.value)}
                        className="w-full text-xs text-slate-800 bg-white border border-slate-200 rounded p-2 focus:outline-none"
                      >
                        <option value="">Select Delivery Rider...</option>
                        {activeDeliveryBoys.map((driver) => (
                          <option key={driver.id} value={driver.id}>
                            {driver.name} ({driver.vehicleNumber})
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => handleAssignDriver(selectedOrder.id)}
                        disabled={!selectedDriverId || isPending}
                        className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-xs px-4 py-2 rounded shadow-xs transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
                      >
                        {isPending ? <Loader2 size={13} className="animate-spin" /> : <ShieldCheck size={13} />}
                        Assign Rider
                      </button>
                    </div>
                    {activeDeliveryBoys.length === 0 && (
                      <span className="text-[10px] text-amber-600 font-bold block">⚠️ No active delivery riders online right now.</span>
                    )}
                  </div>
                )}

                {/* Buyer Card */}
                <div className="bg-slate-50 border border-slate-200/60 rounded-lg p-4 space-y-2">
                  <h5 className="font-extrabold text-slate-700 text-[10px] uppercase">Buyer Details & Shipping Address</h5>
                  <div className="text-xs leading-relaxed">
                    <p className="font-bold text-slate-800">{selectedOrder.customerName}</p>
                    <p className="text-slate-500 font-medium">{selectedOrder.customerEmail}</p>
                    <p className="text-slate-600 mt-2 font-medium bg-white p-2 border border-slate-100 rounded shadow-3xs">{selectedOrder.shippingAddress}</p>
                  </div>
                </div>
              </div>

              {/* D. LIVE GPS ROUTE MAP SIMULATOR (Swiggy Style UI component) */}
              <div className="space-y-3">
                <h4 className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px] flex items-center gap-1.5 border-b border-slate-100 pb-1.5">
                  <Compass size={13} className="text-[#007e6f]" />
                  Live Route Simulation Tracker
                </h4>

                <div className="bg-slate-900 text-slate-100 rounded-lg p-4 aspect-video relative overflow-hidden flex flex-col justify-between shadow-lg border border-slate-800">
                  {/* Grid overlay */}
                  <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:24px_24px] opacity-15"></div>

                  <div className="z-10 flex justify-between items-start">
                    <span className="bg-indigo-500 text-white font-extrabold text-[8px] px-1.5 py-0.5 rounded tracking-wide uppercase flex items-center gap-1">
                      <Navigation size={8} className="animate-bounce" />
                      GPS Connected
                    </span>
                    <span className="text-[9px] text-slate-400 font-mono">Simulated Coordinates</span>
                  </div>

                  {/* Visual Map graphics (SVG/CSS route) */}
                  <div className="absolute inset-0 flex items-center justify-center p-8 z-0">
                    <svg className="w-full h-full text-slate-800" viewBox="0 0 300 150">
                      {/* Route Path */}
                      <path 
                        d="M 40,110 Q 150,20 260,70" 
                        fill="none" 
                        stroke="#007e6f" 
                        strokeWidth="3" 
                        strokeDasharray="6,6"
                        className="animate-[dash_10s_linear_infinite]"
                      />
                      
                      {/* Vendor Store Pin */}
                      <circle cx="40" cy="110" r="5" fill="#f59e0b" />
                      <text x="35" y="125" fill="#f59e0b" fontSize="8" fontWeight="bold">Store Shop</text>

                      {/* Customer Home Pin */}
                      <circle cx="260" cy="70" r="5" fill="#10b981" />
                      <text x="235" y="60" fill="#10b981" fontSize="8" fontWeight="bold">Customer Home</text>

                      {/* Moving Rider icon */}
                      {selectedOrder.status === "SHIPPED" && (
                        <g>
                          <circle cx="150" cy="55" r="7" fill="#6366f1" className="animate-ping" />
                          <circle cx="150" cy="55" r="5" fill="#4f46e5" />
                          <text x="145" y="42" fill="#818cf8" fontSize="8" fontWeight="bold">Rider</text>
                        </g>
                      )}
                    </svg>
                  </div>

                  <div className="z-10 bg-slate-950/80 p-2.5 rounded border border-slate-800 text-[10px] space-y-1 backdrop-blur-xs">
                    <p className="font-bold text-white">Transit details:</p>
                    <p className="text-slate-400">
                      {selectedOrder.status === "SHIPPED" 
                        ? `🛵 Rider ${selectedOrder.deliveryBoyName || ""} is in transit to buyer.` 
                        : selectedOrder.status === "DELIVERED"
                          ? "✅ Package delivered successfully."
                          : "💤 Awaiting packaging and rider dispatch."}
                    </p>
                  </div>
                </div>
              </div>

            </div>

            {/* E. FOOTER ACTIONS BAR */}
            <div className="border-t border-slate-100 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Update Overall Order Status</span>
                {isPending && <span className="text-[10px] text-indigo-600 font-semibold animate-pulse block">Updating database...</span>}
              </div>

              <div className="flex flex-wrap gap-2">
                {selectedOrder.status !== "CANCELLED" && selectedOrder.status !== "DELIVERED" ? (
                  <>
                    {selectedOrder.status === "PENDING" && (
                      <button
                        onClick={() => handleUpdateStatus(selectedOrder.id, "PAID")}
                        disabled={isPending}
                        className="px-4 py-2.5 rounded-md bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle size={13} />
                        Mark as Paid (Confirm Order)
                      </button>
                    )}
                    {selectedOrder.status === "PAID" && (
                      <button
                        onClick={() => handleUpdateStatus(selectedOrder.id, "SHIPPED")}
                        disabled={isPending}
                        className="px-4 py-2.5 rounded-md bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Truck size={13} />
                        Mark as Shipped (Out for Delivery)
                      </button>
                    )}
                    {selectedOrder.status === "SHIPPED" && (
                      <button
                        onClick={() => handleUpdateStatus(selectedOrder.id, "DELIVERED")}
                        disabled={isPending}
                        className="px-4 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <Package size={13} />
                        Mark as Delivered (Complete Order)
                      </button>
                    )}
                    
                    <button
                      onClick={() => handleUpdateStatus(selectedOrder.id, "CANCELLED")}
                      disabled={isPending}
                      className="px-4 py-2.5 rounded-md border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:bg-slate-50 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <XCircle size={13} />
                      Cancel Order
                    </button>
                  </>
                ) : (
                  <span className="text-slate-500 text-xs font-bold border border-slate-200 px-4 py-2.5 rounded bg-slate-50 block shadow-3xs uppercase tracking-wide">
                    {selectedOrder.status === "CANCELLED" ? "❌ Order Cancelled (Locked)" : "✅ Order Completed & Delivered"}
                  </span>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
