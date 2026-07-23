"use server";

import { db } from "@/lib/db";
import { uploadToCloudinary } from "@/lib/cloudinary";
import { getUserSession, getAdminSession } from "./auth";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";

// Generate unique URL slug
function generateUniqueSlug(text: string): string {
  const base = text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w\-]+/g, "")
    .replace(/\-\-+/g, "-");
  
  const rand = Math.floor(1000 + Math.random() * 9000).toString();
  return `${base}-${rand}`;
}

/* =========================================================================
   1. CREATE PRODUCT
   ========================================================================= */

const safeParseInt = (val: string | null | undefined, fallback: number | null = null): number | null => {
  if (val === null || val === undefined) return fallback;
  const cleaned = val.trim();
  if (cleaned === "") return fallback;
  const parsed = parseInt(cleaned, 10);
  return isNaN(parsed) ? fallback : parsed;
};

const safeParseFloat = (val: string | null | undefined, fallback: number | null = null): number | null => {
  if (val === null || val === undefined) return fallback;
  const cleaned = val.trim();
  if (cleaned === "") return fallback;
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? fallback : parsed;
};

const safeParseDate = (val: string | null | undefined): Date | null => {
  if (val === null || val === undefined) return null;
  const cleaned = val.trim();
  if (cleaned === "") return null;
  const d = new Date(cleaned);
  return isNaN(d.getTime()) ? null : d;
};

