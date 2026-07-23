"use server";

import { db } from "@/lib/db";
import { getUserSession } from "./auth";
import nodemailer from "nodemailer";

// Vendor status types
export type VendorStatus = "PENDING" | "APPROVED" | "SUSPENDED";

// Helper for Nodemailer SMTP Transporter
const getTransporter = () => {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || "mail.webnexatechnologies.com",
    port: parseInt(process.env.SMTP_PORT || "465"),
    secure: true,
    auth: {
      user: process.env.SMTP_USER || "info@webnexatechnologies.com",
      pass: process.env.SMTP_PASS || "Webnexa@23$",
    },
  });
};

/* =========================================================================
   1. VENDOR ONBOARDING / REGISTRATION
   ========================================================================= */

export async function registerVendor(prevState: any, formData: FormData) {
  const session = await getUserSession();
  
  if (!session) {
    return { error: "Please log in first to apply as a seller." };
  }

  const storeName = formData.get("storeName") as string;
  const description = formData.get("description") as string;
  const taxId = formData.get("taxId") as string;
  const bankDetails = formData.get("bankDetails") as string;

  if (!storeName || !taxId) {
    return { error: "Store Name and Tax ID/GSTIN are required fields." };
  }

  try {
    // 1. Check if user already has a vendor request
    const existingVendor = await db.vendor.findUnique({
      where: { userId: session.id },
    });

    if (existingVendor) {
      if (existingVendor.status === "PENDING") {
        return { error: "Your seller application is already pending admin review." };
      }
      if (existingVendor.status === "APPROVED") {
        return { error: "You are already registered as an active vendor." };
      }
      if (existingVendor.status === "SUSPENDED") {
        return { error: "Your seller account has been suspended. Please contact support." };
      }
    }

    // 2. Check if storeName is already registered by someone else
    const duplicateStore = await db.vendor.findUnique({
      where: { storeName },
    });

    if (duplicateStore) {
      return { error: "This Store Name is already taken. Please choose another name." };
    }

    // 3. Create the pending vendor profile, update user role, and log admin notification
    await db.$transaction([
      db.vendor.create({
        data: {
          userId: session.id,
          storeName,
          description: description || null,
          taxId,
          bankDetails: bankDetails || null,
          status: "PENDING",
          commissionRate: 10.00,
        },
      }),
      db.user.update({
        where: { id: session.id },
        data: { role: "VENDOR" },
      }),
      db.notification.create({
        data: {
          title: "New Vendor Application",
          message: `Store "${storeName}" has submitted a pending onboarding application.`,
          type: "VENDOR_REGISTER",
        },
      }),
    ]);

    return { success: true, message: "Onboarding application submitted successfully!" };
  } catch (err: any) {
    console.error("Vendor registration error:", err);
    return { error: "Failed to submit application. Please verify details and try again." };
  }
}

/* =========================================================================
   2. SUPER ADMIN CONTROLS FOR VENDORS
   ========================================================================= */

