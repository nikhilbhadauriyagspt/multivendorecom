import React from "react";
import { notFound } from "next/navigation";
import { getProductsList } from "@/actions/product";
import { getUserSession } from "@/actions/auth";
import { getAllCategories } from "@/actions/category";
import { getAllBrands } from "@/actions/brand";
import { getApprovedVendors } from "@/actions/vendor";
import { getProductReviews } from "@/actions/review";
import ProductDetailPageClient from "@/components/customer/ProductDetailPageClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const allProducts = await getProductsList();
  
  // Try to find by slug first, then fallback to id
  let product = allProducts.find((p) => p.slug === resolvedParams.slug);
  if (!product) {
    const pId = parseInt(resolvedParams.slug);
    if (!isNaN(pId)) {
      product = allProducts.find((p) => p.id === pId);
    }
  }

  if (!product) {
    return {
      title: "Product Not Found",
    };
  }
  return {
    title: `${product.name} - MultiMarket Catalog`,
    description: product.description || `Explore ${product.name} specs, pricing, and details on MultiMarket.`,
  };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const resolvedParams = await params;
  const allProducts = await getProductsList();

  // Resolve product: match by slug first, fallback to numeric ID
  let product = allProducts.find((p: any) => p.slug === resolvedParams.slug);
  if (!product) {
    const pId = parseInt(resolvedParams.slug);
    if (!isNaN(pId)) {
      product = allProducts.find((p: any) => p.id === pId);
    }
  }

  if (!product || product.status !== "ACTIVE") {
    notFound();
  }

  const [session, categories, brands, vendors, reviews] = await Promise.all([
    getUserSession(),
    getAllCategories(),
    getAllBrands(),
    getApprovedVendors(),
    getProductReviews(product.id)
  ]);

  // Get related products in the same category
  let relatedProducts = allProducts
    .filter((p: any) => p.categoryId === product.categoryId && p.id !== product.id && p.status === "ACTIVE")
    .slice(0, 4);

  // Fallback: If no other products exist in the same category, show other active catalog items
  if (relatedProducts.length === 0) {
    relatedProducts = allProducts
      .filter((p: any) => p.id !== product.id && p.status === "ACTIVE")
      .slice(0, 4);
  }

  return (
    <ProductDetailPageClient 
      product={product}
      relatedProducts={relatedProducts}
      session={session}
      categories={categories}
      brands={brands}
      vendors={vendors}
      initialReviews={reviews}
      products={allProducts}
    />
  );
}
