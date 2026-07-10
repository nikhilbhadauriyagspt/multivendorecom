"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { adminLogin } from "@/actions/auth";
import { Lock, Mail, Loader2, ShieldCheck } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email || !password) {
      setError("Please fill in both email and password.");
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.append("email", email);
      formData.append("password", password);

      const result = await adminLogin(null, formData);

      if (result?.error) {
        setError(result.error);
      } else if (result?.success) {
        router.push("/admin");
        router.refresh();
      }
    });
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-[400px] bg-white border border-slate-200/60 shadow-sm rounded-md p-8 space-y-6">
        
        {/* Header / Logo */}
        <div className="text-center space-y-1.5">
          <div className="w-10 h-10 rounded-md bg-indigo-600/90 flex items-center justify-center text-white font-bold text-lg mx-auto shadow-sm">
            A
          </div>
          <h1 className="text-lg font-semibold text-slate-800 tracking-tight">Admin Console</h1>
          <p className="text-slate-400 text-xs">Log in using your Super Admin credentials.</p>
        </div>

        {/* Demo Credentials Alert Banner */}
        <div className="p-3 bg-indigo-50/50 border border-indigo-100/60 rounded-md flex gap-2 text-indigo-900 text-xs">
          <ShieldCheck size={16} className="mt-0.5 flex-shrink-0 text-indigo-500" />
          <div className="leading-tight space-y-1">
            <p className="font-semibold text-indigo-950">Demo Credentials:</p>
            <p className="text-indigo-800/90">Email: <span className="font-mono bg-white border border-indigo-100 px-1 py-0.5 rounded text-indigo-950 font-bold">admin@shop.com</span></p>
            <p className="text-indigo-800/90">Password: <span className="font-mono bg-white border border-indigo-100 px-1 py-0.5 rounded text-indigo-950 font-bold">adminpassword</span></p>
          </div>
        </div>

        {/* Error Alert Box */}
        {error && (
          <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 rounded-md text-xs font-semibold">
            {error}
          </div>
        )}

        {/* Form Inputs */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Email Address</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                <Mail size={15} />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@shop.com"
                className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-10 pr-4 py-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Password</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                <Lock size={15} />
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-10 pr-4 py-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition disabled:bg-indigo-400 disabled:cursor-not-allowed shadow-sm cursor-pointer"
          >
            {isPending ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                Verifying Credentials...
              </>
            ) : (
              "Sign In to Console"
            )}
          </button>
        </form>

      </div>
    </div>
  );
}
