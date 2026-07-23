"use client";

import React, { useState, useEffect, useRef, useTransition } from "react";
import { Bell, Search, Settings, ShieldAlert, Sparkles, UserCheck, X, Volume2, VolumeX } from "lucide-react";
import { markAllNotificationsAsRead } from "@/actions/vendor";
import { getAllOrders } from "@/actions/order";

interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

interface HeaderProps {
  session: {
    name: string;
    email: string;
    role?: string;
  };
  initialNotifications?: NotificationItem[];
}

export default function Header({ session, initialNotifications = [] }: HeaderProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<NotificationItem[]>(initialNotifications);
  const [isPending, startTransition] = useTransition();
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // Real-time simulated toasts
  const [toasts, setToasts] = useState<{ id: string; title: string; message: string; type: "order" | "stock" | "vendor" }[]>([]);

  // Sound and polling states
  const [soundEnabled, setSoundEnabled] = useState(true);
  const lastSeenOrderIdRef = useRef<number | null>(null);

  // Initialize sound settings
  useEffect(() => {
    const val = localStorage.getItem("admin_order_sound_enabled");
    if (val !== null) {
      setSoundEnabled(val === "true");
    }
  }, []);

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

  // Poll for new orders
  useEffect(() => {
    let active = true;

    // Helper to get max ID
    const initMaxId = async () => {
      try {
        const orders = await getAllOrders();
        if (orders && orders.length > 0) {
          const maxId = Math.max(...orders.map((o) => o.id));
          if (active && lastSeenOrderIdRef.current === null) {
            lastSeenOrderIdRef.current = maxId;
          }
        } else {
          if (active && lastSeenOrderIdRef.current === null) {
            lastSeenOrderIdRef.current = 0;
          }
        }
      } catch (err) {
        console.error("Error initializing orders max ID:", err);
      }
    };

    initMaxId();

    const interval = setInterval(async () => {
      try {
        const orders = await getAllOrders();
        if (!orders || orders.length === 0) return;

        const maxId = Math.max(...orders.map((o) => o.id));
        const lastSeen = lastSeenOrderIdRef.current;

        // If we have a new order
        if (lastSeen !== null && maxId > lastSeen) {
          // Find all orders that are new (id > lastSeen)
          const newOrders = orders.filter((o) => o.id > lastSeen).sort((a, b) => a.id - b.id);

          newOrders.forEach((order) => {
            // Add toast
            setToasts((prev) => [
              ...prev,
              {
                id: String(order.id),
                title: "🚨 NEW ORDER RECEIVED",
                message: `Order #ORD-${10000 + order.id} placed by ${order.customerName} for ₹${parseFloat(order.totalAmount).toLocaleString("en-IN")}`,
                type: "order"
              }
            ]);

            // Play sound if enabled
            const enabled = localStorage.getItem("admin_order_sound_enabled") !== "false";
            if (enabled) {
              playNotificationSound();
            }
          });

          lastSeenOrderIdRef.current = maxId;
        } else if (lastSeen === null) {
          lastSeenOrderIdRef.current = maxId;
        }
      } catch (err) {
        console.error("Error polling for new orders in Header:", err);
      }
    }, 6000); // Check every 6 seconds

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);



  // Sync props with state if props update
  useEffect(() => {
    setNotifications(initialNotifications);
  }, [initialNotifications]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkAllRead = () => {
    startTransition(async () => {
      await markAllNotificationsAsRead();
      // Set all to read in local state
      setNotifications(notifications.map(n => ({ ...n, isRead: true })));
    });
  };

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Format timestamp helper
  const formatTime = (isoString: string) => {
    try {
      const date = new Date(isoString);
      const diffMs = Date.now() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return "Just now";
      if (diffMins < 60) return `${diffMins}m ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      return date.toLocaleDateString("en-US");
    } catch {
      return "Recently";
    }
  };

  return (
    <>
    <header className="h-14 2xl:h-16 bg-white border-b border-slate-200/60 flex items-center justify-between px-8 relative font-sans">
      {/* Search Input Bar (Minimalist) */}
      <div className="relative max-w-xs w-full hidden md:block">
        <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
          <Search size={15} className="2xl:size-[17px]" />
        </span>
        <input
          type="text"
          placeholder="Quick search console..."
          className="w-full text-xs 2xl:text-sm text-slate-800 border border-slate-200/60 bg-slate-50/50 rounded-md pl-9 pr-4 py-2 outline-none focus:border-indigo-500 focus:bg-white transition placeholder-slate-400"
        />
      </div>

      <div className="md:hidden">
        {/* Empty spacing for small screens */}
      </div>

      {/* Action Buttons: Notifications, Alerts, Settings */}
      <div className="flex items-center gap-3 2xl:gap-4 relative select-none">
        {/* Sound Toggle Button */}
        <button
          onClick={() => {
            const nextVal = !soundEnabled;
            setSoundEnabled(nextVal);
            localStorage.setItem("admin_order_sound_enabled", String(nextVal));
          }}
          className={`p-1.5 2xl:p-2 rounded-md border transition cursor-pointer flex items-center justify-center gap-1.5 text-xs font-bold ${
            soundEnabled 
              ? "border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100" 
              : "border-slate-200 text-slate-400 hover:bg-slate-50"
          }`}
          title={soundEnabled ? "Sound Alerts: Enabled" : "Sound Alerts: Muted"}
        >
          {soundEnabled ? <Volume2 size={16} className="2xl:size-[18px]" /> : <VolumeX size={16} className="2xl:size-[18px]" />}
          <span className="hidden lg:inline tracking-wide uppercase text-[9px] 2xl:text-[10px]">
            {soundEnabled ? "Sound ON" : "Sound OFF"}
          </span>
        </button>

        {/* Notification Bell Button */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-md border border-slate-200/60 hover:bg-slate-50 text-slate-500 hover:text-slate-800 transition relative cursor-pointer"
            title="Notifications"
          >
            <Bell size={16} className="2xl:size-[18px]" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-indigo-600 ring-2 ring-white animate-pulse" />
            )}
          </button>

          {/* Floating Dropdown Dialog */}
          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 2xl:w-96 bg-white border border-slate-200/80 shadow-md rounded-md py-2.5 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              {/* Header */}
              <div className="px-4 pb-2 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs 2xl:text-sm font-bold text-slate-800">Alert Center</span>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    disabled={isPending}
                    className="text-[10px] 2xl:text-xs text-indigo-600 hover:underline font-bold disabled:opacity-50 cursor-pointer"
                  >
                    Clear All Alerts
                  </button>
                )}
              </div>

              {/* Notification List */}
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {notifications.length > 0 ? (
                  notifications.map((notif) => {
                    const isVendorRegister = notif.type === "VENDOR_REGISTER";
                    const Icon = isVendorRegister ? UserCheck : Sparkles;
                    const iconColor = isVendorRegister 
                      ? "text-indigo-600 bg-indigo-50" 
                      : "text-amber-600 bg-amber-50";

                    const href = notif.type === "ORDER" 
                      ? (session?.role === "ADMIN" ? "/admin/orders" : "/vendor/dashboard/orders")
                      : notif.type === "VENDOR_REGISTER"
                      ? "/admin/vendors"
                      : notif.type === "STOCK"
                      ? (session?.role === "ADMIN" ? "/admin/products" : "/vendor/dashboard/products")
                      : "#";

                    return (
                      <a
                        key={notif.id}
                        href={href}
                        className={`p-3 2xl:p-4 flex gap-2.5 2xl:gap-3 items-start hover:bg-slate-50/50 transition relative group cursor-pointer ${
                          !notif.isRead ? "bg-slate-50/15" : "opacity-60"
                        }`}
                      >
                        <div className={`p-1.5 rounded ${iconColor} flex-shrink-0`}>
                          <Icon size={12} className="2xl:size-[14px]" />
                        </div>
                        <div className="space-y-0.5 min-w-0 pr-4">
                          <div className="flex items-center gap-1.5">
                            <h4 className="text-xs 2xl:text-sm font-semibold text-slate-800 truncate">{notif.title}</h4>
                            {!notif.isRead && (
                              <span className="w-1 h-1 rounded-full bg-indigo-600" />
                            )}
                          </div>
                          <p className="text-[10px] 2xl:text-xs text-slate-400 leading-normal">{notif.message}</p>
                          <span className="text-[9px] 2xl:text-[10px] text-slate-400 block mt-1">{formatTime(notif.createdAt)}</span>
                        </div>
                      </a>
                    );
                  })
                ) : (
                  <div className="p-6 text-center text-slate-400 text-xs 2xl:text-sm">
                    No new alerts or notifications.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Setting Button */}
        <button
          className="p-2 rounded-md border border-slate-200/60 hover:bg-slate-50 text-slate-500 hover:text-slate-800 transition"
          title="General Settings"
        >
          <Settings size={16} className="2xl:size-[18px]" />
        </button>

        {/* User Greeting (Minimal) */}
        <div className="h-6 w-px bg-slate-100 mx-1 hidden sm:block" />
        <div className="hidden sm:block text-right">
          <p className="text-xs 2xl:text-sm font-semibold text-slate-800 leading-none">Hi, {session.name.split(" ")[0]}</p>
          <span className="text-[9px] 2xl:text-[10px] text-slate-400 mt-1 block">Owner Access</span>
        </div>
      </div>
    </header>

    {/* Real-time Simulated Notification Toasts View */}
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 max-w-sm w-full select-none pointer-events-none">
      {toasts.map((toast) => {
        const isStock = toast.type === "stock";
        const isVendor = toast.type === "vendor";
        
        return (
          <div 
            key={toast.id}
            className="p-4 bg-white border border-slate-200 shadow-2xl rounded-lg flex items-start gap-3 pointer-events-auto animate-in slide-in-from-right duration-300 relative overflow-hidden"
          >
            {/* Left Color Indicator Stripe */}
            <div className={`absolute left-0 top-0 bottom-0 w-1 ${
              isStock ? "bg-amber-500" : isVendor ? "bg-indigo-500" : "bg-emerald-500"
            }`} />

            <div className={`p-2 rounded-lg flex-shrink-0 ${
              isStock 
                ? "bg-amber-50 text-amber-600" 
                : isVendor 
                  ? "bg-indigo-50 text-indigo-600" 
                  : "bg-emerald-50 text-emerald-600"
            }`}>
              {isStock ? (
                <ShieldAlert size={16} />
              ) : isVendor ? (
                <UserCheck size={16} />
              ) : (
                <Sparkles size={16} />
              )}
            </div>

            <div className="flex-1 min-w-0 pr-4">
              <h4 className="text-xs font-black text-slate-800 tracking-wide uppercase">{toast.title}</h4>
              <p className="text-[11px] text-slate-500 leading-normal mt-1">{toast.message}</p>
              {toast.type === "order" && (
                <a
                  href={`/admin/orders/${toast.id}`}
                  className="mt-2.5 inline-flex items-center gap-1 text-[9px] font-extrabold text-indigo-600 hover:text-indigo-800 bg-indigo-50 border border-indigo-100 px-2 py-1 rounded tracking-wide uppercase cursor-pointer"
                >
                  View Details
                </a>
              )}
              <span className="text-[8px] text-slate-400 block mt-1.5 uppercase font-bold tracking-wider">Live System Alert</span>
            </div>

            <button 
              onClick={() => setToasts(prev => prev.filter(t => t.id !== toast.id))}
              className="text-slate-350 hover:text-slate-500 p-0.5 hover:bg-slate-55 rounded transition absolute right-2.5 top-2.5 cursor-pointer"
            >
              <X size={13} />
            </button>
          </div>
        );
      })}
    </div>
    </>
  );
}
