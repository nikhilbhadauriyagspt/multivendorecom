import React from "react";
import { getTopLevelCategories, getAllCategories } from "@/actions/category";
import CategoryDashboard from "@/components/admin/CategoryDashboard";

export const metadata = {
  title: "Categories Management - Admin Console",
  description: "Create and organize top-level categories and nested subcategories.",
};

// Ensure dynamic rendering to fetch fresh entries
export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  const topCategories = await getTopLevelCategories();
  const allCategories = await getAllCategories();

  return (
    <CategoryDashboard
      initialTopCategories={topCategories}
      initialAllCategories={allCategories}
    />
  );
}
