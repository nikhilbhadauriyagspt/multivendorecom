"use client";

import React, { useState, useTransition } from "react";
import { updateOrderStatusAction, OrderStatus } from "@/actions/order";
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
  ArrowUpRight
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
  items: OrderItem[];
}

interface OrdersDashboardProps {
  initialOrders: Order[];
}

export default function OrdersDashboard({ initialOrders }: OrdersDashboardProps) {
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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

  // Status pills configuration
  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case "PENDING":
        return <span className="bg-amber-50 text-amber-700 font-extrabold px-2 py-0.5 rounded text-[10px] tracking-wide border border-amber-100">AWAITING PAYMENT</span>;
      case "PAID":
        return <span className="bg-blue-50 text-blue-700 font-extrabold px-2 py-0.5 rounded text-[10px] tracking-wide border border-blue-100">PROCESSING (PAID)</span>;
      case "SHIPPED":
        return <span className="bg-indigo-50 text-indigo-700 font-extrabold px-2 py-0.5 rounded text-[10px] tracking-wide border border-indigo-100">DISPATCHED / SHIPPED</span>;
      case "DELIVERED":
        return <span className="bg-emerald-50 text-emerald-700 font-extrabold px-2 py-0.5 rounded text-[10px] tracking-wide border border-emerald-100">DELIVERED</span>;
      case "CANCELLED":
        return <span className="bg-rose-50 text-rose-700 font-extrabold px-2 py-0.5 rounded text-[10px] tracking-wide border border-rose-100">CANCELLED</span>;
      default:
        return <span className="bg-slate-50 text-slate-700 font-extrabold px-2 py-0.5 rounded text-[10px] border border-slate-100">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Alert banner for error status */}
      {errorMsg && (
        <div className="p-3.5 bg-rose-50 border border-rose-150 text-rose-700 rounded-md text-xs font-semibold flex items-center gap-2">
          <AlertCircle size={15} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Filter and Search Action bar */}
      <div className="bg-white border border-slate-200/60 shadow-xs rounded-md p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        
        {/* Search */}
        <div className="relative max-w-md w-full">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
            <Search size={14} />
          </span>
          <input
            type="text"
            placeholder="Search by ID, customer name, email, or shipping address..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-9 pr-3 py-2.5 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {/* Status filters */}
        <div className="flex flex-wrap items-center gap-2">
          {["ALL", "PENDING", "PAID", "SHIPPED", "DELIVERED", "CANCELLED"].map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 rounded-md text-xs font-bold transition cursor-pointer select-none ${
                statusFilter === status
                  ? "bg-slate-800 text-white shadow-xs"
                  : "bg-slate-50 border border-slate-200 text-slate-500 hover:text-slate-800"
              }`}
            >
              {status === "ALL" ? "All Orders" : status}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Catalog Table */}
      <div className="bg-white border border-slate-200/60 shadow-xs rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-150 text-[10px] 2xl:text-xs font-extrabold uppercase text-slate-400 tracking-wider">
                <th className="p-4 pl-6">ID</th>
                <th className="p-4">Customer</th>
                <th className="p-4">Placement Date</th>
                <th className="p-4">Subtotal</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right pr-6">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-12 text-center text-slate-400 text-xs">
                    No matching order transactions found.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const oDate = new Date(order.createdAt).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit"
                  });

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
                      <td className="p-4 text-slate-500 font-semibold">{oDate}</td>
                      <td className="p-4 font-bold text-slate-800">
                        ₹{parseFloat(order.totalAmount).toLocaleString("en-IN")}
                      </td>
                      <td className="p-4">
                        {getStatusBadge(order.status)}
                      </td>
                      <td className="p-4 text-right pr-6">
                        <button
                          onClick={() => setSelectedOrder(order)}
                          className="p-1.5 hover:bg-slate-100 rounded text-slate-500 hover:text-indigo-600 transition cursor-pointer inline-flex items-center gap-1 font-bold text-[10px] uppercase border border-slate-200"
                        >
                          <Eye size={12} />
                          Details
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
         ORDER DETAILS AUDIT MODAL SHEET
         ========================================================================= */}
      {selectedOrder && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 shadow-xl rounded-md max-w-2xl w-full p-6 space-y-6 animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
            
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400">Order Logs Detail</h3>
                <h2 className="text-base font-extrabold text-slate-800">#ORD-{10000 + selectedOrder.id}</h2>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="text-slate-400 hover:text-slate-600 font-bold text-sm cursor-pointer border border-slate-200 px-2 py-1 rounded"
              >
                Close View
              </button>
            </div>

            {/* Quick stats grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-md border border-slate-150">
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Placement Date</span>
                <p className="text-xs font-bold text-slate-700">{new Date(selectedOrder.createdAt).toLocaleDateString()}</p>
              </div>
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Subtotal Charged</span>
                <p className="text-xs font-bold text-[#007e6f]">₹{parseFloat(selectedOrder.totalAmount).toFixed(2)}</p>
              </div>
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Items Count</span>
                <p className="text-xs font-bold text-slate-700">{selectedOrder.items.reduce((s, i) => s + i.quantity, 0)}</p>
              </div>
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">State status</span>
                <p className="text-xs font-bold">{selectedOrder.status}</p>
              </div>
            </div>

            {/* Customer & Shipping Section */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <div className="space-y-2">
                <h4 className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                  <User size={13} className="text-[#007e6f]" />
                  Buyer Details
                </h4>
                <div className="bg-slate-50/50 p-3.5 border border-slate-100 rounded-md leading-tight space-y-1">
                  <p className="font-bold text-slate-800">{selectedOrder.customerName}</p>
                  <p className="text-slate-500 font-medium">{selectedOrder.customerEmail}</p>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px] flex items-center gap-1.5">
                  <MapPin size={13} className="text-[#007e6f]" />
                  Delivery Endpoint
                </h4>
                <div className="bg-slate-50/50 p-3.5 border border-slate-100 rounded-md leading-relaxed">
                  <p className="text-slate-600 font-medium">{selectedOrder.shippingAddress}</p>
                </div>
              </div>
            </div>

            {/* Items list */}
            <div className="space-y-2">
              <h4 className="font-extrabold text-slate-800 uppercase tracking-wider text-[10px] border-b border-slate-100 pb-1.5">Marketplace Items Mapping</h4>
              <div className="divide-y divide-slate-100 border border-slate-150 rounded-md p-2 bg-slate-50/20 max-h-[220px] overflow-y-auto">
                {selectedOrder.items.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center justify-between text-xs px-2">
                    <div>
                      <p className="font-bold text-slate-800">{item.productName}</p>
                      <span className="text-[10px] text-slate-400 font-semibold">Store Seller: <span className="text-indigo-600 font-bold">{item.vendorName}</span></span>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-slate-800">₹{(parseFloat(item.price) * item.quantity).toFixed(2)}</p>
                      <span className="text-[10px] text-slate-400 font-semibold">₹{parseFloat(item.price).toFixed(2)} x {item.quantity}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Status updates action buttons */}
            <div className="border-t border-slate-100 pt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Modify Order Stage</span>
                {isPending && <span className="text-[10px] text-indigo-600 font-semibold animate-pulse block">Pushing Database Transaction Log...</span>}
              </div>

              <div className="flex flex-wrap gap-2">
                {selectedOrder.status !== "CANCELLED" && selectedOrder.status !== "DELIVERED" ? (
                  <>
                    {selectedOrder.status === "PENDING" && (
                      <button
                        onClick={() => handleUpdateStatus(selectedOrder.id, "PAID")}
                        disabled={isPending}
                        className="px-3.5 py-2 rounded bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-xs transition flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle size={13} />
                        Mark as Paid
                      </button>
                    )}
                    {selectedOrder.status === "PAID" && (
                      <button
                        onClick={() => handleUpdateStatus(selectedOrder.id, "SHIPPED")}
                        disabled={isPending}
                        className="px-3.5 py-2 rounded bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-xs transition flex items-center gap-1 cursor-pointer"
                      >
                        <Truck size={13} />
                        Mark as Shipped
                      </button>
                    )}
                    {selectedOrder.status === "SHIPPED" && (
                      <button
                        onClick={() => handleUpdateStatus(selectedOrder.id, "DELIVERED")}
                        disabled={isPending}
                        className="px-3.5 py-2 rounded bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-xs transition flex items-center gap-1 cursor-pointer"
                      >
                        <Package size={13} />
                        Mark as Delivered
                      </button>
                    )}
                    
                    <button
                      onClick={() => handleUpdateStatus(selectedOrder.id, "CANCELLED")}
                      disabled={isPending}
                      className="px-3.5 py-2 rounded border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:bg-slate-50 font-bold text-xs transition flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle size={13} />
                      Cancel Order
                    </button>
                  </>
                ) : (
                  <span className="text-slate-400 text-xs font-semibold select-none border border-slate-200 px-3 py-1.5 rounded bg-slate-50">
                    {selectedOrder.status === "CANCELLED" ? "Order Cancelled. No further modifications allowed." : "Order Delivered. Completed."}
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