// Fetch pending vendors for admin queue
export async function getPendingVendors() {
  try {
    const vendors = await db.vendor.findMany({
      where: { status: "PENDING" },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    
    return vendors.map(vendor => ({
      id: vendor.id,
      storeName: vendor.storeName,
      description: vendor.description,
      taxId: vendor.taxId,
      status: vendor.status,
      commissionRate: vendor.commissionRate.toString(),
      name: vendor.user.name,
      email: vendor.user.email,
      bankDetails: vendor.bankDetails,
    }));
  } catch (err) {
    console.error("Error fetching pending vendors:", err);
    return [];
  }
}

// Approve or Reject a Vendor application
export async function updateVendorStatus(vendorId: number, status: VendorStatus) {
  try {
    // 1. Update vendor status in DB
    const vendor = await db.vendor.update({
      where: { id: vendorId },
      data: { status },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
      },
    });

    // 2. Adjust User Roles based on status
    if (status === "SUSPENDED") {
      await db.user.update({
        where: { id: vendor.userId },
        data: { role: "CUSTOMER" },
      });
    } else if (status === "APPROVED") {
      await db.user.update({
        where: { id: vendor.userId },
        data: { role: "VENDOR" },
      });

      // 3. Send email to the vendor with a premium design and login link
      try {
        const loginUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/vendor/login`;
        const transporter = getTransporter();

        await transporter.sendMail({
          from: `"Merchant Hub" <${process.env.SMTP_USER || "info@webnexatechnologies.com"}>`,
          to: vendor.user.email,
          subject: "Congratulations! Your Store has been Approved 🎉",
          text: `Hello ${vendor.user.name},\n\nYour seller account for "${vendor.storeName}" has been approved! Log in to your dashboard here: ${loginUrl}\n\nThank you,\nMerchant Support Team`,
          html: `
            <div style="font-family: 'DM Sans', sans-serif; background-color: #f8f9fa; padding: 40px 20px; color: #1e293b;">
              <div style="max-w: 520px; margin: 0 auto; bg-color: #ffffff; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
                
                <!-- Premium Header -->
                <div style="background-color: #4f46e5; padding: 24px; text-align: center;">
                  <div style="width: 40px; height: 40px; line-height: 40px; background: rgba(255,255,255,0.15); border-radius: 4px; display: inline-block; color: #ffffff; font-weight: bold; font-size: 20px; margin-bottom: 12px;">V</div>
                  <h1 style="color: #ffffff; font-size: 18px; font-weight: bold; margin: 0; letter-spacing: -0.02em;">Seller Account Activated</h1>
                </div>

                <!-- Body Content -->
                <div style="padding: 32px 24px; space-y: 20px;">
                  <p style="font-size: 13px; margin-top: 0; color: #334155; line-height: 1.6;">Hello <strong>${vendor.user.name}</strong>,</p>
                  <p style="font-size: 13px; color: #334155; line-height: 1.6;">We are pleased to inform you that your merchant profile for <strong style="color: #4f46e5;">${vendor.storeName}</strong> has been successfully verified and activated by our Super Admin team.</p>
                  
                  <!-- Meta Details Grid -->
                  <div style="background-color: #f8f9fa; border: 1px solid #f1f5f9; border-radius: 4px; padding: 16px; margin: 20px 0; font-size: 12px;">
                    <div style="margin-bottom: 8px;"><span style="color: #94a3b8; font-weight: bold; text-transform: uppercase;">Store Name:</span> <strong style="color: #334155;">${vendor.storeName}</strong></div>
                    <div style="margin-bottom: 8px;"><span style="color: #94a3b8; font-weight: bold; text-transform: uppercase;">Tax ID / GSTIN:</span> <strong style="color: #334155; font-family: monospace;">${vendor.taxId}</strong></div>
                    <div style="margin-bottom: 0;"><span style="color: #94a3b8; font-weight: bold; text-transform: uppercase;">Commission rate:</span> <strong style="color: #334155;">${vendor.commissionRate.toString()}% per sale</strong></div>
                  </div>

                  <p style="font-size: 13px; color: #334155; line-height: 1.6; margin-bottom: 24px;">You can now log in to the Seller dashboard to set up your store parameters, list products, manage inventory stocks, and fulfill orders.</p>
                  
                  <!-- CTA Button -->
                  <div style="text-align: center; margin: 28px 0;">
                    <a href="${loginUrl}" style="background-color: #4f46e5; color: #ffffff; padding: 12px 24px; font-size: 12px; font-weight: bold; border-radius: 4px; text-decoration: none; display: inline-block; box-shadow: 0 1px 2px rgba(79, 70, 229, 0.15);">
                      Open Seller Dashboard
                    </a>
                  </div>
                  
                  <p style="font-size: 11px; color: #64748b; line-height: 1.6; margin-bottom: 0;">If the button above does not work, copy and paste this link in your browser:<br/><a href="${loginUrl}" style="color: #4f46e5; word-break: break-all;">${loginUrl}</a></p>
                </div>

                <!-- Footer -->
                <div style="background-color: #f8f9fa; border-t: 1px solid #e2e8f0; padding: 16px; text-align: center; font-size: 10px; color: #94a3b8;">
                  &copy; ${new Date().getFullYear()} E-Shop Inc. All merchant terms apply.
                </div>
              </div>
            </div>
          `,
        });
        console.log(`Approval email successfully sent to: ${vendor.user.email}`);
      } catch (emailErr) {
        console.error("Failed to send approval email notification:", emailErr);
      }
    }

    return { success: true, message: `Vendor status updated to ${status}.` };
  } catch (err) {
    console.error("Error updating vendor status:", err);
    return { error: "Failed to update status. Please try again." };
  }
}

/* =========================================================================
   3. PLATFORM GLOBAL METRICS & SETTINGS
   ========================================================================= */

export async function getPlatformStats() {
  try {
    const activeVendorsCount = await db.vendor.count({ where: { status: "APPROVED" } });
    const pendingVendorsCount = await db.vendor.count({ where: { status: "PENDING" } });
    const productsCount = await db.product.count({ where: { status: "ACTIVE" } });
    
    const paidOrders = await db.order.findMany({
      where: { status: { in: ["PAID", "DELIVERED"] } },
      select: { totalAmount: true }
    });
    
    let totalGMV = 0;
    paidOrders.forEach(o => {
      totalGMV += parseFloat(o.totalAmount.toString());
    });

    const adminCommission = totalGMV * 0.10;

    // 1. Calculate dynamic past 7 days weekly trend
    const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const salesMap: { [key: string]: number } = {};
    
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayLabel = daysOfWeek[d.getDay()];
      salesMap[dayLabel] = 0;
    }

    const last7Days = new Date();
    last7Days.setDate(last7Days.getDate() - 7);

    const paidOrdersRecent = await db.order.findMany({
      where: {
        createdAt: { gte: last7Days },
        status: { in: ["PAID", "DELIVERED"] }
      },
      select: {
        totalAmount: true,
        createdAt: true
      }
    });

    paidOrdersRecent.forEach(o => {
      const dayLabel = daysOfWeek[new Date(o.createdAt).getDay()];
      if (salesMap[dayLabel] !== undefined) {
        salesMap[dayLabel] += parseFloat(o.totalAmount.toString());
      }
    });

    const weeklyRevenue = Object.keys(salesMap).map(day => ({
      day,
      sales: salesMap[day],
      commission: salesMap[day] * 0.10
    }));

    // 2. Fetch real category product distribution
    const categories = await db.category.findMany({
      include: {
        _count: {
          select: { products: true }
        }
      }
    });
    const categoryDistribution = categories.map(cat => ({
      name: cat.name,
      count: cat._count.products,
    })).filter(c => c.count > 0).slice(0, 4);

    // 3. Fetch top vendors based on order sales
    const topVendorsRaw = await db.vendor.findMany({
      where: { status: "APPROVED" },
      select: {
        storeName: true,
        orderItems: {
          select: {
            price: true,
            quantity: true
          }
        }
      }
    });

    const topVendors = topVendorsRaw.map(v => {
      let sales = 0;
      v.orderItems.forEach(item => {
        sales += parseFloat(item.price.toString()) * item.quantity;
      });
      return {
        storeName: v.storeName,
        sales
      };
    })
    .sort((a, b) => b.sales - a.sales)
    .slice(0, 4);

    return {
      activeVendors: activeVendorsCount,
      pendingVendors: pendingVendorsCount,
      totalProducts: productsCount,
      totalGMV: totalGMV,
      commission: adminCommission,
      weeklyRevenue,
      categoryDistribution,
      topVendors
    };
  } catch (err) {
    console.error("Error calculating platform stats:", err);
    return {
      activeVendors: 0,
      pendingVendors: 0,
      totalProducts: 0,
      totalGMV: 0,
      commission: 0,
      weeklyRevenue: [],
      categoryDistribution: [],
      topVendors: []
    };
  }
}

export async function getSystemSettings() {
  try {
    let settings = await db.systemSettings.findFirst();
    
    const defaultSlides = [
      {
        id: "1",
        title: "Gourmet Selection",
        subtitle: "FRESH & ORGANIC",
        description: "Handpicked premium groceries, farm-fresh dairy, and artisanal baked goods delivered in pristine condition.",
        image: "https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80",
        color: "#007e6f",
        highlight: "Gourmet"
      },
      {
        id: "2",
        title: "Direct From Vendor",
        subtitle: "TRUSTED MARKETPLACE",
        description: "Connect directly with certified local merchants and independent sellers for authentic quality.",
        image: "https://images.unsplash.com/photo-1578916171728-46686eac8d58?w=800&q=80",
        color: "#d97706",
        highlight: "Vendor"
      },
      {
        id: "3",
        title: "Lightning Delivery",
        subtitle: "SUPER FAST FULFILLMENT",
        description: "Fresh produce and daily essentials delivered to your doorstep within minutes with contactless safety.",
        image: "https://images.unsplash.com/photo-1528207776546-365bb710ee93?w=800&q=80",
        color: "#10b981",
        highlight: "Lightning"
      }
    ];

    if (!settings) {
      settings = await db.systemSettings.create({
        data: {
          id: 1,
          isMultiVendor: true,
          siteName: "Gourmet Hub",
          isCodActive: true,
          isRazorpayActive: false,
          razorpayKeyId: null,
          razorpayKeySecret: null,
          welcomeSlidesJson: JSON.stringify(defaultSlides),
          logoUrl: ""
        },
      });
    } else if (!settings.welcomeSlidesJson) {
      settings = await db.systemSettings.update({
        where: { id: 1 },
        data: {
          welcomeSlidesJson: JSON.stringify(defaultSlides)
        }
      });
    }

    return {
      id: settings.id,
      isMultiVendor: settings.isMultiVendor,
      siteName: settings.siteName,
      isCodActive: settings.isCodActive,
      isRazorpayActive: settings.isRazorpayActive,
      razorpayKeyId: settings.razorpayKeyId,
      razorpayKeySecret: settings.razorpayKeySecret,
      welcomeSlidesJson: settings.welcomeSlidesJson || JSON.stringify(defaultSlides),
      logoUrl: settings.logoUrl || "",
      minOrderValue: settings.minOrderValue,
      minFreeDeliveryValue: settings.minFreeDeliveryValue,
      deliveryCharge: settings.deliveryCharge,
      platformFee: settings.platformFee,
      nightCharge: settings.nightCharge,
      multiStoreDeliveryCharge: settings.multiStoreDeliveryCharge
    };
  } catch (err) {
    console.error("Error fetching system settings:", err);
    return {
      id: 1,
      isMultiVendor: true,
      siteName: "Gourmet Hub",
      isCodActive: true,
      isRazorpayActive: false,
      razorpayKeyId: null,
      razorpayKeySecret: null,
      welcomeSlidesJson: "",
      logoUrl: "",
      minOrderValue: 150.0,
      minFreeDeliveryValue: 500.0,
      deliveryCharge: 40.0,
      platformFee: 2.0,
      nightCharge: 15.0,
      multiStoreDeliveryCharge: 30.0
    };
  }
}

export async function toggleSystemMode(isMultiVendor: boolean) {
  try {
    await db.systemSettings.update({
      where: { id: 1 },
      data: { isMultiVendor },
    });
    return { success: true, message: `System mode changed to ${isMultiVendor ? 'Multi-Vendor' : 'Single-Vendor'}.` };
  } catch (err) {
    console.error("Error toggling system mode:", err);
    return { error: "Failed to update system mode in database." };
  }
}

export async function updateSystemSettingsAction(
  siteName: string, 
  isMultiVendor: boolean,
  isCodActive: boolean,
  isRazorpayActive: boolean,
  razorpayKeyId: string | null,
  razorpayKeySecret: string | null,
  welcomeSlidesJson?: string | null,
  logoUrl?: string | null,
  minOrderValue?: number,
  minFreeDeliveryValue?: number,
  deliveryCharge?: number,
  platformFee?: number,
  nightCharge?: number,
  multiStoreDeliveryCharge?: number
) {
  try {
    await db.systemSettings.update({
      where: { id: 1 },
      data: {
        siteName,
        isMultiVendor,
        isCodActive,
        isRazorpayActive,
        razorpayKeyId,
        razorpayKeySecret,
        welcomeSlidesJson,
        logoUrl,
        minOrderValue,
        minFreeDeliveryValue,
        deliveryCharge,
        platformFee,
        nightCharge,
        multiStoreDeliveryCharge
      }
    });
    return { success: true, message: "System settings updated successfully!" };
  } catch (err: any) {
    console.error("Error updating system settings:", err);
    return { error: err.message || "Failed to save settings." };
  }
}

/* =========================================================================
   4. SYSTEM NOTIFICATIONS
   ========================================================================= */

// Fetch active (unread) notifications
export async function getSystemNotifications() {
  try {
    const list = await db.notification.findMany({
      where: { isRead: false },
      orderBy: { createdAt: "desc" },
      take: 10,
    });
    return list.map(n => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      isRead: n.isRead,
      createdAt: n.createdAt.toISOString(),
    }));
  } catch (err) {
    console.error("Error fetching notifications:", err);
    return [];
  }
}

// Clear / Mark all notifications as read
export async function markAllNotificationsAsRead() {
  try {
    await db.notification.updateMany({
      where: { isRead: false },
      data: { isRead: true },
    });
    return { success: true };
  } catch (err) {
    console.error("Error clearing notifications:", err);
    return { error: "Failed to clear notifications." };
  }
}

/* =========================================================================
   5. FETCH ALL VENDORS (AUDITING)
   ========================================================================= */

export async function getAllVendors() {
  try {
    const list = await db.vendor.findMany({
      include: {
        user: {
          select: {
            name: true,
            email: true,
          }
        },
        products: {
          select: {
            id: true,
            name: true,
            sku: true,
            price: true,
            stock: true,
            status: true
          }
        },
        orderItems: {
          include: {
            order: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return list.map(vendor => {
      const activeItems = vendor.orderItems || [];
      const successfulItems = activeItems.filter(item => item.order.status !== "CANCELLED");

      // Total revenue
      let totalSales = 0;
      successfulItems.forEach(item => {
        totalSales += parseFloat(item.price.toString()) * item.quantity;
      });

      // Total orders
      const uniqueOrderIds = new Set(successfulItems.map(item => item.orderId));
      const totalOrders = uniqueOrderIds.size;

      // Delivered orders
      const deliveredOrderItems = successfulItems.filter(item => item.order.status === "DELIVERED");
      const uniqueDeliveredOrderIds = new Set(deliveredOrderItems.map(item => item.orderId));
      const deliveredOrdersCount = uniqueDeliveredOrderIds.size;

      // Total products count
      const totalProducts = vendor.products.length;

      // Group sales by day
      const salesMap: Record<string, { sales: number; count: number }> = {};
      successfulItems.forEach(item => {
        const dateKey = new Date(item.createdAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short"
        });
        if (!salesMap[dateKey]) {
          salesMap[dateKey] = { sales: 0, count: 0 };
        }
        salesMap[dateKey].sales += parseFloat(item.price.toString()) * item.quantity;
      });

      const orderIdsPerDate: Record<string, Set<number>> = {};
      successfulItems.forEach(item => {
        const dateKey = new Date(item.createdAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short"
        });
        if (!orderIdsPerDate[dateKey]) {
          orderIdsPerDate[dateKey] = new Set();
        }
        orderIdsPerDate[dateKey].add(item.orderId);
      });

      Object.keys(salesMap).forEach(key => {
        salesMap[key].count = orderIdsPerDate[key].size;
      });

      const salesHistory = Object.keys(salesMap).map(date => ({
        date,
        sales: Math.round(salesMap[date].sales * 100) / 100,
        count: salesMap[date].count
      })).reverse().slice(0, 7); // last 7 days

      return {
        id: vendor.id,
        storeName: vendor.storeName,
        description: vendor.description,
        taxId: vendor.taxId,
        status: vendor.status,
        commissionRate: vendor.commissionRate.toString(),
        name: vendor.user.name,
        email: vendor.user.email,
        bankDetails: vendor.bankDetails,
        createdAt: vendor.createdAt.toISOString(),
        totalSales: Math.round(totalSales * 100) / 100,
        totalOrders,
        deliveredOrdersCount,
        totalProducts,
        products: vendor.products.map(p => ({
          id: p.id,
          name: p.name,
          sku: p.sku,
          price: p.price.toString(),
          stock: p.stock,
          status: p.status
        })),
        salesHistory
      };
    });
  } catch (err) {
    console.error("Error fetching all vendors:", err);
    return [];
  }
}

/* =========================================================================
   6. FETCH APPROVED VENDORS FOR CUSTOMER FRONTEND
   ========================================================================= */

export async function getApprovedVendors() {
  try {
    const list = await db.vendor.findMany({
      where: { status: "APPROVED" }
    });
    return list.map(v => ({
      id: v.id,
      storeName: v.storeName,
      description: v.description,
      logo: v.logo || "https://images.unsplash.com/photo-1552566626-52f8b828add9?w=300&auto=format&fit=crop&q=80"
    }));
  } catch (e) {
    console.error("Error fetching approved vendors:", e);
    return [];
  }
}

/* =========================================================================
   7. VENDOR PAYOUTS MANAGEMENT
   ========================================================================= */

export async function createPayoutRequestAction(vendorId: number, amount: number) {
  try {
    // Check wallet balance
    let wallet = await db.wallet.findUnique({
      where: { vendorId }
    });

    if (!wallet) {
      wallet = await db.wallet.create({
        data: { vendorId, balance: 0.00 }
      });
    }

    if (parseFloat(wallet.balance.toString()) < amount) {
      return { error: "Insufficient wallet balance to request this payout." };
    }

    const request = await db.payoutRequest.create({
      data: {
        vendorId,
        amount,
        status: "PENDING"
      }
    });

    await db.notification.create({
      data: {
        title: "New Payout Request",
        message: `Vendor ID ${vendorId} requested a payout of ₹${amount}.00.`,
        type: "PAYOUT_REQUEST"
      }
    });

    return { success: true, id: request.id };
  } catch (err: any) {
    console.error("Error creating payout request:", err);
    return { error: err.message || "Failed to create request." };
  }
}

export async function getAllPayoutRequests() {
  try {
    const requests = await db.payoutRequest.findMany({
      include: {
        vendor: {
          select: {
            storeName: true,
            bankDetails: true,
            wallet: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return requests.map(r => ({
      id: r.id,
      vendorId: r.vendorId,
      storeName: r.vendor.storeName,
      bankDetails: r.vendor.bankDetails,
      amount: r.amount.toString(),
      walletBalance: r.vendor.wallet ? r.vendor.wallet.balance.toString() : "0.00",
      status: r.status,
      referenceNumber: r.referenceNumber,
      createdAt: r.createdAt.toISOString()
    }));
  } catch (err) {
    console.error("Error fetching payout requests:", err);
    return [];
  }
}

export async function updatePayoutRequestStatusAction(payoutId: number, status: "APPROVED" | "REJECTED", referenceNumber?: string) {
  try {
    const payout = await db.payoutRequest.findUnique({
      where: { id: payoutId }
    });

    if (!payout) {
      return { error: "Payout request not found." };
    }

    if (payout.status !== "PENDING") {
      return { error: "Payout request has already been processed." };
    }

    if (status === "APPROVED") {
      const wallet = await db.wallet.findUnique({
        where: { vendorId: payout.vendorId }
      });

      if (!wallet || parseFloat(wallet.balance.toString()) < parseFloat(payout.amount.toString())) {
        return { error: "Insufficient vendor wallet balance to approve this payout request." };
      }

      const newBalance = parseFloat(wallet.balance.toString()) - parseFloat(payout.amount.toString());

      // Update wallet balance and payout request status transactionally
      await db.$transaction([
        db.wallet.update({
          where: { id: wallet.id },
          data: {
            balance: newBalance,
            txs: {
              create: {
                amount: payout.amount,
                type: "DEBIT",
                description: `Withdrawal via Payout Request #${payoutId} approved`
              }
            }
          }
        }),
        db.payoutRequest.update({
          where: { id: payoutId },
          data: {
            status: "APPROVED",
            referenceNumber: referenceNumber || null
          }
        })
      ]);
    } else {
      await db.payoutRequest.update({
        where: { id: payoutId },
        data: {
          status: "REJECTED"
        }
      });
    }

    return { success: true };
  } catch (err: any) {
    console.error("Error updating payout request status:", err);
    return { error: err.message || "Failed to update payout request status." };
  }
}

