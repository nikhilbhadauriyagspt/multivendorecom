"use client";

import React, { useState, useTransition } from "react";
import { updateOrderStatusAction, assignDeliveryBoyAction, updateOrderTrackingAction, OrderStatus } from "@/actions/order";
import { 
  ArrowLeft,
  Printer, 
  Clock, 
  Building2, 
  User, 
  Phone, 
  ShieldCheck, 
  Compass, 
  Navigation, 
  CheckCircle, 
  Truck, 
  Package, 
  XCircle, 
  Loader2,
  Calendar,
  DollarSign,
  AlertCircle
} from "lucide-react";
import Link from "next/link";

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
  riderLat: number | null;
  riderLng: number | null;
  deliveryType?: string;
  courierName?: string | null;
  trackingId?: string | null;
  estimatedDelivery?: string | null;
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

interface OrderDetailsViewProps {
  initialOrder: Order;
  deliveryBoys: DeliveryBoy[];
}

export default function OrderDetailsView({ initialOrder, deliveryBoys }: OrderDetailsViewProps) {
  const [order, setOrder] = useState<Order>(initialOrder);
  const [selectedDriverId, setSelectedDriverId] = useState<string>(
    order.deliveryBoyId ? order.deliveryBoyId.toString() : ""
  );
  
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [deliveryType, setDeliveryType] = useState(order.deliveryType || "HYPERLOCAL");
  const [courierName, setCourierName] = useState(order.courierName || "");
  const [trackingId, setTrackingId] = useState(order.trackingId || "");
  const [estimatedDelivery, setEstimatedDelivery] = useState(order.estimatedDelivery || "");

  const handleUpdateTracking = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const res = await updateOrderTrackingAction(
        order.id,
        deliveryType,
        deliveryType === "COURIER" ? courierName : null,
        deliveryType === "COURIER" ? trackingId : null,
        deliveryType === "COURIER" ? estimatedDelivery : null
      );
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setSuccessMsg("Tracking information updated successfully!");
        setOrder(prev => ({
          ...prev,
          deliveryType,
          courierName: deliveryType === "COURIER" ? courierName : null,
          trackingId: deliveryType === "COURIER" ? trackingId : null,
          estimatedDelivery: deliveryType === "COURIER" ? estimatedDelivery : null,
          status: deliveryType === "COURIER" ? "SHIPPED" : prev.status
        }));
      }
    });
  };

  // Group items by vendor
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

  // Status pills helper
  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return <span className="bg-amber-50 text-amber-700 font-extrabold px-3 py-1 rounded-full text-[10px] tracking-wide border border-amber-100 uppercase shadow-3xs">Awaiting Payment</span>;
      case "PAID":
        return <span className="bg-blue-50 text-blue-700 font-extrabold px-3 py-1 rounded-full text-[10px] tracking-wide border border-blue-100 uppercase shadow-3xs">Paid / In Prep</span>;
      case "SHIPPED":
        return <span className="bg-indigo-50 text-indigo-700 font-extrabold px-3 py-1 rounded-full text-[10px] tracking-wide border border-indigo-100 uppercase shadow-3xs">Out for Delivery</span>;
      case "DELIVERED":
        return <span className="bg-emerald-50 text-emerald-700 font-extrabold px-3 py-1 rounded-full text-[10px] tracking-wide border border-emerald-100 uppercase shadow-3xs">Completed</span>;
      case "CANCELLED":
        return <span className="bg-rose-50 text-rose-700 font-extrabold px-3 py-1 rounded-full text-[10px] tracking-wide border border-rose-100 uppercase shadow-3xs">Cancelled</span>;
      default:
        return <span className="bg-slate-50 text-slate-700 font-extrabold px-3 py-1 rounded-full text-[10px] border border-slate-100 uppercase">{status}</span>;
    }
  };

  // Assign Driver Action
  const handleAssignDriver = () => {
    if (!selectedDriverId) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const res = await assignDeliveryBoyAction(order.id, parseInt(selectedDriverId));
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        const assignedRider = deliveryBoys.find(d => d.id === parseInt(selectedDriverId));
        setOrder(prev => ({
          ...prev,
          deliveryBoyId: parseInt(selectedDriverId),
          deliveryBoyName: assignedRider ? assignedRider.name : "Assigned Rider",
          status: "SHIPPED"
        }));
        setSuccessMsg("Delivery rider successfully assigned!");
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    });
  };

  // Update overall Order Status
  const handleUpdateStatus = (nextStatus: OrderStatus) => {
    setErrorMsg(null);
    setSuccessMsg(null);

    startTransition(async () => {
      const res = await updateOrderStatusAction(order.id, nextStatus);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setOrder(prev => ({ ...prev, status: nextStatus }));
        setSuccessMsg(`Order status successfully updated to ${nextStatus}!`);
        setTimeout(() => setSuccessMsg(null), 3000);
      }
    });
  };

  // Print Invoice Action
  const handlePrintInvoice = () => {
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
              <div class="logo">Gourmet Hub</div>
              <div style="font-size: 12px; color: #64748b; margin-top: 4px;">Premium Ordering & Delivery Marketplace</div>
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

  const activeDeliveryBoys = deliveryBoys.filter(d => d.status === "APPROVED");

  return (
    <div className="space-y-6 max-w-[1200px] mx-auto p-4 md:p-8 font-sans">
      
      {/* Top action header: Back, title, print invoice */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200/60 pb-5">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/orders"
            className="p-2 border border-slate-200 hover:bg-slate-50 text-slate-505 hover:text-slate-800 rounded-md transition shadow-2xs flex items-center justify-center cursor-pointer"
            title="Go back to orders list"
          >
            <ArrowLeft size={16} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">Fulfillment Hub</span>
              {getStatusBadge(order.status)}
            </div>
            <h1 className="text-xl md:text-2xl font-extrabold text-slate-800 mt-1">Order #ORD-{10000 + order.id}</h1>
            <p className="text-slate-400 text-xs mt-0.5">Placed on {new Date(order.createdAt).toLocaleString("en-IN")}</p>
          </div>
        </div>

        <button
          onClick={handlePrintInvoice}
          className="bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 px-4 py-2.5 rounded-md font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer shadow-2xs"
        >
          <Printer size={14} className="text-slate-500" />
          Print Invoice Receipt
        </button>
      </div>

      {/* Alert states */}
      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-100 text-rose-700 rounded-md text-xs font-semibold flex items-center gap-2">
          <AlertCircle size={15} />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-md text-xs font-semibold flex items-center gap-2">
          <CheckCircle size={15} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Timeline flow */}
      <div className="bg-white border border-slate-200/60 shadow-xs rounded-xl p-6">
        <h4 className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px] mb-6 flex items-center gap-2 border-b border-slate-100 pb-2">
          <Clock size={14} className="text-[#007e6f]" />
          Order Delivery Timeline Status
        </h4>
        
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-center relative">
          {[
            { label: "Placed", key: "PENDING", desc: "Order recorded" },
            { label: "Paid & Confirmed", key: "PAID", desc: "Payment verified" },
            { label: "Driver Allotted", key: "DRIVER_ASSIGN", desc: "Rider assigned" },
            { label: "Out for Delivery", key: "SHIPPED", desc: "In transit" },
            { label: "Delivered", key: "DELIVERED", desc: "Handover complete" }
          ].map((step, idx) => {
            let isCurrent = false;
            let isCompleted = false;

            const orderStatus = order.status;
            const hasDriver = order.deliveryBoyId !== null;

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
              const stepRank = idx + 1 + (idx >= 2 ? 1 : 0);
              const currentRank = statusRank[orderStatus];

              isCompleted = currentRank >= stepRank && orderStatus !== "CANCELLED";
              isCurrent = currentRank === stepRank && orderStatus !== "CANCELLED";
            }

            if (order.status === "CANCELLED") {
              isCompleted = false;
              isCurrent = false;
            }

            return (
              <div key={idx} className="flex flex-col items-center space-y-1.5">
                <div className={`w-9 h-9 rounded-full flex items-center justify-center border font-bold text-xs shadow-2xs transition ${
                  isCompleted 
                    ? "bg-emerald-500 border-emerald-500 text-white" 
                    : isCurrent 
                      ? "bg-indigo-600 border-indigo-600 text-white animate-pulse" 
                      : "bg-slate-50 border-slate-200 text-slate-400"
                }`}>
                  {isCompleted ? "✓" : idx + 1}
                </div>
                <span className={`text-[11px] font-bold ${isCurrent ? "text-indigo-600" : isCompleted ? "text-emerald-700" : "text-slate-500"}`}>{step.label}</span>
                <span className="text-[9px] text-slate-400 hidden md:block max-w-[120px] mx-auto leading-tight">{step.desc}</span>
              </div>
            );
          })}
        </div>

        {order.status === "CANCELLED" && (
          <div className="mt-6 bg-rose-50 border border-rose-100 text-rose-700 rounded-md p-4 text-center text-xs font-bold uppercase tracking-wider">
            ⚠️ This order was cancelled.
          </div>
        )}
      </div>

      {/* Grouped items by Vendor */}
      <div className="bg-white border border-slate-200/60 shadow-xs rounded-xl p-6 space-y-4">
        <h4 className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px] border-b border-slate-100 pb-2 flex items-center gap-2">
          <Building2 size={14} className="text-[#007e6f]" />
          Split Vendor Shipment Summary
        </h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(groupItemsByVendor(order.items)).map(([vendor, items]) => (
            <div key={vendor} className="bg-slate-50/50 border border-slate-200/60 rounded-xl p-5 space-y-3 shadow-3xs">
              <div className="flex items-center justify-between border-b border-slate-200/50 pb-2">
                <strong className="text-slate-800 font-extrabold text-xs">{vendor}</strong>
                <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 text-[9px] font-extrabold px-1.5 py-0.5 rounded tracking-wide uppercase">
                  Ready to Ship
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

      {/* Logistics Mode Switcher */}
      <div className="bg-slate-100 p-2.5 rounded-xl border border-slate-200/60 flex items-center justify-between gap-4">
        <span className="text-xs font-bold text-slate-800 uppercase tracking-wider pl-2">Logistics Fulfillment Mode:</span>
        <div className="flex gap-1.5">
          <button
            onClick={() => { setDeliveryType("HYPERLOCAL"); }}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
              deliveryType === "HYPERLOCAL"
                ? "bg-[#007e6f] text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-550 hover:text-slate-800"
            }`}
          >
            🛵 Hyperlocal Rider (Zepto/Food)
          </button>
          <button
            onClick={() => { setDeliveryType("COURIER"); }}
            className={`px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer ${
              deliveryType === "COURIER"
                ? "bg-[#007e6f] text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-550 hover:text-slate-800"
            }`}
          >
            📦 Courier Shipping (Flipkart/3PL)
          </button>
        </div>
      </div>

      {/* Logistics Partner Allocation and Buyer address */}
      {deliveryType === "HYPERLOCAL" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Rider allocation */}
          <div className="bg-white border border-slate-200/60 shadow-xs rounded-xl p-6 space-y-4">
            <h4 className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px] flex items-center gap-2 border-b border-slate-100 pb-2">
              <User size={14} className="text-[#007e6f]" />
              Delivery Rider Allocation
            </h4>

            {order.deliveryBoyId ? (
              <div className="bg-emerald-50/40 border border-emerald-200/60 rounded-xl p-5 flex items-center justify-between gap-4 shadow-3xs">
                <div className="flex items-center gap-3">
                  <div className="bg-emerald-500 text-white p-2.5 rounded-full shadow-xs">
                    <Truck size={18} />
                  </div>
                  <div>
                    <strong className="text-slate-800 font-bold text-sm block">{order.deliveryBoyName}</strong>
                    <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Assigned Rider (Active)</span>
                  </div>
                </div>
                <a 
                  href={`tel:${deliveryBoys.find(d => d.id === order.deliveryBoyId)?.phone || ""}`}
                  className="p-2 border border-emerald-300 rounded hover:bg-emerald-100 text-emerald-700 transition"
                >
                  <Phone size={14} />
                </a>
              </div>
            ) : order.status === "CANCELLED" || order.status === "DELIVERED" ? (
              <p className="text-xs text-slate-400 font-medium italic">Rider assignment not applicable for this status.</p>
            ) : (
              <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-5 space-y-4">
                <p className="text-xs text-slate-500 font-medium">Assign a verified delivery boy to dispatch this order:</p>
                
                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={selectedDriverId}
                    onChange={(e) => setSelectedDriverId(e.target.value)}
                    className="w-full text-xs text-slate-800 bg-white border border-slate-200 rounded p-2.5 focus:outline-none"
                  >
                    <option value="">Select Delivery Rider...</option>
                    {activeDeliveryBoys.map((driver) => (
                      <option key={driver.id} value={driver.id}>
                        {driver.name} ({driver.vehicleNumber || "No Vehicle"})
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleAssignDriver}
                    disabled={!selectedDriverId || isPending}
                    className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-xs px-4 py-2.5 rounded shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap"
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

            {/* Buyer Details */}
            <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-5 space-y-2">
              <h5 className="font-extrabold text-slate-700 text-[10px] uppercase">Buyer Details & Shipping Address</h5>
              <div className="text-xs leading-relaxed">
                <p className="font-bold text-slate-800">{order.customerName}</p>
                <p className="text-slate-500 font-medium">{order.customerEmail}</p>
                <p className="text-slate-600 mt-2 font-medium bg-white p-3 border border-slate-100 rounded-lg shadow-3xs">{order.shippingAddress}</p>
              </div>
            </div>
          </div>

          {/* GPS Live Track Simulation */}
          <div className="bg-white border border-slate-200/60 shadow-xs rounded-xl p-6 space-y-4">
            <h4 className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px] flex items-center gap-2 border-b border-slate-100 pb-2">
              <Compass size={14} className="text-[#007e6f]" />
              Live GPS Map Tracker
            </h4>

            <div className="bg-slate-900 text-slate-100 rounded-xl p-5 aspect-video relative overflow-hidden flex flex-col justify-between shadow-lg border border-slate-800">
              {/* Real Map Integration */}
              <div className="absolute inset-0 z-0">
                {order.riderLat && order.riderLng ? (
                  <iframe
                    width="100%"
                    height="100%"
                    frameBorder="0"
                    scrolling="no"
                    marginHeight={0}
                    marginWidth={0}
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${order.riderLng - 0.005}%2C${order.riderLat - 0.005}%2C${order.riderLng + 0.005}%2C${order.riderLat + 0.005}&layer=mapnik&marker=${order.riderLat}%2C${order.riderLng}`}
                    className="rounded-xl filter invert opacity-80"
                  />
                ) : (
                  <div className="w-full h-full bg-slate-950 flex flex-col items-center justify-center text-slate-500 space-y-2 p-4 text-center">
                    <Navigation size={24} className="text-slate-750 animate-pulse" />
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Awaiting Rider GPS Coordinates</p>
                    <p className="text-[10px] text-slate-650 max-w-xs leading-normal">
                      {order.status === "SHIPPED"
                        ? "🛵 Rider is in transit. Live GPS coordinates will appear as soon as the rider client broadcasts location pings."
                        : "Assign an active delivery partner and change status to Out For Delivery to initiate map location tracking."}
                    </p>
                  </div>
                )}
              </div>

              {/* Grid overlay (only when map is loading/awaiting) */}
              {!order.riderLat && (
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:24px_24px] opacity-15 pointer-events-none"></div>
              )}

              <div className="z-10 flex justify-between items-start pointer-events-none">
                <span className="bg-indigo-500 text-white font-extrabold text-[8px] px-2 py-0.5 rounded tracking-wide uppercase flex items-center gap-1">
                  <Navigation size={8} className="animate-bounce" />
                  GPS Connected
                </span>
                <span className="text-[9px] text-slate-400 font-mono">Coordinates Live</span>
              </div>

              <div className="z-10 bg-slate-950/80 p-3 rounded-lg border border-slate-800 text-[10px] space-y-1 backdrop-blur-xs">
                <p className="font-bold text-white">Transit details:</p>
                <p className="text-slate-400">
                  {order.status === "SHIPPED" 
                    ? `🛵 Rider ${order.deliveryBoyName || ""} is in transit to buyer.` 
                    : order.status === "DELIVERED"
                      ? "✅ Package delivered successfully."
                      : "💤 Awaiting packaging and rider dispatch."}
                </p>
              </div>
            </div>
          </div>

        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Courier dispatch form */}
          <div className="bg-white border border-slate-200/60 shadow-xs rounded-xl p-6 space-y-4">
            <h4 className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px] flex items-center gap-2 border-b border-slate-100 pb-2">
              <Truck size={14} className="text-indigo-600" />
              Logistics Dispatch Form (Flipkart Style)
            </h4>

            <div className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Courier Service Name</label>
                <select
                  value={courierName}
                  onChange={(e) => setCourierName(e.target.value)}
                  className="w-full text-xs text-slate-800 bg-white border border-slate-200 rounded p-2.5 focus:outline-none"
                >
                  <option value="">Select Partner...</option>
                  <option value="Delhivery">Delhivery Logistics</option>
                  <option value="BlueDart">BlueDart Express</option>
                  <option value="DTDC">DTDC Courier</option>
                  <option value="FedEx">FedEx India</option>
                  <option value="SpeedPost">SpeedPost Govt.</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">AWB Tracking ID / Docket Code</label>
                <input
                  type="text"
                  placeholder="e.g. TRK10098522301"
                  value={trackingId}
                  onChange={(e) => setTrackingId(e.target.value)}
                  className="w-full text-xs text-slate-800 bg-white border border-slate-200 rounded p-2.5 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase">Estimated Delivery Date</label>
                <input
                  type="date"
                  value={estimatedDelivery}
                  onChange={(e) => setEstimatedDelivery(e.target.value)}
                  className="w-full text-xs text-slate-800 bg-white border border-slate-200 rounded p-2.5 focus:outline-none"
                />
              </div>

              <button
                onClick={handleUpdateTracking}
                disabled={!courierName || !trackingId || isPending}
                className="w-full py-2.5 rounded bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {isPending ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle size={13} />}
                Dispatch & Mark as Shipped
              </button>
            </div>

            {/* Buyer Details */}
            <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-5 space-y-2">
              <h5 className="font-extrabold text-slate-700 text-[10px] uppercase">Buyer Shipping Destination</h5>
              <p className="text-xs text-slate-600 font-medium bg-white p-3 border border-slate-100 rounded-lg shadow-3xs">{order.shippingAddress}</p>
            </div>
          </div>

          {/* Courier Milestone Timeline preview */}
          <div className="bg-white border border-slate-200/60 shadow-xs rounded-xl p-6 space-y-4">
            <h4 className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px] flex items-center gap-2 border-b border-slate-100 pb-2">
              <Clock size={14} className="text-indigo-600" />
              Shipment Status Timeline
            </h4>

            {order.trackingId ? (
              <div className="space-y-6 relative pl-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-indigo-100">
                {/* Milestone 1 */}
                <div className="relative">
                  <div className="absolute -left-[20px] top-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-emerald-100" />
                  <div className="text-xs">
                    <strong className="text-slate-800 font-bold block">Package Packed & Dispatched</strong>
                    <span className="text-[10px] text-slate-450 mt-0.5 block">Handed over to {order.courierName}</span>
                    <span className="text-[9px] text-slate-400 font-mono mt-0.5 block">AWB: {order.trackingId}</span>
                  </div>
                </div>

                {/* Milestone 2 */}
                <div className="relative">
                  <div className="absolute -left-[20px] top-0.5 w-3 h-3 rounded-full bg-indigo-500 ring-4 ring-indigo-100" />
                  <div className="text-xs">
                    <strong className="text-slate-800 font-bold block">In Transit (National Cargo Hub)</strong>
                    <span className="text-[10px] text-slate-455 mt-0.5 block">Shipment sorted at logistics hub.</span>
                  </div>
                </div>

                {/* Milestone 3 */}
                <div className="relative">
                  <div className="absolute -left-[20px] top-0.5 w-3 h-3 rounded-full bg-slate-300" />
                  <div className="text-xs text-slate-400">
                    <strong className="font-bold block">Out for Delivery</strong>
                    <span className="text-[10px] mt-0.5 block">Package reached local sorting office near buyer.</span>
                  </div>
                </div>

                {/* Milestone 4 */}
                <div className="relative">
                  <div className="absolute -left-[20px] top-0.5 w-3 h-3 rounded-full bg-slate-300" />
                  <div className="text-xs text-slate-400">
                    <strong className="font-bold block">Expected Delivery</strong>
                    <span className="text-[10px] mt-0.5 block">Estimated Arrival: {order.estimatedDelivery ? new Date(order.estimatedDelivery).toLocaleDateString("en-IN", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : "—"}</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-8 text-center text-slate-400 space-y-2 select-none">
                <Truck size={32} className="text-slate-200" />
                <h5 className="text-xs font-bold text-slate-700">Awaiting Courier Dispatch details</h5>
                <p className="text-[10px] text-slate-400">Save courier partner name and tracking number to activate shipment milestones tracking.</p>
              </div>
            )}
          </div>

        </div>
      )}

      {/* Footer controls */}
      <div className="bg-white border border-slate-200/60 shadow-xs rounded-xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Update Overall Order Status</span>
          {isPending && <span className="text-[11px] text-indigo-600 font-semibold animate-pulse block">Updating database...</span>}
        </div>

        <div className="flex flex-wrap gap-2">
          {order.status !== "CANCELLED" && order.status !== "DELIVERED" ? (
            <>
              {order.status === "PENDING" && (
                <button
                  onClick={() => handleUpdateStatus("PAID")}
                  disabled={isPending}
                  className="px-4 py-2.5 rounded-md bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle size={13} />
                  Mark as Paid (Confirm Order)
                </button>
              )}
              {order.status === "PAID" && (
                <button
                  onClick={() => handleUpdateStatus("SHIPPED")}
                  disabled={isPending}
                  className="px-4 py-2.5 rounded-md bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Truck size={13} />
                  Mark as Shipped (Out for Delivery)
                </button>
              )}
              {order.status === "SHIPPED" && (
                <button
                  onClick={() => handleUpdateStatus("DELIVERED")}
                  disabled={isPending}
                  className="px-4 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Package size={13} />
                  Mark as Delivered (Complete Order)
                </button>
              )}
              
              <button
                onClick={() => handleUpdateStatus("CANCELLED")}
                disabled={isPending}
                className="px-4 py-2.5 rounded-md border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:bg-slate-55 font-bold text-xs transition flex items-center gap-1.5 cursor-pointer"
              >
                <XCircle size={13} />
                Cancel Order
              </button>
            </>
          ) : (
            <span className="text-slate-500 text-xs font-bold border border-slate-200 px-4 py-2.5 rounded-lg bg-slate-50 block shadow-3xs uppercase tracking-wide">
              {order.status === "CANCELLED" ? "❌ Order Cancelled" : "✅ Order Completed & Delivered"}
            </span>
          )}
        </div>
      </div>

    </div>
  );
}
