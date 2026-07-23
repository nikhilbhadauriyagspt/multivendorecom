"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";
import nodemailer from "nodemailer";

export type OrderStatus = "PENDING" | "PAID" | "SHIPPED" | "DELIVERED" | "CANCELLED";

interface CreateOrderItemInput {
  productId: number;
  vendorId: number | null;
  quantity: number;
  price: number;
}

interface CreateOrderInput {
  customerId: number;
  totalAmount: number;
  shippingAddress: string;
  items: CreateOrderItemInput[];
  paymentMethod: string;
  transactionId?: string;
}

export async function createOrderAction(input: CreateOrderInput) {
  try {
    const { customerId, totalAmount, shippingAddress, items, paymentMethod, transactionId } = input;

    // Use prisma transaction to make sure order is created, transaction is created, and stocks are reduced
    const newOrder = await db.$transaction(async (tx: any) => {
      // 1. Create the Order
      const order = await tx.order.create({
        data: {
          customerId,
          totalAmount,
          shippingAddress,
          status: paymentMethod === "COD" ? "PENDING" : "PAID",
        },
      });

      // 2. Create the Order Items & Reduce Product Stock
      for (const item of items) {
        await tx.orderItem.create({
          data: {
            orderId: order.id,
            productId: item.productId,
            vendorId: item.vendorId,
            quantity: item.quantity,
            price: item.price,
          },
        });

        // Fetch product to verify and decrement stock
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (product) {
          const newStock = Math.max(0, product.stock - item.quantity);
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: newStock },
          });
        }
      }

      // 3. Create the Transaction Record
      await tx.transaction.create({
        data: {
          orderId: order.id,
          paymentId: transactionId || "TXN-" + Math.floor(1000000000 + Math.random() * 9000000000).toString(),
          amount: totalAmount,
          status: paymentMethod === "COD" ? "PENDING" : "SUCCESS",
          method: paymentMethod,
        },
      });

      return order;
    });

    revalidatePath("/admin/products");
    revalidatePath("/vendor/dashboard");
    revalidatePath("/my-orders");
    
    return { success: true, orderId: newOrder.id };
  } catch (err: any) {
    console.error("Error creating order:", err);
    return { error: err.message || "Failed to place order. Try again." };
  }
}

