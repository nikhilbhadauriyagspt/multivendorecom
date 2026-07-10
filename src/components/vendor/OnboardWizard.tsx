"use client";

import React, { useState, useTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { userLogin, userRegister, sendOtp, verifyOtpAction } from "@/actions/auth";
import { registerVendor } from "@/actions/vendor";
import { 
  Lock, 
  Mail, 
  User, 
  Phone, 
  Store, 
  FileText, 
  CreditCard, 
  Loader2, 
  CheckCircle,
  ShieldCheck,
  ArrowRight,
  Key,
  Check
} from "lucide-react";

interface UserSession {
  id: number;
  email: string;
  name: string;
  role: string;
}

interface OnboardWizardProps {
  initialSession: UserSession | null;
}

export default function OnboardWizard({ initialSession }: OnboardWizardProps) {
  const router = useRouter();
  const [session, setSession] = useState<UserSession | null>(initialSession);
  
  // Auth Mode State
  const [authMode, setAuthMode] = useState<"login" | "signup">("signup");
  const [authError, setAuthError] = useState<string | null>(null);
  
  // Signup Input Fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  
  // OTP states
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);
  const [isEmailVerified, setIsEmailVerified] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  // Onboarding Form State
  const [storeName, setStoreName] = useState("");
  const [description, setDescription] = useState("");
  const [taxId, setTaxId] = useState("");
  const [bankDetails, setBankDetails] = useState("");
  const [onboardError, setOnboardError] = useState<string | null>(null);
  
  // Steps: auth, store, success
  const [step, setStep] = useState<"auth" | "store" | "success">(initialSession ? "store" : "auth");

  const [isPending, startTransition] = useTransition();

  // Reset verification states if email changes
  useEffect(() => {
    setIsOtpSent(false);
    setIsEmailVerified(false);
    setOtp("");
    setOtpMessage(null);
  }, [email]);

  // Send OTP handler
  const handleSendOtp = async (e: React.MouseEvent) => {
    e.preventDefault();
    setAuthError(null);
    setOtpMessage(null);

    if (!email || !email.includes("@")) {
      setAuthError("Please enter a valid email address first.");
      return;
    }

    startTransition(async () => {
      const result = await sendOtp(email);
      if (result.error) {
        setAuthError(result.error);
      } else if (result.success) {
        setIsOtpSent(true);
        setOtpMessage(result.message || "OTP code sent successfully.");
      }
    });
  };

  // Instant verification when user types 6 characters of OTP
  useEffect(() => {
    if (otp.length === 6 && email && isOtpSent && !isEmailVerified) {
      const verifyEnteredOtp = async () => {
        setIsVerifyingOtp(true);
        setAuthError(null);
        
        const result = await verifyOtpAction(email, otp);
        setIsVerifyingOtp(false);

        if (result.error) {
          setAuthError(result.error);
        } else if (result.success) {
          setIsEmailVerified(true);
          setOtpMessage("Email address verified successfully!");
        }
      };
      verifyEnteredOtp();
    }
  }, [otp, email, isOtpSent, isEmailVerified]);

  // Handle Authentication Submission (Registration / Login)
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setOtpMessage(null);

    if (authMode === "signup" && !isEmailVerified) {
      setAuthError("Please verify your email address with the OTP first.");
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.append("email", email);
      formData.append("password", password);

      let result;
      if (authMode === "signup") {
        formData.append("name", name);
        formData.append("phone", phone);
        formData.append("otp", otp);
        result = await userRegister(null, formData);
      } else {
        result = await userLogin(null, formData);
      }

      if (result?.error) {
        setAuthError(result.error);
      } else if (result?.success) {
        setSession({
          id: 0,
          email,
          name: name || email.split("@")[0],
          role: "CUSTOMER"
        });
        setStep("store");
      }
    });
  };

  // Handle Vendor Details submission
  const handleOnboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setOnboardError(null);

    if (!storeName || !taxId) {
      setOnboardError("Store Name and Tax ID/GSTIN are required.");
      return;
    }

    startTransition(async () => {
      const formData = new FormData();
      formData.append("storeName", storeName);
      formData.append("description", description);
      formData.append("taxId", taxId);
      formData.append("bankDetails", bankDetails);

      const result = await registerVendor(null, formData);

      if (result?.error) {
        setOnboardError(result.error);
      } else if (result?.success) {
        setStep("success");
      }
    });
  };

  return (
    <div className="w-full max-w-[480px] bg-white border border-slate-200/60 shadow-sm rounded-md p-8 font-sans">
      
      {/* HEADER WIZARD */}
      {step !== "success" && (
        <div className="text-center space-y-1.5 mb-8">
          <div className="w-10 h-10 rounded bg-indigo-600/90 flex items-center justify-center text-white font-bold text-lg mx-auto shadow-sm">
            M
          </div>
          <h1 className="text-lg 2xl:text-xl font-semibold text-slate-800 tracking-tight">Merchant Hub</h1>
          <p className="text-slate-400 text-xs 2xl:text-sm">
            {step === "auth" 
              ? "Verify email first to unlock seller details." 
              : "Tell us about your brand & tax details."}
          </p>

          {/* Stepper Indicators */}
          <div className="flex items-center justify-center gap-1.5 pt-3">
            <span className={`w-6 h-1 rounded ${step === "auth" ? "bg-indigo-600" : "bg-slate-200"}`} />
            <span className={`w-6 h-1 rounded ${step === "store" ? "bg-indigo-600" : "bg-slate-200"}`} />
          </div>
        </div>
      )}

      {/* STEP 1: AUTHENTICATION & EMAIL OTP VERIFICATION */}
      {step === "auth" && (
        <div className="space-y-5">
          {/* Tabs Selector */}
          <div className="flex bg-slate-100 p-0.5 rounded border border-slate-200/40 select-none">
            <button
              onClick={() => {
                setAuthMode("signup");
                setAuthError(null);
                setOtpMessage(null);
              }}
              className={`w-1/2 py-1.5 text-center text-xs 2xl:text-sm font-bold transition cursor-pointer ${
                authMode === "signup"
                  ? "bg-white text-slate-800 shadow-sm rounded"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              Sign Up
            </button>
            <button
              onClick={() => {
                setAuthMode("login");
                setAuthError(null);
                setOtpMessage(null);
              }}
              className={`w-1/2 py-1.5 text-center text-xs 2xl:text-sm font-bold transition cursor-pointer ${
                authMode === "login"
                  ? "bg-white text-slate-800 shadow-sm rounded"
                  : "text-slate-400 hover:text-slate-600"
              }`}
            >
              Log In
            </button>
          </div>

          {authError && (
            <div className="p-3.5 bg-rose-50 border border-rose-100 text-rose-700 rounded-md text-xs 2xl:text-sm font-semibold animate-in fade-in duration-200">
              {authError}
            </div>
          )}

          {otpMessage && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-md text-xs 2xl:text-sm font-semibold animate-in fade-in duration-200">
              {otpMessage}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            
            {/* Email Field - Always Visible */}
            <div className="space-y-1">
              <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Email Address</label>
              <div className="relative flex gap-2">
                <div className="relative flex-1">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                    <Mail size={15} className="2xl:size-[17px]" />
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@business.com"
                    disabled={isOtpSent && authMode === "signup"}
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md pl-10 pr-4 py-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400 disabled:bg-slate-50 disabled:text-slate-500"
                  />
                </div>

                {authMode === "signup" && !isOtpSent && (
                  <button
                    type="button"
                    onClick={handleSendOtp}
                    disabled={isPending}
                    className="px-3.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-[10px] 2xl:text-xs font-bold rounded-md transition shadow-sm cursor-pointer whitespace-nowrap flex items-center justify-center min-w-[90px]"
                  >
                    {isPending ? <Loader2 size={13} className="animate-spin" /> : "Send OTP"}
                  </button>
                )}
              </div>
            </div>

            {/* OTP Input - Visible after OTP is sent, hidden once email is verified */}
            {authMode === "signup" && isOtpSent && !isEmailVerified && (
              <div className="space-y-1 animate-in slide-in-from-top-1 duration-200">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Verification OTP Code</label>
                  <button 
                    type="button" 
                    onClick={handleSendOtp}
                    className="text-[9px] 2xl:text-[10px] text-indigo-600 font-bold hover:underline cursor-pointer"
                  >
                    Resend Code
                  </button>
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                    {isVerifyingOtp ? (
                      <Loader2 size={15} className="2xl:size-[17px] animate-spin text-indigo-500" />
                    ) : (
                      <Key size={15} className="2xl:size-[17px]" />
                    )}
                  </span>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="Enter 6-digit OTP code"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md pl-10 pr-4 py-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400 tracking-[0.2em] font-mono text-center font-bold"
                  />
                </div>
                <p className="text-[10px] text-slate-400">Verifying code automatically once typed...</p>
              </div>
            )}

            {/* Verification Success Checkmark Indicator */}
            {authMode === "signup" && isEmailVerified && (
              <div className="flex items-center gap-1.5 p-3.5 bg-emerald-50/50 border border-emerald-100/60 rounded-md text-emerald-800 text-xs font-bold animate-in zoom-in-95 duration-200">
                <CheckCircle size={16} className="text-emerald-500" />
                Email address verified! Fill out credentials below.
              </div>
            )}

            {/* Account Details - Rendered dynamically ONLY after email verified */}
            {authMode === "signup" && isEmailVerified && (
              <div className="space-y-4 animate-in slide-in-from-bottom-2 duration-300">
                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Full Name</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                      <User size={15} className="2xl:size-[17px]" />
                    </span>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Ramesh Kumar"
                      className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md pl-10 pr-4 py-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Phone Number</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                      <Phone size={15} className="2xl:size-[17px]" />
                    </span>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +91 9999999999"
                      className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md pl-10 pr-4 py-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Create Account Password</label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                      <Lock size={15} className="2xl:size-[17px]" />
                    </span>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md pl-10 pr-4 py-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Login Password Input - Rendered only in login mode */}
            {authMode === "login" && (
              <div className="space-y-1">
                <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Password</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                    <Lock size={15} className="2xl:size-[17px]" />
                  </span>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md pl-10 pr-4 py-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                  />
                </div>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isPending || (authMode === "signup" && !isEmailVerified)}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-md bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-100 disabled:text-slate-400 disabled:border disabled:border-slate-200/50 text-white text-xs 2xl:text-sm font-semibold transition disabled:cursor-not-allowed shadow-sm cursor-pointer"
            >
              {isPending ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  {authMode === "signup" ? "Verify & Register Merchant" : "Sign In & Continue"}
                  <ArrowRight size={13} />
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* STEP 2: STORE ONBOARDING DETAILS */}
      {step === "store" && (
        <div className="space-y-5">
          {onboardError && (
            <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-md text-xs font-semibold">
              {onboardError}
            </div>
          )}

          <form onSubmit={handleOnboardSubmit} className="space-y-4">
            
            <div className="space-y-1">
              <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Store name</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                  <Store size={15} className="2xl:size-[17px]" />
                </span>
                <input
                  type="text"
                  required
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  placeholder="e.g. Apex Electronics Store"
                  className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md pl-10 pr-4 py-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Business Description</label>
              <div className="relative">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Write a brief intro about what you sell..."
                  rows={2}
                  className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md p-3 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Tax ID / GSTIN</label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                  <FileText size={15} className="2xl:size-[17px]" />
                </span>
                <input
                  type="text"
                  required
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  placeholder="e.g. GSTIN123456789"
                  className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md pl-10 pr-4 py-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] 2xl:text-xs font-bold uppercase text-slate-400 tracking-wider">Settlement Bank Details</label>
              <div className="relative">
                <span className="absolute top-3 left-3.5 text-slate-400 pointer-events-none">
                  <CreditCard size={15} className="2xl:size-[17px]" />
                </span>
                <textarea
                  value={bankDetails}
                  onChange={(e) => setBankDetails(e.target.value)}
                  placeholder="A/C Number, Bank Name, IFSC code..."
                  rows={2}
                  className="w-full text-xs 2xl:text-sm text-slate-900 bg-white border border-slate-200 rounded-md pl-10 pr-4 py-2.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition placeholder-slate-400"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-md bg-indigo-600 hover:bg-indigo-700 text-white text-xs 2xl:text-sm font-semibold transition disabled:bg-indigo-400 disabled:cursor-not-allowed shadow-sm cursor-pointer"
            >
              {isPending ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  Submitting Documents...
                </>
              ) : (
                "Submit Seller Onboarding Application"
              )}
            </button>
          </form>
        </div>
      )}

      {/* STEP 3: ONBOARDING SUCCESS REVIEW */}
      {step === "success" && (
        <div className="text-center py-6 space-y-5 select-none animate-in fade-in duration-300">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mx-auto shadow-sm border border-emerald-100/60">
            <CheckCircle size={24} />
          </div>
          
          <div className="space-y-2">
            <h2 className="text-base font-bold text-slate-800">Application Submitted!</h2>
            <p className="text-slate-400 text-xs 2xl:text-sm leading-relaxed max-w-sm mx-auto">
              Your store details have been submitted. An email verification alert has been sent to <span className="font-semibold text-slate-700">{email}</span>. Please verify your address.
            </p>
            <div className="p-3 bg-amber-50/50 border border-amber-100/60 rounded-md text-[11px] 2xl:text-xs text-amber-800 max-w-xs mx-auto leading-normal">
              🔔 <strong>Verification Alert:</strong> Once your email is verified, Super Admin will review your tax docs and activate your store.
            </div>
          </div>

          <div className="pt-2">
            <button
              onClick={() => {
                router.push("/vendor/login");
                router.refresh();
              }}
              className="px-6 py-2 border border-slate-200 bg-white text-slate-700 text-xs 2xl:text-sm font-bold rounded-md hover:bg-slate-50 transition cursor-pointer shadow-sm"
            >
              Back to Login
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
