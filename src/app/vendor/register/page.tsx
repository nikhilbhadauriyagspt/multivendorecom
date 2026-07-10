import React from "react";
import { getUserSession } from "@/actions/auth";
import OnboardWizard from "@/components/vendor/OnboardWizard";

export const metadata = {
  title: "Merchant Onboarding - Become a Seller",
  description: "Register your business and start selling on our platform.",
};

export default async function VendorRegisterPage() {
  const session = await getUserSession();

  return (
    <div className="min-h-screen bg-slate-50/50 flex flex-col justify-center items-center p-6 font-sans">
      <OnboardWizard initialSession={session} />
    </div>
  );
}
