"use server";

import { db } from "@/lib/db";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { revalidatePath } from "next/cache";

/* =========================================================================
   1. CREATE BANNER ACTION
   ========================================================================= */

export async function createBannerAction(prevState: any, formData: FormData) {
  const title = formData.get("title") as string;
  const subtitle = formData.get("subtitle") as string;
  const link = formData.get("link") as string;
  const type = (formData.get("type") as string) || "HERO";
  const bgGradient = (formData.get("bgGradient") as string) || "from-[#007e6f] to-[#005a4e]";
  const imageFile = formData.get("image") as File;

  if (!imageFile || imageFile.size === 0) {
    return { error: "Banner Image file is required." };
  }

  try {
    // Upload image file to Cloudinary
    let imageUrl = "";
    try {
      imageUrl = await uploadToCloudinary(imageFile);
    } catch (uploadErr) {
      console.error("Cloudinary banner upload failure:", uploadErr);
      return { error: "Failed to upload banner image to Cloudinary." };
    }

    await db.banner.create({
      data: {
        title: title || null,
        subtitle: subtitle || null,
        link: link || "#",
        image: imageUrl,
        isActive: true,
        type: type,
        bgGradient: bgGradient
      }
    });

    revalidatePath("/");
    revalidatePath("/admin/banners");

    return { success: true, message: "Banner created successfully!" };
  } catch (err: any) {
    console.error("Error creating banner:", err);
    return { error: "Failed to create banner inside database." };
  }
}

/* =========================================================================
   2. FETCH BANNERS
   ========================================================================= */

export async function getBanners() {
  try {
    return await db.banner.findMany({
      orderBy: { createdAt: "desc" }
    });
  } catch (err) {
    console.error("Error fetching banners:", err);
    return [];
  }
}

export async function getActiveBanners() {
  try {
    return await db.banner.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" }
    });
  } catch (err) {
    console.error("Error fetching active banners:", err);
    return [];
  }
}

/* =========================================================================
   3. TOGGLE BANNER STATUS ACTION
   ========================================================================= */

export async function toggleBannerStatusAction(id: number, currentStatus: boolean) {
  try {
    await db.banner.update({
      where: { id },
      data: { isActive: !currentStatus }
    });

    revalidatePath("/");
    revalidatePath("/admin/banners");

    return { success: true, message: "Banner status updated successfully!" };
  } catch (err) {
    console.error("Error toggling banner status:", err);
    return { error: "Failed to update banner status." };
  }
}

/* =========================================================================
   4. DELETE BANNER ACTION
   ========================================================================= */

export async function deleteBannerAction(id: number) {
  try {
    await db.banner.delete({
      where: { id }
    });

    revalidatePath("/");
    revalidatePath("/admin/banners");

    return { success: true, message: "Banner deleted successfully!" };
  } catch (err) {
    console.error("Error deleting banner:", err);
    return { error: "Failed to delete banner from database." };
  }
}
