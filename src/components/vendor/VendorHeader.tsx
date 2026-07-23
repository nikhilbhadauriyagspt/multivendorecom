"use client";

import React, { useState, useEffect, useRef } from "react";
import { Volume2, VolumeX, Bell, AlertCircle, X, Check } from "lucide-react";
import { getVendorOrders } from "@/actions/order";

interface VendorHeaderProps {
  session: {
    id: number;
    name: string;
    email: string;
  };
  storeName: string;
}

export default function VendorHeader({ session, storeName }: VendorHeaderProps) {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [toasts, setToasts] = useState<{ id: string; title: string; message: string }[]>([]);
  const lastSeenOrderIdRef = useRef<number | null>(null);

  // Initialize sound settings from localStorage
  useEffect(() => {
    const val = localStorage.getItem("vendor_order_sound_enabled");
    if (val !== null) {
      setSoundEnabled(val === "true");
    }
  }, []);

  const toggleSound = () => {
    const nextVal = !soundEnabled;
    setSoundEnabled(nextVal);
    localStorage.setItem("vendor_order_sound_enabled", String(nextVal));
  };

  const playChime = () => {
    if (!soundEnabled) return;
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
      playTone(523.25, 0.15, now);       // C5 note
      playTone(659.25, 0.15, now + 0.12);  // E5 note
      playTone(783.99, 0.3, now + 0.24);   // G5 note
    } catch (err) {
      console.log("Audio playback blocked or failed:", err);
    }
  };

  // Poll for new seller orders
  useEffect(() => {
    let active = true;

    const initMaxId = async () => {
      try {
        const orders = await getVendorOrders(session.id);
        if (orders && orders.length > 0) {
          const maxId = Math.max(...orders.map(o => o.id));
          if (active) lastSeenOrderIdRef.current = maxId;
        } else {
          if (active) lastSeenOrderIdRef.current = 0;
        }
      } catch (err) {
        console.error("Error initializing vendor orders max ID:", err);
      }
    };

    initMaxId();

    const interval = setInterval(async () => {
      try {
        const orders = await getVendorOrders(session.id);
        if (!orders || orders.length === 0) return;

        const maxId = Math.max(...orders.map(o => o.id));
        const lastSeen = lastSeenOrderIdRef.current;

        if (lastSeen !== null && maxId > lastSeen) {
          const newOrders = orders.filter(o => o.id > lastSeen).sort((a, b) => a.id - b.id);
          newOrders.forEach(order => {
            // Trigger Chime
            playChime();

            // Push dynamic toast
            setToasts(prev => [
              ...prev,
              {
                id: String(order.id),
                title: "🔔 NEW ORDER RECEIVED",
                message: `Order #ORD-${10000 + order.id} placed for ₹${parseFloat(order.totalAmount).toLocaleString("en-IN")}`
              }
            ]);
          });
          lastSeenOrderIdRef.current = maxId;
        }
      } catch (err) {
        console.error("Error polling vendor orders:", err);
      }
    }, 10000); // Poll every 10 seconds

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [soundEnabled, session.id]);

  const removeToast = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  return (
    <>
      {/* Header Panel Layout */}
      <header className="h-14 bg-white border-b border-slate-200/60 flex items-center justify-between px-8 select-none">
        <div>
          <h2 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Merchant Panel</h2>
        </div>
        
        <div className="flex items-center gap-4">
          
          {/* Sound Notification Chime Switch */}
          <button
            onClick={toggleSound}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-bold transition-all shadow-xs cursor-pointer ${
              soundEnabled
                ? "border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
            }`}
            title={soundEnabled ? "Mute New Order Sounds" : "Unmute New Order Sounds"}
          >
            {soundEnabled ? (
              <>
                <Volume2 size={14} className="animate-bounce" />
                <span>Sound Active</span>
              </>
            ) : (
              <>
                <VolumeX size={14} />
                <span>Sound Muted</span>
              </>
            )}
          </button>

          <div className="h-6 w-px bg-slate-100" />
          
          <span className="text-xs font-semibold text-slate-700">Hi, {session.name.split(" ")[0]}</span>
          <span className="bg-emerald-50 text-emerald-700 font-bold px-2 py-0.5 rounded text-[10px] uppercase">
            Active Store
          </span>
        </div>
      </header>

      {/* Floating Order Toast Popups Container */}
      <div className="fixed bottom-6 right-6 z-50 space-y-3 pointer-events-none max-w-sm w-full">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className="p-4 bg-slate-900 border border-slate-800 text-white rounded-xl shadow-2xl flex gap-3 pointer-events-auto items-start animate-in slide-in-from-bottom-6 duration-200 relative overflow-hidden"
          >
            <div className="w-1.5 h-full absolute left-0 top-0 bottom-0 bg-[#007e6f]" />
            <div className="p-1 rounded bg-[#007e6f]/20 text-[#007e6f] mt-0.5">
              <Bell size={16} className="animate-swing" />
            </div>
            <div className="flex-1 min-w-0 pr-4">
              <h4 className="text-xs font-extrabold tracking-wide uppercase text-indigo-400">{toast.title}</h4>
              <p className="text-[10px] text-slate-300 leading-relaxed font-semibold mt-1">{toast.message}</p>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-white transition p-1 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
