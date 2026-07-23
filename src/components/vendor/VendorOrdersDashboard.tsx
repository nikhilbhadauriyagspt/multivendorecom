"use client";

import React, { useState, useTransition, useEffect } from "react";
import { updateOrderStatusAction, assignDeliveryBoyAction, updateOrderTrackingAction, OrderStatus } from "@/actions/order";
import { getDeliveryBoysAction } from "@/actions/delivery";
import { 
  Eye, 
  Search, 
  Loader2, 
  MapPin, 
  User, 
  Calendar, 
  AlertCircle,
  CheckCircle,
  Truck,
  Package,
  XCircle,
  X,
  ClipboardList,
  Phone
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
  deliveryBoyId?: number | null;
  deliveryBoyName?: string | null;
  riderLat?: number | null;
  riderLng?: number | null;
  deliveryType?: string;
  courierName?: string | null;
  trackingId?: string | null;
  estimatedDelivery?: string | null;
  items: OrderItem[];
}

interface VendorOrdersDashboardProps {
  initialOrders: Order[];
}

export default function VendorOrdersDashboard({ initialOrders }: VendorOrdersDashboardProps) {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  
  const [deliveryBoys, setDeliveryBoys] = useState<any[]>([]);
  const [selectedDriverId, setSelectedDriverId] = useState("");
  
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Fetch delivery boys
  useEffect(() => {
    const loadDrivers = async () => {
      const res = await getDeliveryBoysAction();
      if (Array.isArray(res)) {
        setDeliveryBoys(res.filter(d => d.status === "APPROVED"));
      }
    };
    loadDrivers();
  }, []);

  // Handle assign driver
  const handleAssignDriver = (orderId: number) => {
    if (!selectedDriverId) return;
    setErrorMsg(null);
    startTransition(async () => {
      const res = await assignDeliveryBoyAction(orderId, parseInt(selectedDriverId));
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        const driverName = deliveryBoys.find(d => d.id === parseInt(selectedDriverId))?.name || "Rider";
        setOrders(prev => 
          prev.map(o => o.id === orderId ? { ...o, deliveryBoyId: parseInt(selectedDriverId), deliveryBoyName: driverName, status: "SHIPPED" } : o)
        );
        if (selectedOrder && selectedOrder.id === orderId) {
          setSelectedOrder(prev => prev ? { ...prev, deliveryBoyId: parseInt(selectedDriverId), deliveryBoyName: driverName, status: "SHIPPED" } : null);
        }
        setSelectedDriverId("");
      }
    });
  };

  const [deliveryType, setDeliveryType] = useState("HYPERLOCAL");
  const [courierName, setCourierName] = useState("");
  const [trackingId, setTrackingId] = useState("");
  const [estimatedDelivery, setEstimatedDelivery] = useState("");

  // Sync states when selectedOrder opens
  useEffect(() => {
    if (selectedOrder) {
      setDeliveryType(selectedOrder.deliveryType || "HYPERLOCAL");
      setCourierName(selectedOrder.courierName || "");
      setTrackingId(selectedOrder.trackingId || "");
      setEstimatedDelivery(selectedOrder.estimatedDelivery || "");
    }
  }, [selectedOrder]);

  const handleUpdateTracking = () => {
    if (!selectedOrder) return;
    setErrorMsg(null);
    startTransition(async () => {
      const res = await updateOrderTrackingAction(
        selectedOrder.id,
        deliveryType,
        deliveryType === "COURIER" ? courierName : null,
        deliveryType === "COURIER" ? trackingId : null,
        deliveryType === "COURIER" ? estimatedDelivery : null
      );
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setOrders(prev => 
          prev.map(o => o.id === selectedOrder.id ? {
            ...o,
            deliveryType,
            courierName: deliveryType === "COURIER" ? courierName : null,
            trackingId: deliveryType === "COURIER" ? trackingId : null,
            estimatedDelivery: deliveryType === "COURIER" ? estimatedDelivery : null,
            status: deliveryType === "COURIER" ? "SHIPPED" : o.status
          } : o)
        );
        setSelectedOrder(prev => prev ? {
          ...prev,
          deliveryType,
          courierName: deliveryType === "COURIER" ? courierName : null,
          trackingId: deliveryType === "COURIER" ? trackingId : null,
          estimatedDelivery: deliveryType === "COURIER" ? estimatedDelivery : null,
          status: deliveryType === "COURIER" ? "SHIPPED" : prev.status
        } : null);
      }
    });
  };

  // Filter orders
  const filteredOrders = orders.filter((order) => {
    const matchesSearch = 
      order.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customerEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.id.toString().includes(searchTerm) ||
      order.shippingAddress.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === "ALL" || order.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Handle status updates
  const handleUpdateStatus = (orderId: number, nextStatus: OrderStatus) => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await updateOrderStatusAction(orderId, nextStatus);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setOrders(prev => 
          prev.map(o => o.id === orderId ? { ...o, status: nextStatus } : o)
        );
        if (selectedOrder && selectedOrder.id === orderId) {
          setSelectedOrder(prev => prev ? { ...prev, status: nextStatus } : null);
        }
      }
    });
  };

  // Status badge style mapping
  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return <span className="bg-amber-50 text-amber-700 font-extrabold px-2 py-0.5 rounded text-[10px] tracking-wide border border-amber-100 uppercase">Awaiting Action</span>;
      case "PAID":
        return <span className="bg-blue-50 text-blue-700 font-extrabold px-2 py-0.5 rounded text-[10px] tracking-wide border border-blue-100 uppercase">Preparing / Paid</span>;
      case "SHIPPED":
        return <span className="bg-indigo-50 text-indigo-700 font-extrabold px-2 py-0.5 rounded text-[10px] tracking-wide border border-indigo-100 uppercase">Out for Delivery</span>;
      case "DELIVERED":
        return <span className="bg-emerald-50 text-emerald-700 font-extrabold px-2 py-0.5 rounded text-[10px] tracking-wide border border-emerald-100 uppercase">Delivered</span>;
      case "CANCELLED":
        return <span className="bg-rose-50 text-rose-700 font-extrabold px-2 py-0.5 rounded text-[10px] tracking-wide border border-rose-100 uppercase">Cancelled</span>;
      default:
        return <span className="bg-slate-50 text-slate-700 font-extrabold px-2 py-0.5 rounded text-[10px] border border-slate-100">{status}</span>;
    }
  };

  // Stepper steps
  const steps = [
    { label: "Placed", status: "PENDING" },
    { label: "Preparing", status: "PAID" },
    { label: "On The Way", status: "SHIPPED" },
    { label: "Delivered", status: "DELIVERED" }
  ];

  const getStepIndex = (status: OrderStatus) => {
    if (status === "CANCELLED") return -1;
    return steps.findIndex(step => step.status === status);
  };

  const currentStepIndex = selectedOrder ? getStepIndex(selectedOrder.status) : -1;

  return (
    <div className="space-y-6 relative min-h-[500px]">
      
      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-150 text-rose-700 rounded-md text-xs font-semibold flex items-center gap-2">
          <AlertCircle size={15} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Action Bar */}
      <div className="bg-white border border-slate-200/60 shadow-xs rounded-md p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        
        {/* Search */}
        <div className="relative max-w-md w-full">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search size={14} />
          </span>
          <input
            type="text"
            placeholder="Search by Order ID, Customer name or Delivery Address..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-9 pr-3 py-2.5 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {/* Status Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {["ALL", "PENDING", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer select-none ${
                statusFilter === status
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-slate-50 border border-slate-200 text-slate-500 hover:text-slate-800"
              }`}
            >
              {status === "ALL" ? "All Orders" : status}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="bg-white border border-slate-200/60 shadow-xs rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-150 text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">
                <th className="p-4 pl-6">Order ID</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Placement Date</th>
                <th className="p-4">Your Sale</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right pr-6">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-slate-400 text-xs">
                    No active store orders found matching your search.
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

                  return (
                    <tr key={order.id} className="hover:bg-slate-50/20 transition text-xs">
                      <td className="p-4 pl-6 font-extrabold text-slate-800">
                        #ORD-{10000 + order.id}
                      </td>
                      <td className="p-4">
                        <div className="leading-tight">
                          <p className="font-bold text-slate-800">{order.customerName}</p>
                          <span className="text-[10px] text-slate-400 font-medium">{order.customerEmail}</span>
                        </div>
                      </td>
                      <td className="p-4 text-slate-500 font-semibold">{oDate}</td>
                      <td className="p-4 font-bold text-slate-800">
                        ₹{parseFloat(order.totalAmount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="p-4">
                        {getStatusBadge(order.status)}
                      </td>
                      <td className="p-4 text-right pr-6">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="p-1.5 hover:bg-indigo-50 rounded text-slate-500 hover:text-indigo-600 transition cursor-pointer inline-flex items-center gap-1 font-bold text-[10px] uppercase border border-slate-200 hover:border-indigo-150"
                        >
                          <Eye size={12} />
                          Fulfill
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
         SLIDE-OVER ORDER FULFILLMENT DRAWER
         ========================================================================= */}
      {selectedOrder && (
        <>
          {/* Backdrop */}
          <div 
            onClick={() => setSelectedOrder(null)}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 transition-opacity duration-300 animate-in fade-in"
          />

          {/* Drawer Panel */}
          <div className="fixed inset-y-0 right-0 max-w-md w-full bg-white shadow-2xl z-50 flex flex-col justify-between border-l border-slate-200 animate-in slide-in-from-right duration-300">
            
            {/* Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div>
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400">Fulfillment Console</span>
                <h2 className="text-base font-extrabold text-slate-800">Order #ORD-{10000 + selectedOrder.id}</h2>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              
              {/* Stepper */}
              {selectedOrder.status !== "CANCELLED" && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Fulfillment Tracker</span>
                  <div className="flex items-center justify-between relative px-2">
                    {/* Stepper Line */}
                    <div className="absolute left-6 right-6 top-[15px] h-0.5 bg-slate-200 -z-10" />
                    <div 
                      className="absolute left-6 top-[15px] h-0.5 bg-indigo-600 -z-10 transition-all duration-300" 
                      style={{ width: `${currentStepIndex >= 0 ? (currentStepIndex / (steps.length - 1)) * 100 : 0}%` }}
                    />

                    {/* Step Dots */}
                    {steps.map((step, idx) => {
                      const isCompleted = idx <= currentStepIndex;
                      const isActive = idx === currentStepIndex;

                      return (
                        <div key={idx} className="flex flex-col items-center space-y-1 bg-white px-1">
                          <div className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-bold transition-all duration-300 ${
                            isCompleted 
                              ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs' 
                              : 'bg-white border-slate-200 text-slate-400'
                          } ${isActive ? 'ring-4 ring-indigo-100' : ''}`}>
                            {idx + 1}
                          </div>
                          <span className={`text-[9px] font-extrabold uppercase ${isCompleted ? 'text-indigo-600' : 'text-slate-400'}`}>
                            {step.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Status Banner for Cancelled */}
              {selectedOrder.status === "CANCELLED" && (
                <div className="p-4 bg-rose-50 border border-rose-100 text-rose-800 rounded-md text-xs font-semibold flex items-center gap-2">
                  <XCircle size={16} />
                  <span>This order has been cancelled and refunded. No actions required.</span>
                </div>
              )}

              {/* Buyer & Shipment Cards */}
              <div className="space-y-4">
                {/* Buyer Details */}
                <div className="border border-slate-150 rounded-md p-4 space-y-3">
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <User size={13} className="text-indigo-600" />
                    Customer Details
                  </h3>
                  <div className="text-xs space-y-1">
                    <p className="font-extrabold text-slate-800">{selectedOrder.customerName}</p>
                    <p className="text-slate-500 font-semibold">{selectedOrder.customerEmail}</p>
                  </div>
                </div>

                {/* Delivery Endpoint */}
                <div className="border border-slate-150 rounded-md p-4 space-y-3">
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin size={13} className="text-indigo-600" />
                    Delivery Address
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed font-semibold">
                    {selectedOrder.shippingAddress}
                  </p>
                </div>

                {/* Logistics Switcher */}
                <div className="bg-slate-50 p-2 rounded-md border border-slate-200 flex items-center justify-between gap-3">
                  <span className="text-[9px] font-bold text-slate-800 uppercase tracking-wider pl-1">Logistics Mode:</span>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setDeliveryType("HYPERLOCAL")}
                      className={`px-2.5 py-1 rounded text-[9px] font-bold transition cursor-pointer ${
                        deliveryType === "HYPERLOCAL"
                          ? "bg-[#007e6f] text-white shadow-xs"
                          : "bg-white border border-slate-200 text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      🛵 Hyperlocal
                    </button>
                    <button
                      onClick={() => setDeliveryType("COURIER")}
                      className={`px-2.5 py-1 rounded text-[9px] font-bold transition cursor-pointer ${
                        deliveryType === "COURIER"
                          ? "bg-[#007e6f] text-white shadow-xs"
                          : "bg-white border border-slate-200 text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      📦 Courier
                    </button>
                  </div>
                </div>

                {deliveryType === "HYPERLOCAL" ? (
                  <>
                    {/* Rider allocation */}
                    <div className="border border-slate-150 rounded-md p-4 space-y-3">
                      <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-1.5">
                        <Truck size={13} className="text-[#007e6f]" />
                        Delivery Rider Allocation
                      </h3>

                      {selectedOrder.deliveryBoyId ? (
                        <div className="bg-emerald-50/40 border border-emerald-200/60 rounded-lg p-3 flex items-center justify-between gap-4">
                          <div className="flex items-center gap-2.5">
                            <div className="bg-emerald-500 text-white p-2 rounded-full">
                              <Truck size={14} />
                            </div>
                            <div>
                              <strong className="text-slate-800 font-bold text-xs block">{selectedOrder.deliveryBoyName}</strong>
                              <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Assigned Rider (Active)</span>
                            </div>
                          </div>
                          <a 
                            href={`tel:${deliveryBoys.find(d => d.id === selectedOrder.deliveryBoyId)?.phone || ""}`}
                            className="p-2 border border-emerald-300 bg-emerald-50/50 rounded hover:bg-emerald-100 text-emerald-700 transition"
                          >
                            <Phone size={13} />
                          </a>
                        </div>
                      ) : selectedOrder.status === "CANCELLED" || selectedOrder.status === "DELIVERED" ? (
                        <p className="text-[10px] text-slate-400 font-medium italic">Rider assignment not applicable for this status.</p>
                      ) : (
                        <div className="space-y-3">
                          <p className="text-[10px] text-slate-500 font-medium">Assign a verified delivery boy to dispatch this order:</p>
                          <div className="flex gap-2">
                            <select
                              value={selectedDriverId}
                              onChange={(e) => setSelectedDriverId(e.target.value)}
                              className="flex-1 text-[11px] text-slate-800 bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-none"
                            >
                              <option value="">Select Delivery Rider...</option>
                              {deliveryBoys.map((driver) => (
                                <option key={driver.id} value={driver.id}>
                                  {driver.name} ({driver.vehicleNumber || "No Vehicle"})
                                </option>
                              ))}
                            </select>
                            <button
                              onClick={() => handleAssignDriver(selectedOrder.id)}
                              disabled={isPending || !selectedDriverId}
                              className="px-3 py-1.5 bg-[#007e6f] hover:bg-[#00665a] disabled:bg-slate-200 text-white text-[10px] font-bold rounded shadow-xs transition cursor-pointer"
                            >
                              Assign
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Live GPS Rider Map for Shipped order */}
                    {selectedOrder.status === "SHIPPED" && selectedOrder.riderLat && selectedOrder.riderLng && (
                      <div className="border border-slate-150 rounded-md overflow-hidden bg-slate-50">
                        <div className="px-3 py-2 bg-[#007e6f]/5 border-b border-slate-150 flex items-center justify-between text-[9px] font-bold text-[#007e6f] uppercase tracking-wider">
                          <span>🛵 Live Rider Map</span>
                          <span className="text-[8px] text-slate-400 font-mono">GPS Connected</span>
                        </div>
                        <div className="w-full h-36 relative">
                          <iframe
                            width="100%"
                            height="100%"
                            frameBorder="0"
                            scrolling="no"
                            marginHeight={0}
                            marginWidth={0}
                            src={`https://www.openstreetmap.org/export/embed.html?bbox=${selectedOrder.riderLng - 0.003}%2C${selectedOrder.riderLat - 0.003}%2C${selectedOrder.riderLng + 0.003}%2C${selectedOrder.riderLat + 0.003}&layer=mapnik&marker=${selectedOrder.riderLat}%2C${selectedOrder.riderLng}`}
                            className="filter invert opacity-80"
                          />
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="border border-slate-150 rounded-md p-4 space-y-4">
                    <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-1.5">
                      <Truck size={13} className="text-indigo-600" />
                      Courier Dispatch Form
                    </h3>

                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase">Courier Partner</label>
                        <select
                          value={courierName}
                          onChange={(e) => setCourierName(e.target.value)}
                          className="w-full text-xs text-slate-800 bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-none"
                        >
                          <option value="">Select Partner...</option>
                          <option value="Delhivery">Delhivery</option>
                          <option value="BlueDart">BlueDart</option>
                          <option value="DTDC">DTDC</option>
                          <option value="FedEx">FedEx</option>
                          <option value="SpeedPost">SpeedPost</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase">AWB Tracking ID</label>
                        <input
                          type="text"
                          placeholder="e.g. TRK1002341"
                          value={trackingId}
                          onChange={(e) => setTrackingId(e.target.value)}
                          className="w-full text-xs text-slate-800 bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-bold text-slate-400 uppercase">Est. Delivery Date</label>
                        <input
                          type="date"
                          value={estimatedDelivery}
                          onChange={(e) => setEstimatedDelivery(e.target.value)}
                          className="w-full text-xs text-slate-800 bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-none"
                        />
                      </div>

                      <button
                        onClick={handleUpdateTracking}
                        disabled={!courierName || !trackingId || isPending}
                        className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 text-white text-[10px] font-bold rounded shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {isPending ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle size={12} />}
                        Save Tracking & Ship
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Items List */}
              <div className="space-y-3">
                <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-1.5">
                  <ClipboardList size={13} className="text-indigo-600" />
                  Your Items in Order
                </h3>
                <div className="border border-slate-150 rounded-md divide-y divide-slate-100 bg-slate-50/20 overflow-hidden">
                  {selectedOrder.items.map((item) => (
                    <div key={item.id} className="p-3.5 flex justify-between items-center text-xs">
                      <div>
                        <p className="font-extrabold text-slate-800">{item.productName}</p>
                        <span className="text-[10px] text-slate-400 font-semibold">Qty: {item.quantity}</span>
                      </div>
                      <div className="text-right font-bold text-slate-800">
                        ₹{(parseFloat(item.price) * item.quantity).toFixed(2)}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex justify-between items-center bg-slate-50 border border-slate-150 rounded-md p-3.5 text-xs font-bold">
                  <span className="text-slate-500">Your Sales Total:</span>
                  <span className="text-indigo-600 text-sm">₹{parseFloat(selectedOrder.totalAmount).toFixed(2)}</span>
                </div>
              </div>

            </div>

            {/* Actions Footer */}
            <div className="p-5 border-t border-slate-100 bg-slate-50/50 flex flex-col gap-3">
              {selectedOrder.status !== "CANCELLED" && selectedOrder.status !== "DELIVERED" ? (
                <div className="flex flex-col gap-2">
                  {selectedOrder.status === "PENDING" && (
                    <button
                      onClick={() => handleUpdateStatus(selectedOrder.id, "PAID")}
                      disabled={isPending}
                      className="w-full py-3 rounded bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {isPending ? <Loader2 size={14} className="animate-spin" /> : <CheckCircle size={14} />}
                      Accept & Mark as Paid
                    </button>
                  )}
                  {selectedOrder.status === "PAID" && (
                    <button
                      onClick={() => handleUpdateStatus(selectedOrder.id, "SHIPPED")}
                      disabled={isPending}
                      className="w-full py-3 rounded bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {isPending ? <Loader2 size={14} className="animate-spin" /> : <Truck size={14} />}
                      Mark as Prepared / Out for Delivery
                    </button>
                  )}
                  {selectedOrder.status === "SHIPPED" && (
                    <button
                      onClick={() => handleUpdateStatus(selectedOrder.id, "DELIVERED")}
                      disabled={isPending}
                      className="w-full py-3 rounded bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {isPending ? <Loader2 size={14} className="animate-spin" /> : <Package size={14} />}
                      Mark as Handed Over / Delivered
                    </button>
                  )}

                  <button
                    onClick={() => handleUpdateStatus(selectedOrder.id, "CANCELLED")}
                    disabled={isPending}
                    className="w-full py-2.5 rounded border border-rose-200 hover:bg-rose-50 disabled:bg-slate-50 text-rose-600 font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    Cancel Order Request
                  </button>
                </div>
              ) : (
                <div className="text-center text-slate-500 font-bold text-xs py-2 bg-white border border-slate-200 rounded">
                  Fulfillment Status Locked: {selectedOrder.status}
                </div>
              )}
            </div>

          </div>
        </>
      )}

    </div>
  );
}
