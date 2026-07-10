"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { userLogin, sendRecoveryOtp } from "@/actions/auth";
import { Lock, Mail, Loader2, Store, X } from "lucide-react";

export default function VendorLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Forgot password modal state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotMessage, setForgotMessage] = useState<string | null>(null);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotPending, setForgotPending] = useState(false);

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

      const result = await userLogin(null, formData);

      if (result?.error) {
        setError(result.error);
      } else if (result?.success) {
        router.push("/vendor/dashboard");
        router.refresh();
      }
    });
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotError(null);
    setForgotMessage(null);
    
    if (!forgotEmail) {
      setForgotError("Please enter your registered email address.");
      return;
    }

    setForgotPending(true);
    try {
      const result = await sendRecoveryOtp(forgotEmail);
      if (result.error) {
        setForgotError(result.error);
      } else {
        setForgotMessage(result.message || "Password reset instructions sent.");
        setForgotEmail("");
      }
    } catch (err) {
      setForgotError("Failed to trigger password reset. Please try again.");
    } finally {
      setForgotPending(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50/50 flex items-center justify-center p-6 font-sans">
      <div className="w-full max-w-[400px] bg-white border border-slate-200/60 shadow-sm rounded-md p-8 space-y-6">
        
        {/* Header / Logo */}
        <div className="text-center space-y-1.5">
          <div className="w-10 h-10 rounded-md bg-indigo-600/90 flex items-center justify-center text-white font-bold text-lg mx-auto shadow-sm">
            V
          </div>
          <h1 className="text-lg font-semibold text-slate-800 tracking-tight">Seller Dashboard</h1>
          <p className="text-slate-400 text-xs">Log in to manage your shop, products, and sales.</p>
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
            <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Business Email</label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                <Mail size={15} />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seller@business.com"
                className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-10 pr-4 py-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Password</label>
              <button
                type="button"
                onClick={() => {
                  setForgotError(null);
                  setForgotMessage(null);
                  setForgotOpen(true);
                }}
                className="text-[10px] text-indigo-600 hover:underline font-bold"
              >
                Forgot password?
              </button>
            </div>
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
                Signing In...
              </>
            ) : (
              "Sign In to Store"
            )}
          </button>
        </form>

        {/* Register Redirect link */}
        <div className="text-center pt-2">
          <p className="text-xs text-slate-400">
            Don't have a seller account?{" "}
            <a href="/vendor/register" className="text-indigo-600 font-bold hover:underline">
              Apply now
            </a>
          </p>
        </div>

        {/* Reset Business Password Modal Overlay */}
        {forgotOpen && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150">
            <div className="bg-white border border-slate-200/80 shadow-2xl rounded-md w-full max-w-[360px] overflow-hidden flex flex-col animate-in scale-in duration-200">
              
              {/* Header */}
              <div className="px-5 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Reset Password</span>
                <button 
                  onClick={() => setForgotOpen(false)}
                  className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-100 rounded transition cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>

              {/* Body Form */}
              <form onSubmit={handleForgotSubmit} className="p-5 space-y-4">
                <p className="text-[11px] text-slate-450 leading-relaxed">
                  Enter your registered business email. We will reset your account credentials to a secure temporary password.
                </p>

                {forgotError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-100 text-rose-700 rounded-md text-[10px] font-semibold leading-normal">
                    {forgotError}
                  </div>
                )}

                {forgotMessage && (
                  <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-md text-[10px] font-semibold leading-relaxed">
                    {forgotMessage}
                  </div>
                )}

                {!forgotMessage && (
                  <div className="space-y-1">
                    <label className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">Business Email</label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none">
                        <Mail size={13} />
                      </span>
                      <input
                        type="email"
                        required
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="seller@business.com"
                        className="w-full text-xs text-slate-900 bg-white border border-slate-200 rounded-md pl-8.5 pr-3 py-2 outline-none focus:border-indigo-500 transition"
                      />
                    </div>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setForgotOpen(false)}
                    className="flex-1 py-2 border border-slate-200 text-slate-650 hover:bg-slate-55 text-[11px] font-bold rounded transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  {!forgotMessage && (
                    <button
                      type="submit"
                      disabled={forgotPending}
                      className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-[11px] font-bold rounded transition flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {forgotPending ? (
                        <>
                          <Loader2 size={11} className="animate-spin" />
                          Processing...
                        </>
                      ) : (
                        "Reset Password"
                      )}
                    </button>
                  )}
                </div>
              </form>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
