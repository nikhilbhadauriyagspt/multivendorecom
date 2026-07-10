"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function getAllCoupons() {
  try {
    return await db.coupon.findMany({
      orderBy: { createdAt: "desc" }
    });
  } catch (err) {
    console.error("Error fetching coupons:", err);
    return [];
  }
}

export async function createCouponAction(data: {
  code: string;
  discountType: string;
  discountValue: number;
  minCartValue: number;
  description?: string;
  isActive?: boolean;
}) {
  try {
    const uppercaseCode = data.code.trim().toUpperCase();
    if (!uppercaseCode) return { error: "Coupon code is required." };
    if (data.discountValue <= 0) return { error: "Discount value must be greater than 0." };
    if (data.minCartValue < 0) return { error: "Minimum cart value cannot be negative." };

    const existing = await db.coupon.findUnique({
      where: { code: uppercaseCode }
    });

    if (existing) {
      return { error: "A coupon with this code already exists." };
    }

    // Set discountPct for backward compatibility
    const discountPct = data.discountType === "PERCENT" ? Math.min(100, Math.round(data.discountValue)) : 0;

    const coupon = await db.coupon.create({
      data: {
        code: uppercaseCode,
        discountType: data.discountType,
        discountValue: data.discountValue,
        minCartValue: data.minCartValue,
        description: data.description || "",
        discountPct,
        isActive: data.isActive !== false
      }
    });

    revalidatePath("/admin/coupons");
    revalidatePath("/admin/settings");
    return { success: true, coupon };
  } catch (err: any) {
    console.error("Error creating coupon:", err);
    return { error: err.message || "Failed to create coupon." };
  }
}

export async function updateCouponAction(
  id: number,
  data: {
    code?: string;
    discountType?: string;
    discountValue?: number;
    minCartValue?: number;
    description?: string;
    isActive?: boolean;
  }
) {
  try {
    const updateData: any = {};
    if (data.code !== undefined) {
      updateData.code = data.code.trim().toUpperCase();
    }
    if (data.discountType !== undefined) updateData.discountType = data.discountType;
    if (data.discountValue !== undefined) {
      if (data.discountValue <= 0) return { error: "Discount value must be greater than 0." };
      updateData.discountValue = data.discountValue;
    }
    if (data.minCartValue !== undefined) {
      if (data.minCartValue < 0) return { error: "Minimum cart value cannot be negative." };
      updateData.minCartValue = data.minCartValue;
    }
    if (data.description !== undefined) updateData.description = data.description;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    // Maintain discountPct value
    if (updateData.discountType === "PERCENT" && updateData.discountValue !== undefined) {
      updateData.discountPct = Math.min(100, Math.round(updateData.discountValue));
    }

    const coupon = await db.coupon.update({
      where: { id },
      data: updateData
    });

    revalidatePath("/admin/coupons");
    revalidatePath("/admin/settings");
    return { success: true, coupon };
  } catch (err: any) {
    console.error("Error updating coupon:", err);
    return { error: err.message || "Failed to update coupon." };
  }
}

export async function deleteCouponAction(id: number) {
  try {
    await db.coupon.delete({
      where: { id }
    });
    revalidatePath("/admin/coupons");
    revalidatePath("/admin/settings");
    return { success: true };
  } catch (err: any) {
    console.error("Error deleting coupon:", err);
    return { error: err.message || "Failed to delete coupon." };
  }
}

export async function verifyCouponAction(code: string) {
  try {
    const uppercaseCode = code.trim().toUpperCase();
    const coupon = await db.coupon.findUnique({
      where: { code: uppercaseCode }
    });

    if (!coupon) {
      return { error: "Invalid coupon code." };
    }

    if (!coupon.isActive) {
      return { error: "This coupon is no longer active." };
    }

    return { 
      success: true, 
      code: coupon.code, 
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minCartValue: coupon.minCartValue,
      description: coupon.description,
      discountPct: coupon.discountPct 
    };
  } catch (err) {
    console.error("Error verifying coupon:", err);
    return { error: "Failed to verify coupon." };
  }
}
