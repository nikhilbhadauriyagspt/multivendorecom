import React from "react";
import { getProductById } from "@/actions/product";
import { getAllCategories } from "@/actions/category";
import { getAllBrands } from "@/actions/brand";
import { getUserSession } from "@/actions/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
import EditProductForm from "@/components/admin/EditProductForm";

interface VendorEditProductPageProps {
  params: Promise<{
    id: string;
  }>;
}

export const metadata = {
  title: "Edit Product - Seller Dashboard",
  description: "Modify your listed food dish details, variants pricing, and gallery images.",
};

export const dynamic = "force-dynamic";

export default async function VendorEditProductPage({ params }: VendorEditProductPageProps) {
  const { id } = await params;
  const productId = parseInt(id);

  if (isNaN(productId)) {
    redirect("/vendor/dashboard/products");
  }

  const session = await getUserSession();
  if (!session) {
    redirect("/vendor/login");
  }

  // Fetch vendor profile
  const vendor = await db.vendor.findUnique({
    where: { userId: session.id }
  });

  if (!vendor) {
    redirect("/vendor/register");
  }

  // Fetch product, categories, and brands in parallel
  const [product, categories, brands] = await Promise.all([
    getProductById(productId),
    getAllCategories(),
    getAllBrands(),
  ]);

  if (!product) {
    redirect("/vendor/dashboard/products");
  }

  // Security check: Verify product belongs to this vendor
  if (product.vendorId !== vendor.id) {
    redirect("/vendor/dashboard/products");
  }

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 2xl:space-y-8 font-sans">
      <div>
        <h1 className="text-xl 2xl:text-2xl font-bold text-slate-800 tracking-tight">Edit Product</h1>
        <p className="text-slate-400 text-xs 2xl:text-sm mt-0.5">Update details for your listing: <strong className="text-slate-700">{product.name}</strong>.</p>
      </div>

      <EditProductForm categories={categories} product={product} initialBrands={brands} />
    </div>
  );
}
