"use client";

import React, { useState } from "react";
import { deleteReviewAction } from "@/actions/review";
import { Star, Trash2, ShieldAlert, CheckCircle, Search, MessageSquare } from "lucide-react";

interface AdminReviewItem {
  id: number;
  rating: number;
  comment: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  productName: string;
  productId: number;
  vendorName: string;
}

interface ManageReviewsPanelProps {
  initialReviews: AdminReviewItem[];
}

export default function ManageReviewsPanel({ initialReviews }: ManageReviewsPanelProps) {
  const [reviews, setReviews] = useState<AdminReviewItem[]>(initialReviews);
  const [searchTerm, setSearchTerm] = useState("");
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to permanently delete this customer review?")) return;
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      const res = await deleteReviewAction(id);
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setSuccessMsg(res.message || "Review deleted successfully.");
        setReviews(reviews.filter((r) => r.id !== id));
      }
    } catch (e) {
      setErrorMsg("Failed to delete the review.");
    }
  };

  const filteredReviews = reviews.filter((r) => {
    const term = searchTerm.toLowerCase();
    return (
      r.customerName.toLowerCase().includes(term) ||
      r.productName.toLowerCase().includes(term) ||
      r.vendorName.toLowerCase().includes(term) ||
      (r.comment && r.comment.toLowerCase().includes(term))
    );
  });

  const renderStars = (rating: number) => {
    const stars = [];
    for (let i = 1; i <= 5; i++) {
      stars.push(
        <Star
          key={i}
          size={12}
          fill={i <= rating ? "currentColor" : "none"}
          className={i <= rating ? "text-amber-500 fill-amber-500" : "text-slate-300"}
        />
      );
    }
    return stars;
  };

  return (
    <div className="space-y-6">
      {/* Alert Messages */}
      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-md text-xs font-semibold flex items-center gap-2">
          <ShieldAlert size={14} className="flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-md text-xs font-semibold flex items-center gap-2">
          <CheckCircle size={14} className="flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Control bar */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between items-center bg-white border border-slate-200/60 p-4 rounded-xl shadow-sm">
        <div className="relative w-full sm:max-w-xs">
          <input
            type="text"
            placeholder="Search by customer, product, vendor..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8.5 pr-3 py-1.5 border border-slate-200 rounded-md text-xs text-slate-800 focus:outline-none focus:border-indigo-600 outline-none font-medium"
          />
          <Search size={13} className="absolute left-3 top-2.5 text-slate-400" />
        </div>
        <div className="text-xs text-slate-500 font-bold whitespace-nowrap">
          Total Reviews: <span className="text-indigo-600 font-black">{filteredReviews.length}</span>
        </div>
      </div>

      {/* Reviews Table */}
      <div className="bg-white border border-slate-200/60 rounded-xl overflow-hidden shadow-sm">
        {filteredReviews.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200/60 text-[10px] font-black uppercase text-slate-400 tracking-wider">
                  <th className="px-6 py-4">Product Info</th>
                  <th className="px-6 py-4">Seller</th>
                  <th className="px-6 py-4">Customer</th>
                  <th className="px-6 py-4 text-center">Rating</th>
                  <th className="px-6 py-4">Comment</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-600">
                {filteredReviews.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/40 transition">
                    <td className="px-6 py-4.5">
                      <a
                        href={`/products/${r.productId}`}
                        target="_blank"
                        className="font-extrabold text-slate-800 hover:text-indigo-600 hover:underline transition block"
                      >
                        {r.productName}
                      </a>
                      <span className="text-[10px] text-slate-400 font-medium font-mono mt-0.5 block">ID: #{r.productId}</span>
                    </td>
                    <td className="px-6 py-4.5 font-bold text-slate-700">
                      {r.vendorName}
                    </td>
                    <td className="px-6 py-4.5">
                      <div className="font-bold text-slate-700">{r.customerName}</div>
                      <div className="text-[10px] text-slate-400 font-medium">{r.customerEmail}</div>
                    </td>
                    <td className="px-6 py-4.5">
                      <div className="flex justify-center text-amber-500 gap-0.5">
                        {renderStars(r.rating)}
                      </div>
                    </td>
                    <td className="px-6 py-4.5 max-w-xs">
                      {r.comment ? (
                        <p className="font-medium text-slate-600 line-clamp-2 leading-relaxed bg-slate-50/50 p-2 rounded border border-slate-100">
                          {r.comment}
                        </p>
                      ) : (
                        <span className="text-slate-400 italic">No comment left</span>
                      )}
                    </td>
                    <td className="px-6 py-4.5 text-slate-400 font-medium">
                      {new Date(r.createdAt).toLocaleDateString("en-US")}
                    </td>
                    <td className="px-6 py-4.5 text-center">
                      <button
                        onClick={() => handleDelete(r.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition cursor-pointer"
                        title="Delete review permanently"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-16 text-center select-none space-y-3">
            <div className="w-14 h-14 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400 mx-auto shadow-sm">
              <MessageSquare size={22} />
            </div>
            <h3 className="text-sm font-bold text-slate-700">No Customer Reviews Found</h3>
            <p className="text-slate-400 text-xs max-w-sm mx-auto">Either there are no ratings in the database yet, or your search term did not match any records.</p>
          </div>
        )}
      </div>
    </div>
  );
}
