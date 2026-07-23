import React from "react";
import { getVendorProductReviews } from "@/actions/review";
import { Star, MessageSquare, Calendar, User } from "lucide-react";

export const metadata = {
  title: "Seller Reviews - Vendor Console",
  description: "View customer feedback and product ratings for your store.",
};

export const dynamic = "force-dynamic";

export default async function VendorReviewsPage() {
  const reviews = await getVendorProductReviews();

  return (
    <div className="p-8 max-w-[1500px] w-full mx-auto space-y-6 font-sans">
      {/* Title */}
      <div className="border-b border-slate-200/60 pb-5">
        <h1 className="text-xl font-bold text-slate-800 tracking-tight">Customer Reviews</h1>
        <p className="text-slate-400 text-xs mt-0.5">Read feedback and inspect ratings left by buyers for your listed products.</p>
      </div>

      {/* Reviews Table */}
      <div className="bg-white border border-slate-200/60 shadow-xs rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100">
          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Feedbacks Log ({reviews.length})</h3>
        </div>

        {reviews.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-150 text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                  <th className="p-4 pl-6">Customer</th>
                  <th className="p-4">Product Reviewed</th>
                  <th className="p-4">Rating</th>
                  <th className="p-4">Comment</th>
                  <th className="p-4 pr-6 text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {reviews.map((r: any) => (
                  <tr key={r.id} className="hover:bg-slate-50/20 transition">
                    <td className="p-4 pl-6">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center font-bold text-[10px]">
                          {r.customerName.substring(0, 2).toUpperCase()}
                        </div>
                        <span className="font-semibold text-slate-850">{r.customerName}</span>
                      </div>
                    </td>
                    <td className="p-4 font-semibold text-slate-700">{r.productName}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-0.5 text-amber-500">
                        {Array.from({ length: r.rating }).map((_, i) => (
                          <Star key={i} size={11} className="fill-current" />
                        ))}
                      </div>
                    </td>
                    <td className="p-4 max-w-sm">
                      <p className="text-slate-500 font-medium leading-relaxed italic">"{r.comment || "No comment left."}"</p>
                    </td>
                    <td className="p-4 pr-6 text-right text-slate-450 font-semibold">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center text-slate-400 space-y-2">
            <MessageSquare className="mx-auto text-slate-200" size={32} />
            <h4 className="text-xs font-bold text-slate-700">No ratings yet</h4>
            <p className="text-[10px] text-slate-400">Reviews will display here once customers write feedback on delivered orders.</p>
          </div>
        )}
      </div>
    </div>
  );
}
