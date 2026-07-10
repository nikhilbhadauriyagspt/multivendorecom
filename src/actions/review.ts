"use server";

import { db } from "@/lib/db";
import { getUserSession, getAdminSession } from "./auth";
import { revalidatePath } from "next/cache";

/* =========================================================================
   1. CREATE REVIEW ACTION
   ========================================================================= */

export async function createReviewAction(prevState: any, formData: FormData) {
  const session = await getUserSession();
  if (!session) {
    return { error: "Please log in first to submit a rating/review." };
  }

  const productIdStr = formData.get("productId") as string;
  const ratingStr = formData.get("rating") as string;
  const comment = formData.get("comment") as string;

  const imageUrl = formData.get("imageUrl") as string;

  if (!productIdStr || !ratingStr) {
    return { error: "Product ID and Rating are required." };
  }

  const productId = parseInt(productIdStr);
  const rating = parseInt(ratingStr);

  if (isNaN(productId) || isNaN(rating) || rating < 1 || rating > 5) {
    return { error: "Invalid rating value. Must be between 1 and 5." };
  }

  try {
    // Check if product exists and is active
    const product = await db.product.findUnique({
      where: { id: productId }
    });

    if (!product) {
      return { error: "Product not found." };
    }

    // Optional constraint: Check if customer already reviewed this product to avoid spamming
    const existingReview = await db.review.findFirst({
      where: {
        productId,
        customerId: session.id
      }
    });

    if (existingReview) {
      // Update existing review instead of creating duplicate
      await db.review.update({
        where: { id: existingReview.id },
        data: {
          rating,
          comment: comment || null,
          imageUrl: imageUrl || null
        }
      });
      revalidatePath(`/products/${productId}`);
      return { success: true, message: "Your review has been updated successfully!" };
    }

    // Create new review
    await db.review.create({
      data: {
        productId,
        customerId: session.id,
        rating,
        comment: comment || null,
        imageUrl: imageUrl || null
      }
    });

    revalidatePath(`/products/${productId}`);
    return { success: true, message: "Review submitted successfully!" };
  } catch (err: any) {
    console.error("Error creating review:", err);
    return { error: "Failed to save review. Please try again." };
  }
}

/* =========================================================================
   2. READ REVIEWS (PRODUCT SPECIFIC)
   ========================================================================= */

export async function getProductReviews(productId: number) {
  try {
    const list = await db.review.findMany({
      where: { productId },
      include: {
        customer: {
          select: {
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return list.map((r: any) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment || "",
      createdAt: r.createdAt.toISOString(),
      customerName: r.customer.name,
      customerEmail: r.customer.email
    }));
  } catch (err) {
    console.error("Error fetching product reviews:", err);
    return [];
  }
}

/* =========================================================================
   3. VENDOR-SPECIFIC REVIEWS
   ========================================================================= */

export async function getVendorProductReviews() {
  const session = await getUserSession();
  if (!session || session.role !== "VENDOR") {
    return [];
  }

  try {
    // Find vendor profile
    const vendor = await db.vendor.findUnique({
      where: { userId: session.id }
    });

    if (!vendor) return [];

    const list = await db.review.findMany({
      where: {
        product: {
          vendorId: vendor.id
        }
      },
      include: {
        customer: {
          select: { name: true, email: true }
        },
        product: {
          select: { name: true, id: true }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return list.map((r: any) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment || "",
      createdAt: r.createdAt.toISOString(),
      customerName: r.customer.name,
      customerEmail: r.customer.email,
      productName: r.product.name,
      productId: r.product.id
    }));
  } catch (err) {
    console.error("Error fetching vendor reviews:", err);
    return [];
  }
}

/* =========================================================================
   4. ADMIN GLOBAL REVIEWS
   ========================================================================= */

export async function getAllReviews() {
  const adminSession = await getAdminSession();
  if (!adminSession) {
    return [];
  }

  try {
    const list = await db.review.findMany({
      include: {
        customer: {
          select: { name: true, email: true }
        },
        product: {
          select: {
            name: true,
            id: true,
            vendor: {
              select: { storeName: true }
            }
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return list.map((r: any) => ({
      id: r.id,
      rating: r.rating,
      comment: r.comment || "",
      createdAt: r.createdAt.toISOString(),
      customerName: r.customer.name,
      customerEmail: r.customer.email,
      productName: r.product.name,
      productId: r.product.id,
      vendorName: r.product.vendor ? r.product.vendor.storeName : "Super Admin"
    }));
  } catch (err) {
    console.error("Error fetching all reviews:", err);
    return [];
  }
}

/* =========================================================================
   5. DELETE REVIEW ACTION
   ========================================================================= */

export async function deleteReviewAction(id: number) {
  const session = await getUserSession();
  const adminSession = await getAdminSession();

  if (!session && !adminSession) {
    return { error: "Unauthorized access." };
  }

  try {
    const review = await db.review.findUnique({
      where: { id }
    });

    if (!review) {
      return { error: "Review not found." };
    }

    // Authorization check: User must be Admin or the owner customer of the review
    const isOwner = session && review.customerId === session.id;
    const isAdmin = !!adminSession;

    if (!isOwner && !isAdmin) {
      return { error: "Unauthorized to delete this review." };
    }

    await db.review.delete({
      where: { id }
    });

    revalidatePath(`/products/${review.productId}`);
    return { success: true, message: "Review deleted successfully." };
  } catch (err) {
    console.error("Error deleting review:", err);
    return { error: "Failed to delete review. Please try again." };
  }
}
