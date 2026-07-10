"use server";

import { db } from "@/lib/db";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { revalidatePath } from "next/cache";

// Generate clean URL slug from name
function generateSlug(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-");
}

/* =========================================================================
   1. CREATE BRAND ACTION
   ========================================================================= */

export async function createBrandAction(prevState: any, formData: FormData) {
  const name = formData.get("name") as string;
  const imageFile = formData.get("image") as File;

  if (!name) {
    return { error: "Brand name is required." };
  }

  try {
    const slug = generateSlug(name);
    
    // Check duplicate
    const existing = await db.brand.findUnique({
      where: { slug }
    });

    if (existing) {
      // Just return the existing brand details to prevent blocking the user
      return { 
        success: true, 
        message: `Brand "${name}" already exists.`, 
        brand: { id: existing.id, name: existing.name } 
      };
    }

    // Upload logo to Cloudinary
    let imageUrl = null;
    if (imageFile && imageFile.size > 0 && imageFile.name !== "undefined") {
      try {
        imageUrl = await uploadToCloudinary(imageFile);
      } catch (uploadErr) {
        console.error("Cloudinary brand logo upload failed:", uploadErr);
      }
    }

    const brand = await db.brand.create({
      data: {
        name,
        slug,
        image: imageUrl
      }
    });

    revalidatePath("/admin/products/add");
    revalidatePath("/vendor/dashboard/products/add");

    return { 
      success: true, 
      message: `Brand "${name}" created successfully!`,
      brand: { id: brand.id, name: brand.name }
    };
  } catch (err: any) {
    console.error("Error creating brand:", err);
    return { error: "Failed to create brand in the database." };
  }
}

/* =========================================================================
   2. FETCH ALL BRANDS LIST
   ========================================================================= */

export async function getAllBrands() {
  try {
    const list = await db.brand.findMany({
      orderBy: { name: "asc" }
    });
    return list.map(b => ({
      id: b.id,
      name: b.name,
      slug: b.slug,
      image: b.image
    }));
  } catch (err) {
    console.error("Error fetching brands:", err);
    return [];
  }
}