export async function createProduct(prevState: any, formData: FormData) {
  const adminSession = await getAdminSession();
  const vendorSession = await getUserSession();
  
  const headerList = await headers();
  const referer = headerList.get("referer") || "";
  const isVendorFlow = referer.includes("/vendor/dashboard");
  
  const activeSession = isVendorFlow ? vendorSession : (adminSession || vendorSession);
  
  if (!activeSession) {
    return { error: "Please log in first to list inventory." };
  }

  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const categoryIdStr = formData.get("categoryId") as string;
  const brandIdStr = formData.get("brandId") as string; // Read Brand Relation ID
  
  const priceStr = formData.get("price") as string;
  const comparePriceStr = formData.get("comparePrice") as string;
  const sku = formData.get("sku") as string;
  const stockStr = formData.get("stock") as string;

  const variantsJson = formData.get("variants") as string;
  const attributesJson = formData.get("attributes") as string;
  const offerText = formData.get("offerText") as string;

  // New Fields from FormData
  const discountPctStr = formData.get("discountPct") as string;
  const isFlashSale = formData.get("isFlashSale") === "true";
  const flashSaleStartStr = formData.get("flashSaleStart") as string;
  const flashSaleEndStr = formData.get("flashSaleEnd") as string;
  const couponEligible = formData.get("couponEligible") !== "false";

  const minOrderQtyStr = formData.get("minOrderQty") as string;
  const maxOrderQtyStr = formData.get("maxOrderQty") as string;
  const visibility = (formData.get("visibility") as string) || "PUBLISHED";

  const isFeatured = formData.get("isFeatured") === "true";
  const isTrending = formData.get("isTrending") === "true";
  const isNewArrival = formData.get("isNewArrival") === "true";
  const isBestSeller = formData.get("isBestSeller") === "true";

  const commissionRateStr = formData.get("commissionRate") as string;
  const vendorSku = formData.get("vendorSku") as string;
  const vendorNotes = formData.get("vendorNotes") as string;
  const purchasePriceStr = formData.get("purchasePrice") as string;
  const supplierName = formData.get("supplierName") as string;

  const imageFiles = formData.getAll("images") as File[];

  if (!name || !categoryIdStr) {
    return { error: "Product Name and Category are required fields." };
  }

  try {
    const categoryId = parseInt(categoryIdStr);
    const brandId = brandIdStr && brandIdStr !== "none" ? parseInt(brandIdStr) : null;

    const uploadedUrls: string[] = [];
    for (const file of imageFiles) {
      if (file && file.size > 0 && file.name !== "undefined") {
        try {
          const url = await uploadToCloudinary(file);
          uploadedUrls.push(url);
        } catch (uploadErr) {
          console.error("Cloudinary product image upload failure:", uploadErr);
          return { error: "Failed to upload product images to Cloudinary." };
        }
      }
    }

    if (uploadedUrls.length === 0) {
      uploadedUrls.push("https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80");
    }

    const imagesString = uploadedUrls.join(",");

    let productStatus: "ACTIVE" | "DRAFT" | "SUSPENDED" = "DRAFT";
    let vendorId: number | null = null;

    if (isVendorFlow && vendorSession) {
      const vendorRecord = await db.vendor.findUnique({
        where: { userId: vendorSession.id }
      });
      if (vendorRecord) {
        vendorId = vendorRecord.id;
        productStatus = "DRAFT"; 
      }
    } else if (adminSession) {
      productStatus = "ACTIVE"; 
    } else if (vendorSession) {
      const vendorRecord = await db.vendor.findUnique({
        where: { userId: vendorSession.id }
      });
      if (vendorRecord) {
        vendorId = vendorRecord.id;
        productStatus = "DRAFT"; 
      }
    }

    const price = safeParseFloat(priceStr, 0) as number;
    const comparePrice = safeParseFloat(comparePriceStr);
    const stock = safeParseInt(stockStr, 0) as number;
    
    // Parse new numeric / date fields
    const discountPct = safeParseInt(discountPctStr);
    const flashSaleStart = safeParseDate(flashSaleStartStr);
    const flashSaleEnd = safeParseDate(flashSaleEndStr);
    const minOrderQty = safeParseInt(minOrderQtyStr, 1) as number;
    const maxOrderQty = safeParseInt(maxOrderQtyStr);
    const commissionRate = safeParseFloat(commissionRateStr);
    const purchasePrice = safeParseFloat(purchasePriceStr);

    const slug = generateUniqueSlug(name);

    await db.product.create({
      data: {
        name,
        slug,
        description: description || null,
        categoryId,
        brandId, // Connect to Brand
        vendorId,
        price,
        comparePrice,
        sku: sku || `SKU-${slug.toUpperCase()}`,
        stock,
        images: imagesString,
        variants: variantsJson || null,
        attributes: attributesJson || null,
        offerText: offerText || null,
        status: productStatus,
        
        discountPct,
        isFlashSale,
        flashSaleStart,
        flashSaleEnd,
        couponEligible,
        minOrderQty,
        maxOrderQty,
        visibility,
        isFeatured,
        isTrending,
        isNewArrival,
        isBestSeller,
        commissionRate,
        vendorSku: vendorSku || null,
        vendorNotes: vendorNotes || null,
        purchasePrice,
        supplierName: supplierName || null
      }
    });

    if (vendorSession && vendorId) {
      const vendorRecord = await db.vendor.findUnique({
        where: { userId: vendorSession.id }
      });
      await db.notification.create({
        data: {
          title: "New Product Listing",
          message: `Vendor "${vendorRecord?.storeName || 'Seller'}" uploaded product "${name}" (Awaiting active review).`,
          type: "PRODUCT_UPLOAD"
        }
      });
    }

    revalidatePath("/admin/products");
    revalidatePath("/vendor/dashboard/products");
    return { success: true, message: `Product "${name}" saved successfully!` };
  } catch (err: any) {
    console.error("Product creation error:", err);
    return { error: `Failed to save product in database. Error: ${err.message || err}` };
  }
}

/* =========================================================================
   2. READ PRODUCTS LIST & SINGLE VIEW
   ========================================================================= */