export async function getVendorWalletAction() {
  try {
    const session = await getUserSession();
    if (!session) return { error: "Please log in first." };

    const vendor = await db.vendor.findUnique({
      where: { userId: session.id },
      include: {
        wallet: {
          include: {
            txs: {
              orderBy: { createdAt: "desc" }
            }
          }
        },
        payoutRequests: {
          orderBy: { createdAt: "desc" }
        }
      }
    });

    if (!vendor) return { error: "Vendor profile not found." };

    let wallet = vendor.wallet;
    if (!wallet) {
      wallet = await db.wallet.create({
        data: {
          vendorId: vendor.id,
          balance: 0.00
        },
        include: {
          txs: true
        }
      });
    }

    return {
      success: true,
      vendorId: vendor.id,
      balance: wallet.balance.toString(),
      txs: wallet.txs.map(t => ({
        id: t.id,
        amount: t.amount.toString(),
        type: t.type as "CREDIT" | "DEBIT",
        description: t.description,
        createdAt: t.createdAt.toISOString()
      })),
      payoutRequests: vendor.payoutRequests.map(pr => ({
        id: pr.id,
        amount: pr.amount.toString(),
        status: pr.status,
        referenceNumber: pr.referenceNumber,
        createdAt: pr.createdAt.toISOString()
      }))
    };
  } catch (err: any) {
    console.error("Error fetching vendor wallet:", err);
    return { error: err.message || "Failed to fetch wallet info." };
  }
}
