import React from "react";
import { getAllReviews } from "@/actions/review";
import ManageReviewsPanel from "@/components/admin/ManageReviewsPanel";

export const metadata = {
  title: "Product Reviews Management - Admin Console",
  description: "Monitor, moderate, and delete customer reviews and ratings.",
};

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const reviews = await getAllReviews();

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 font-sans">
      <div>
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">Customer Reviews Moderation</h1>
        <p className="text-slate-400 text-xs mt-0.5">View and manage ratings submitted by customers across all products and vendors.</p>
      </div>

      <ManageReviewsPanel initialReviews={reviews} />
    </div>
  );
}