export async function getProductsList() {
  try {
    const list = await db.product.findMany({
      include: {
        category: {
          select: { name: true }
        },
        vendor: {
          select: { storeName: true }
        },
        brand: {
          select: { name: true }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return list.map(p => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description || "",
      price: p.price.toString(),
      comparePrice: p.comparePrice ? p.comparePrice.toString() : null,
      sku: p.sku,
      stock: p.stock,
      status: p.status,
      images: p.images.split(","),
      categoryId: p.categoryId,
      categoryName: p.category.name,
      brandName: p.brand ? p.brand.name : "None",
      vendorName: p.vendor ? p.vendor.storeName : "Super Admin",
      offerText: p.offerText,
      attributes: p.attributes || null,
      variants: p.variants || null,
      createdAt: p.createdAt.toISOString(),
      
      // New Enterprise eCommerce fields
      discountPct: p.discountPct,
      isFlashSale: p.isFlashSale,
      flashSaleStart: p.flashSaleStart ? p.flashSaleStart.toISOString() : null,
      flashSaleEnd: p.flashSaleEnd ? p.flashSaleEnd.toISOString() : null,
      couponEligible: p.couponEligible,
      minOrderQty: p.minOrderQty,
      maxOrderQty: p.maxOrderQty,
      visibility: p.visibility,
      isFeatured: p.isFeatured,
      isTrending: p.isTrending,
      isNewArrival: p.isNewArrival,
      isBestSeller: p.isBestSeller,
      commissionRate: p.commissionRate ? p.commissionRate.toString() : null,
      vendorSku: p.vendorSku,
      vendorNotes: p.vendorNotes,
      purchasePrice: p.purchasePrice ? p.purchasePrice.toString() : null,
      supplierName: p.supplierName,
      vendorId: p.vendorId
    }));
  } catch (err) {
    console.error("Error fetching products:", err);
    return [];
  }
}

export async function getProductById(id: number) {
  try {
    const product = await db.product.findUnique({
      where: { id }
    });
    
    if (!product) return null;

    return {
      id: product.id,
      vendorId: product.vendorId,
      name: product.name,
      slug: product.slug,
      description: product.description || "",
      price: product.price.toString(),
      comparePrice: product.comparePrice ? product.comparePrice.toString() : "",
      sku: product.sku,
      stock: product.stock,
      images: product.images,
      variants: product.variants || "",
      attributes: product.attributes || "",
      offerText: product.offerText || "",
      categoryId: product.categoryId,
      brandId: product.brandId ? product.brandId : null,
      status: product.status,
      
      // New Enterprise eCommerce fields
      discountPct: product.discountPct,
      isFlashSale: product.isFlashSale,
      flashSaleStart: product.flashSaleStart ? product.flashSaleStart.toISOString().slice(0, 16) : "",
      flashSaleEnd: product.flashSaleEnd ? product.flashSaleEnd.toISOString().slice(0, 16) : "",
      couponEligible: product.couponEligible,
      minOrderQty: product.minOrderQty,
      maxOrderQty: product.maxOrderQty || "",
      visibility: product.visibility,
      isFeatured: product.isFeatured,
      isTrending: product.isTrending,
      isNewArrival: product.isNewArrival,
      isBestSeller: product.isBestSeller,
      commissionRate: product.commissionRate ? product.commissionRate.toString() : "",
      vendorSku: product.vendorSku || "",
      vendorNotes: product.vendorNotes || "",
      purchasePrice: product.purchasePrice ? product.purchasePrice.toString() : "",
      supplierName: product.supplierName || ""
    };
  } catch (err) {
    console.error("Error fetching product by id:", err);
    return null;
  }
}

/* =========================================================================
   3. UPDATE PRODUCT ACTION
   ========================================================================= */

export async function updateProduct(productId: number, prevState: any, formData: FormData) {
  const adminSession = await getAdminSession();
  const vendorSession = await getUserSession();
  
  if (!adminSession && !vendorSession) {
    return { error: "Please log in first to update product." };
  }

  const name = formData.get("name") as string;
  const description = formData.get("description") as string;
  const categoryIdStr = formData.get("categoryId") as string;
  const brandIdStr = formData.get("brandId") as string;
  
  const priceStr = formData.get("price") as string;
  const comparePriceStr = formData.get("comparePrice") as string;
  const sku = formData.get("sku") as string;
  const stockStr = formData.get("stock") as string;

  const variantsJson = formData.get("variants") as string;
  const attributesJson = formData.get("attributes") as string;
  const offerText = formData.get("offerText") as string;

  // New fields from FormData for update
  const discountPctStr = formData.get("discountPct") as string;
  const isFlashSale = formData.get("isFlashSale") === "true";
  const flashSaleStartStr = formData.get("flashSaleStart") as string;
  const flashSaleEndStr = formData.get("flashSaleEnd") as string;
  const couponEligible = formData.get("couponEligible") !== "false";

  const minOrderQtyStr = formData.get("minOrderQty") as string;
  const maxOrderQtyStr = formData.get("maxOrderQty") as string;
  const visibility = (formData.get("visibility") as string) || "PUBLISHED";

  const isFeatured = formData.get("isFeatured") === "true";
  const isTrending = formData.get("isTrending") === "true";
  const isNewArrival = formData.get("isNewArrival") === "true";
  const isBestSeller = formData.get("isBestSeller") === "true";

  const commissionRateStr = formData.get("commissionRate") as string;
  const vendorSku = formData.get("vendorSku") as string;
  const vendorNotes = formData.get("vendorNotes") as string;
  const purchasePriceStr = formData.get("purchasePrice") as string;
  const supplierName = formData.get("supplierName") as string;

  const imageFiles = formData.getAll("images") as File[];
  const existingImagesStr = formData.get("existingImages") as string;

  if (!name || !categoryIdStr) {
    return { error: "Product Name and Category are required." };
  }

  try {
    const categoryId = parseInt(categoryIdStr);
    const brandId = brandIdStr && brandIdStr !== "none" ? parseInt(brandIdStr) : null;
    
    let finalImagesString = existingImagesStr || "";

    const uploadedUrls: string[] = [];
    for (const file of imageFiles) {
      if (file && file.size > 0 && file.name !== "undefined") {
        try {
          const url = await uploadToCloudinary(file);
          uploadedUrls.push(url);
        } catch (uploadErr) {
          console.error("Cloudinary upload failed inside update:", uploadErr);
          return { error: "Failed to upload new product images to Cloudinary." };
        }
      }
    }

    if (uploadedUrls.length > 0) {
      finalImagesString = uploadedUrls.join(",");
    }

    if (!finalImagesString) {
      finalImagesString = "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80";
    }

    const price = safeParseFloat(priceStr, 0) as number;
    const comparePrice = safeParseFloat(comparePriceStr);
    const stock = safeParseInt(stockStr, 0) as number;

    // Parse new numeric / date fields
    const discountPct = safeParseInt(discountPctStr);
    const flashSaleStart = safeParseDate(flashSaleStartStr);
    const flashSaleEnd = safeParseDate(flashSaleEndStr);
    const minOrderQty = safeParseInt(minOrderQtyStr, 1) as number;
    const maxOrderQty = safeParseInt(maxOrderQtyStr);
    const commissionRate = safeParseFloat(commissionRateStr);
    const purchasePrice = safeParseFloat(purchasePriceStr);

    await db.product.update({
      where: { id: productId },
      data: {
        name,
        description: description || null,
        category: { connect: { id: categoryId } },
        brand: brandId ? { connect: { id: brandId } } : { disconnect: true },
        price,
        comparePrice,
        sku: sku || `SKU-${productId}`,
        stock,
        images: finalImagesString,
        variants: variantsJson || null,
        attributes: attributesJson || null,
        offerText: offerText || null,
        
        discountPct,
        isFlashSale,
        flashSaleStart,
        flashSaleEnd,
        couponEligible,
        minOrderQty,
        maxOrderQty,
        visibility,
        isFeatured,
        isTrending,
        isNewArrival,
        isBestSeller,
        commissionRate,
        vendorSku: vendorSku || null,
        vendorNotes: vendorNotes || null,
        purchasePrice,
        supplierName: supplierName || null
      }
    });

    revalidatePath("/admin/products");
    revalidatePath("/vendor/dashboard/products");
    return { success: true, message: "Product updated successfully!" };
  } catch (err: any) {
    console.error("Product update error:", err);
    return { error: `Failed to update product details. Error: ${err.message || err}` };
  }
}

/* =========================================================================
   4. DELETE PRODUCT ACTION
   ========================================================================= */

export async function deleteProductAction(id: number) {
  try {
    await db.product.delete({
      where: { id }
    });
    revalidatePath("/admin/products");
    revalidatePath("/vendor/dashboard/products");
    return { success: true, message: "Product deleted successfully from catalog." };
  } catch (err) {
    console.error("Error deleting product:", err);
    return { error: "Failed to delete product from database." };
  }
}

/* =========================================================================
   5. TOGGLE PRODUCT STATUS ACTION
   ========================================================================= */

export async function toggleProductStatusAction(id: number, currentStatus: "ACTIVE" | "DRAFT" | "SUSPENDED") {
  try {
    const nextStatus = currentStatus === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    
    await db.product.update({
      where: { id },
      data: { status: nextStatus }
    });
    
    revalidatePath("/admin/products");
    revalidatePath("/vendor/dashboard/products");
    return { success: true, message: `Product status updated to ${nextStatus}.` };
  } catch (err) {
    console.error("Error toggling product status:", err);
    return { error: "Failed to update product status." };
  }
}

/* =========================================================================
   6. FETCH VENDOR-SPECIFIC PRODUCTS
   ========================================================================= */

export async function getVendorProducts() {
  try {
    const session = await getUserSession();
    if (!session) return [];

    const vendor = await db.vendor.findUnique({
      where: { userId: session.id }
    });

    if (!vendor) return [];

    const list = await db.product.findMany({
      where: { vendorId: vendor.id },
      include: {
        category: {
          select: { name: true }
        },
        brand: {
          select: { name: true }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return list.map(p => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: p.price.toString(),
      comparePrice: p.comparePrice ? p.comparePrice.toString() : null,
      sku: p.sku,
      stock: p.stock,
      status: p.status,
      images: p.images.split(","),
      categoryName: p.category.name,
      brandName: p.brand ? p.brand.name : "None",
      vendorName: vendor.storeName,
      offerText: p.offerText,
      createdAt: p.createdAt.toISOString()
    }));
  } catch (err) {
    console.error("Error fetching vendor products:", err);
    return [];
  }
}

export async function bulkImportProductsAction(productsList: {
  name: string;
  sku: string;
  price: number;
  stock: number;
  categoryName: string;
  description?: string;
  imageUrl?: string;
}[]) {
  try {
    const session = await getUserSession();
    let vendorId = null;

    if (session && session.role === "VENDOR") {
      const vendorProfile = await db.vendor.findUnique({
        where: { userId: session.id }
      });
      if (vendorProfile) {
        vendorId = vendorProfile.id;
      }
    }

    let successCount = 0;
    let skipCount = 0;

    for (const item of productsList) {
      if (!item.name || !item.sku || isNaN(item.price)) {
        skipCount++;
        continue;
      }

      // Check if SKU exists
      const existingProduct = await db.product.findUnique({
        where: { sku: item.sku }
      });
      if (existingProduct) {
        skipCount++;
        continue;
      }

      // Find or create Category dynamically
      let category = await db.category.findFirst({
        where: { name: { equals: item.categoryName } }
      });

      if (!category) {
        const slug = item.categoryName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        category = await db.category.create({
          data: {
            name: item.categoryName,
            slug: slug || `cat-${Date.now()}`
          }
        });
      }

      const slug = item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") + "-" + Math.random().toString(36).substring(2, 6);
      const images = item.imageUrl || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80";

      await db.product.create({
        data: {
          name: item.name,
          sku: item.sku,
          price: item.price,
          stock: item.stock,
          description: item.description || null,
          slug,
          images,
          status: "ACTIVE",
          category: { connect: { id: category.id } },
          ...(vendorId ? { vendor: { connect: { id: vendorId } } } : {})
        }
      });

      successCount++;
    }

    revalidatePath("/admin/products");
    revalidatePath("/vendor/dashboard/products");

    return { success: true, message: `Successfully imported ${successCount} products. Skipped ${skipCount} duplicates/invalid rows.` };
  } catch (err: any) {
    console.error("Bulk import failed:", err);
    return { error: err.message || "Bulk import transaction failed." };
  }
}