export async function getCustomerOrders(customerId: number) {
  try {
    const orders = await db.order.findMany({
      where: { customerId },
      include: {
        deliveryBoy: {
          select: {
            id: true,
            name: true
          }
        },
        items: {
          include: {
            product: {
              select: {
                name: true,
                images: true,
                slug: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const ordersWithCoords = [];
    for (const o of orders) {
      let riderLat = null;
      let riderLng = null;
      if (o.deliveryBoyId) {
        const location = await db.riderLocation.findUnique({
          where: { deliveryBoyId: o.deliveryBoyId }
        });
        if (location) {
          riderLat = location.latitude;
          riderLng = location.longitude;
        }
      }

      ordersWithCoords.push({
        id: o.id,
        totalAmount: o.totalAmount.toString(),
        shippingAddress: o.shippingAddress,
        status: o.status as OrderStatus,
        createdAt: o.createdAt.toISOString(),
        deliveryBoyId: o.deliveryBoyId,
        deliveryBoyName: o.deliveryBoy ? o.deliveryBoy.name : null,
        riderLat,
        riderLng,
        deliveryType: o.deliveryType,
        courierName: o.courierName,
        trackingId: o.trackingId,
        estimatedDelivery: o.estimatedDelivery,
        items: o.items.map(item => ({
          id: item.id,
          productId: item.productId,
          quantity: item.quantity,
          price: item.price.toString(),
          productName: item.product.name,
          productImage: item.product.images.split(",")[0] || "",
          productSlug: item.product.slug,
        })),
      });
    }

    return ordersWithCoords;
  } catch (err) {
    console.error("Error fetching customer orders:", err);
    return [];
  }
}

export async function getAllOrders() {
  try {
    const orders = await db.order.findMany({
      include: {
        customer: {
          select: {
            name: true,
            email: true,
          },
        },
        deliveryBoy: {
          select: {
            id: true,
            name: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                name: true,
              },
            },
            vendor: {
              select: {
                storeName: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return orders.map(o => ({
      id: o.id,
      totalAmount: o.totalAmount.toString(),
      shippingAddress: o.shippingAddress,
      status: o.status as OrderStatus,
      createdAt: o.createdAt.toISOString(),
      customerName: o.customer.name,
      customerEmail: o.customer.email,
      deliveryBoyId: o.deliveryBoy ? o.deliveryBoy.id : null,
      deliveryBoyName: o.deliveryBoy ? o.deliveryBoy.name : null,
      items: o.items.map(item => ({
        id: item.id,
        productId: item.productId,
        quantity: item.quantity,
        price: item.price.toString(),
        productName: item.product.name,
        vendorName: item.vendor ? item.vendor.storeName : "Super Admin",
      })),
    }));
  } catch (err) {
    console.error("Error fetching all orders:", err);
    return [];
  }
}

export async function settleOrderWalletEarnings(orderId: number) {
  try {
    const order = await db.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            vendor: true
          }
        }
      }
    });

    if (!order) return;

    for (const item of order.items) {
      if (item.vendorId && item.vendor) {
        const itemTotal = parseFloat(item.price.toString()) * item.quantity;
        const rate = item.vendor.commissionRate ? parseFloat(item.vendor.commissionRate.toString()) : 10.00;
        const commission = itemTotal * (rate / 100);
        const netEarnings = itemTotal - commission;

        // Upsert wallet
        let wallet = await db.wallet.findUnique({
          where: { vendorId: item.vendorId }
        });

        if (!wallet) {
          wallet = await db.wallet.create({
            data: {
              vendorId: item.vendorId,
              balance: 0.00
            }
          });
        }

        // Check if transaction was already credited to prevent double credit
        const existingTx = await db.walletTransaction.findFirst({
          where: {
            walletId: wallet.id,
            description: { startsWith: `Earnings for Order #${orderId}` }
          }
        });
        if (existingTx) {
          continue;
        }

        const newBalance = parseFloat(wallet.balance.toString()) + netEarnings;

        await db.wallet.update({
          where: { id: wallet.id },
          data: {
            balance: newBalance,
            txs: {
              create: {
                amount: netEarnings,
                type: "CREDIT",
                description: `Earnings for Order #${orderId} (Item Qty: ${item.quantity})`
              }
            }
          }
        });
      }
    }
  } catch (err) {
    console.error(`Error in settleOrderWalletEarnings for order #${orderId}:`, err);
  }
}

export async function updateOrderStatusAction(orderId: number, status: OrderStatus) {
  try {
    await db.order.update({
      where: { id: orderId },
      data: { status },
    });

    if (status === "DELIVERED") {
      // Settle wallet earnings for vendors
      await settleOrderWalletEarnings(orderId);

      // Send invoice email asynchronously
      sendInvoiceEmail(orderId).catch((err) => {
        console.error("Error sending invoice email in background:", err);
      });
    }

    revalidatePath("/admin");
    revalidatePath("/my-orders");
    return { success: true };
  } catch (err: any) {
    console.error("Error updating order status:", err);
    return { error: err.message || "Failed to update status." };
  }
}

export async function sendInvoiceEmail(orderId: number) {
  try {
    const order = await db.order.findUnique({
      where: { id: orderId },
      include: {
        customer: {
          select: {
            name: true,
            email: true,
            phone: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    if (!order) {
      console.error("Order not found for invoice email:", orderId);
      return;
    }

    const customerEmail = order.customer.email;
    const customerName = order.customer.name;
    const itemsListHtml = order.items
      .map(
        (item) => `
      <tr>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: left;">${item.product.name}</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">₹${Number(item.price).toFixed(2)}</td>
        <td style="padding: 10px; border-bottom: 1px solid #eee; text-align: right;">₹${(item.quantity * Number(item.price)).toFixed(2)}</td>
      </tr>
    `
      )
      .join("");

    const totalAmount = Number(order.totalAmount).toFixed(2);

    const htmlContent = `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; padding: 30px; border: 1px solid #e2e8f0; border-radius: 12px; color: #334155; line-height: 1.6; background-color: #ffffff; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);">
        <div style="text-align: center; border-bottom: 3px solid #007e6f; padding-bottom: 20px; margin-bottom: 25px;">
          <h1 style="color: #007e6f; margin: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.5px;">Gourmet Hub</h1>
          <p style="margin: 6px 0 0 0; font-size: 11px; color: #64748b; text-transform: uppercase; letter-spacing: 1.5px; font-weight: 700;">Tax Invoice / Bill of Supply</p>
        </div>
        
        <div style="margin-bottom: 25px; font-size: 13px; color: #475569;">
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="vertical-align: top; width: 50%; padding-right: 10px;">
                <h4 style="margin: 0 0 8px 0; color: #0f172a; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Billed To:</h4>
                <strong style="color: #1e293b; font-size: 14px;">${customerName}</strong><br/>
                ${order.customer.phone ? `Phone: ${order.customer.phone}<br/>` : ""}
                Email: ${customerEmail}
              </td>
              <td style="vertical-align: top; width: 50%; text-align: right; padding-left: 10px;">
                <h4 style="margin: 0 0 8px 0; color: #0f172a; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Order Details:</h4>
                <strong>Order ID:</strong> #${order.id}<br/>
                <strong>Date:</strong> ${order.createdAt.toLocaleDateString("en-IN")}<br/>
                <strong>Status:</strong> <span style="background-color: #d1fae5; color: #065f46; padding: 3px 8px; border-radius: 9999px; font-size: 10px; font-weight: 700; text-transform: uppercase; display: inline-block; margin-top: 4px;">DELIVERED</span>
              </td>
            </tr>
          </table>
        </div>

        <div style="margin-bottom: 25px; font-size: 13px;">
          <h4 style="margin: 0 0 8px 0; color: #0f172a; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Delivery Address:</h4>
          <p style="margin: 0; color: #334155; background-color: #f8fafc; padding: 12px; border-radius: 8px; border: 1px solid #e2e8f0; font-size: 12.5px;">
            ${order.shippingAddress.replace(/ \| /g, ", ")}
          </p>
        </div>

        <table style="width: 100%; border-collapse: collapse; margin-bottom: 25px; font-size: 13px;">
          <thead>
            <tr style="background-color: #007e6f; color: #ffffff;">
              <th style="padding: 12px 10px; text-align: left; border-top-left-radius: 6px; border-bottom-left-radius: 6px;">Item Description</th>
              <th style="padding: 12px 10px; text-align: center;">Qty</th>
              <th style="padding: 12px 10px; text-align: right;">Price</th>
              <th style="padding: 12px 10px; text-align: right; border-top-right-radius: 6px; border-bottom-right-radius: 6px;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemsListHtml}
            <tr>
              <td colspan="2" style="border: none;"></td>
              <td style="padding: 15px 10px 10px 10px; font-weight: bold; text-align: right; border-top: 2px solid #e2e8f0; font-size: 14px; color: #1e293b;">Total Amount:</td>
              <td style="padding: 15px 10px 10px 10px; font-weight: 900; text-align: right; border-top: 2px solid #e2e8f0; color: #007e6f; font-size: 18px;">₹${totalAmount}</td>
            </tr>
          </tbody>
        </table>

        <div style="border-top: 1px solid #e2e8f0; padding-top: 20px; text-align: center; font-size: 11.5px; color: #64748b;">
          <p style="margin: 0 0 6px 0; font-weight: bold; color: #475569;">Thank you for shopping with Gourmet Hub!</p>
          <p style="margin: 0;">This is an electronically generated receipt, and no physical signature is required.</p>
        </div>
      </div>
    `;

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "mail.webnexatechnologies.com",
      port: parseInt(process.env.SMTP_PORT || "465"),
      secure: true,
      auth: {
        user: process.env.SMTP_USER || "info@webnexatechnologies.com",
        pass: process.env.SMTP_PASS || "Webnexa@23$",
      },
    });

    await transporter.sendMail({
      from: `"Gourmet Hub" <${process.env.SMTP_USER || "info@webnexatechnologies.com"}>`,
      to: customerEmail,
      subject: `Your Gourmet Hub Invoice - Order #${order.id}`,
      html: htmlContent,
    });

    console.log(`Invoice email sent successfully to ${customerEmail} for order #${order.id}`);
  } catch (error) {
    console.error("Failed to send invoice email for order ID:", orderId, error);
  }
}

export async function createRazorpayOrderAction(amount: number) {
  try {
    const settings = await db.systemSettings.findFirst();
    if (!settings || !settings.isRazorpayActive || !settings.razorpayKeyId || !settings.razorpayKeySecret) {
      return { error: "Online payment gateway is disabled by admin settings." };
    }

    const auth = Buffer.from(`${settings.razorpayKeyId}:${settings.razorpayKeySecret}`).toString("base64");
    const amountInPaise = Math.round(amount * 100);

    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Basic ${auth}`
      },
      body: JSON.stringify({
        amount: amountInPaise,
        currency: "INR",
        receipt: "rcpt_" + Math.floor(Math.random() * 1000000)
      })
    });

    if (!response.ok) {
      const errBody = await response.text();
      console.error("Razorpay order creation API error:", errBody);
      return { error: "Razorpay order creation failed. Verify API keys." };
    }

    const data = await response.json();
    return {
      success: true,
      keyId: settings.razorpayKeyId,
      orderId: data.id,
      amount: data.amount,
      currency: data.currency
    };
  } catch (err: any) {
    console.error("Error creating Razorpay order:", err);
    return { error: err.message || "Failed to create payment order." };
  }
}

export async function getVendorOrders(userId: number) {
  try {
    const vendor = await db.vendor.findUnique({
      where: { userId },
    });
    if (!vendor) return [];

    const orders = await db.order.findMany({
      where: {
        items: {
          some: { vendorId: vendor.id }
        }
      },
      include: {
        customer: {
          select: {
            name: true,
            email: true,
          },
        },
        deliveryBoy: {
          select: {
            id: true,
            name: true
          }
        },
        items: {
          where: { vendorId: vendor.id },
          include: {
            product: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const ordersWithCoords = [];
    for (const o of orders) {
      let riderLat = null;
      let riderLng = null;
      if (o.deliveryBoyId) {
        const location = await db.riderLocation.findUnique({
          where: { deliveryBoyId: o.deliveryBoyId }
        });
        if (location) {
          riderLat = location.latitude;
          riderLng = location.longitude;
        }
      }

      ordersWithCoords.push({
        id: o.id,
        totalAmount: o.items.reduce((sum, item) => sum + parseFloat(item.price.toString()) * item.quantity, 0).toString(),
        shippingAddress: o.shippingAddress,
        status: o.status as OrderStatus,
        createdAt: o.createdAt.toISOString(),
        customerName: o.customer.name,
        customerEmail: o.customer.email,
        deliveryBoyId: o.deliveryBoyId,
        deliveryBoyName: o.deliveryBoy ? o.deliveryBoy.name : null,
        riderLat,
        riderLng,
        deliveryType: o.deliveryType,
        courierName: o.courierName,
        trackingId: o.trackingId,
        estimatedDelivery: o.estimatedDelivery,
        items: o.items.map(item => ({
          id: item.id,
          productId: item.productId,
          quantity: item.quantity,
          price: item.price.toString(),
          productName: item.product.name,
          vendorName: vendor.storeName,
        })),
      });
    }

    return ordersWithCoords;
  } catch (err) {
    console.error("Error fetching vendor orders:", err);
    return [];
  }
}

export async function getVendorDashboardStatsAction(userId: number) {
  try {
    const vendor = await db.vendor.findUnique({
      where: { userId },
    });
    if (!vendor) {
      return { error: "Vendor profile not found." };
    }

    // 1. Get listed products count
    const productsCount = await db.product.count({
      where: { vendorId: vendor.id },
    });
    const inactiveProductsCount = await db.product.count({
      where: { vendorId: vendor.id, status: 'DRAFT' },
    });

    // 2. Get all order items belonging to this vendor
    const orderItems = await db.orderItem.findMany({
      where: { vendorId: vendor.id },
      include: {
        order: true,
        product: {
          select: {
            commissionRate: true,
          }
        }
      }
    });

    // Calculate totals
    const uniqueOrderIds = new Set(orderItems.map(item => item.orderId));
    const totalOrders = uniqueOrderIds.size;

    const processingOrders = new Set(
      orderItems
        .filter(item => item.order.status === 'PENDING' || item.order.status === 'PAID' || item.order.status === 'SHIPPED')
        .map(item => item.orderId)
    ).size;

    let netEarnings = 0;
    const vendorCommissionDefault = parseFloat(vendor.commissionRate.toString()) || 10.0;

    for (const item of orderItems) {
      if (item.order.status === 'PAID' || item.order.status === 'DELIVERED' || item.order.status === 'SHIPPED') {
        const itemTotal = parseFloat(item.price.toString()) * item.quantity;
        const commissionRate = item.product.commissionRate 
          ? parseFloat(item.product.commissionRate.toString()) 
          : vendorCommissionDefault;
        const commissionAmount = (itemTotal * commissionRate) / 100;
        netEarnings += (itemTotal - commissionAmount);
      }
    }

    // 3. Fetch 5 recent orders
    const recentOrdersRaw = await db.order.findMany({
      where: {
        items: {
          some: { vendorId: vendor.id }
        }
      },
      include: {
        customer: {
          select: {
            name: true,
            email: true,
          }
        },
        items: {
          where: { vendorId: vendor.id },
          include: {
            product: {
              select: {
                name: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' },
      take: 5
    });

    const recentOrders = recentOrdersRaw.map(o => ({
      id: o.id,
      totalAmount: o.items.reduce((sum, item) => sum + parseFloat(item.price.toString()) * item.quantity, 0).toFixed(2),
      status: o.status as OrderStatus,
      createdAt: o.createdAt.toISOString(),
      customerName: o.customer.name,
      customerEmail: o.customer.email,
      items: o.items.map(item => ({
        id: item.id,
        productName: item.product.name,
        quantity: item.quantity,
        price: item.price.toString()
      }))
    }));

    return {
      success: true,
      stats: {
        netEarnings: netEarnings.toFixed(2),
        totalOrders,
        processingOrders,
        productsCount,
        inactiveProductsCount,
        commissionRate: vendorCommissionDefault
      },
      recentOrders
    };

  } catch (err: any) {
    console.error("Error fetching vendor stats:", err);
    return { error: err.message || "Failed to fetch stats." };
  }
}

export async function assignDeliveryBoyAction(orderId: number, deliveryBoyId: number) {
  try {
    await db.order.update({
      where: { id: orderId },
      data: {
        deliveryBoyId,
        status: "SHIPPED",
      },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath("/my-orders");
    return { success: true };
  } catch (err: any) {
    console.error("Error assigning delivery boy:", err);
    return { error: err.message || "Failed to assign delivery boy." };
  }
}

export async function getOrderByIdAction(orderId: number) {
  try {
    const o = await db.order.findUnique({
      where: { id: orderId },
      include: {
        customer: {
          select: {
            name: true,
            email: true,
          },
        },
        deliveryBoy: {
          select: {
            id: true,
            name: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                name: true,
              },
            },
            vendor: {
              select: {
                storeName: true,
              },
            },
          },
        },
      },
    });

    if (!o) return null;

    let riderLat = null;
    let riderLng = null;

    if (o.deliveryBoyId) {
      const location = await db.riderLocation.findUnique({
        where: { deliveryBoyId: o.deliveryBoyId }
      });
      if (location) {
        riderLat = location.latitude;
        riderLng = location.longitude;
      }
    }

    return {
      id: o.id,
      totalAmount: o.totalAmount.toString(),
      shippingAddress: o.shippingAddress,
      status: o.status as OrderStatus,
      createdAt: o.createdAt.toISOString(),
      customerName: o.customer.name,
      customerEmail: o.customer.email,
      deliveryBoyId: o.deliveryBoy ? o.deliveryBoy.id : null,
      deliveryBoyName: o.deliveryBoy ? o.deliveryBoy.name : null,
      riderLat,
      riderLng,
      deliveryType: o.deliveryType,
      courierName: o.courierName,
      trackingId: o.trackingId,
      estimatedDelivery: o.estimatedDelivery,
      items: o.items.map(item => ({
        id: item.id,
        productId: item.productId,
        quantity: item.quantity,
        price: item.price.toString(),
        productName: item.product.name,
        vendorName: item.vendor ? item.vendor.storeName : "Super Admin",
      })),
    };
  } catch (err) {
    console.error("Error fetching order by ID:", err);
    return null;
  }
}

export async function updateOrderTrackingAction(
  orderId: number,
  deliveryType: string,
  courierName: string | null,
  trackingId: string | null,
  estimatedDelivery: string | null
) {
  try {
    const updated = await db.order.update({
      where: { id: orderId },
      data: {
        deliveryType,
        courierName: courierName || null,
        trackingId: trackingId || null,
        estimatedDelivery: estimatedDelivery || null,
        status: deliveryType === "COURIER" ? "SHIPPED" : undefined
      }
    });

    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${orderId}`);
    revalidatePath("/vendor/dashboard/orders");
    revalidatePath("/my-orders");

    return { success: true, message: "Tracking information updated successfully." };
  } catch (err: any) {
    console.error("Error updating tracking info:", err);
    return { error: err.message || "Failed to update tracking details." };
  }
}


