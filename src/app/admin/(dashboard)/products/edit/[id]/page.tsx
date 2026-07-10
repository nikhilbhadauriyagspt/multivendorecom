import React from "react";
import { getProductById } from "@/actions/product";
import { getAllCategories } from "@/actions/category";
import { getAllBrands } from "@/actions/brand";
import { redirect } from "next/navigation";
import EditProductForm from "@/components/admin/EditProductForm";

interface EditProductPageProps {
  params: Promise<{
    id: string;
  }>;
}

export const metadata = {
  title: "Edit Product - Admin Console",
  description: "Modify listed product properties, variants, prices, and images.",
};

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: EditProductPageProps) {
  const { id } = await params;
  const productId = parseInt(id);

  if (isNaN(productId)) {
    redirect("/admin/products");
  }

  // Fetch product, categories, and brands in parallel
  const [product, categories, brands] = await Promise.all([
    getProductById(productId),
    getAllCategories(),
    getAllBrands(),
  ]);

  if (!product) {
    redirect("/admin/products");
  }

  return (
    <div className="p-8 max-w-[1600px] w-full mx-auto space-y-6 2xl:space-y-8 font-sans">
      <div>
        <h1 className="text-xl 2xl:text-2xl font-bold text-slate-800 tracking-tight">Edit Product</h1>
        <p className="text-slate-400 text-xs 2xl:text-sm mt-0.5">Update catalog details for: <strong className="text-slate-700">{product.name}</strong>.</p>
      </div>

      <EditProductForm categories={categories} product={product} initialBrands={brands} />
    </div>
  );
}
