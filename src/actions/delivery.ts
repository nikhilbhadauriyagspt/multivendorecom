"use server";

import { db } from "@/lib/db";
import { cookies } from "next/headers";
import crypto from "crypto";
import { revalidatePath } from "next/cache";
import nodemailer from "nodemailer";

export type DeliveryStatus = "PENDING" | "APPROVED" | "SUSPENDED";

function hashPassword(password: string) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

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

export async function sendDeliveryOtp(email: string) {
  if (!email || !email.includes("@")) {
    return { error: "Please enter a valid email address." };
  }

  try {
    const existingUser = await db.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return { error: "An account with this email already exists." };
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

    await db.otpVerification.upsert({
      where: { email },
      update: {
        otp,
        expiresAt,
        createdAt: new Date(),
      },
      create: {
        email,
        otp,
        expiresAt,
      },
    });

    const transporter = getTransporter();
    await transporter.sendMail({
      from: `"Gourmet Hub Partner" <${process.env.SMTP_USER || "info@webnexatechnologies.com"}>`,
      to: email,
      subject: "Your Delivery Partner Verification OTP",
      text: `Your Gourmet Hub Delivery Partner registration verification OTP code is ${otp}. It will expire in 10 minutes.`,
      html: `
        <div style="font-family: sans-serif; padding: 24px; color: #1f2937; max-width: 500px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h2 style="font-size: 18px; font-weight: bold; margin-bottom: 8px; color: #4f46e5;">Delivery Partner Verification OTP</h2>
          <p style="font-size: 13px; color: #4b5563; line-height: 1.5;">Use the following 6-digit verification code to complete your Gourmet Hub Delivery Partner profile registration.</p>
          <div style="font-size: 26px; font-weight: bold; font-family: monospace; background: #f3f4f6; padding: 12px 24px; border-radius: 6px; display: inline-block; letter-spacing: 4px; color: #4f46e5; margin: 16px 0;">
            ${otp}
          </div>
          <p style="font-size: 11px; color: #9ca3af; margin-top: 16px;">If you didn't initiate this request, you can safely ignore this email.</p>
        </div>
      `,
    });

    return { success: true, message: "Verification code sent to your email." };
  } catch (err: any) {
    console.error("Error sending delivery OTP:", err);
    return { error: "Failed to send verification email. Please try again." };
  }
}

export async function deliveryRegisterAction(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
  vehicleNumber: string;
  licenseNumber: string;
  emailOtp: string;
  phoneOtp: string;
}) {
  const { name, email, phone, password, vehicleNumber, licenseNumber, emailOtp, phoneOtp } = input;

  if (!name || !email || !phone || !password || !vehicleNumber || !licenseNumber || !emailOtp || !phoneOtp) {
    return { error: "Please fill in all registration fields and OTPs." };
  }

  // 1. Verify Phone OTP (Hardcoded to 123456)
  if (phoneOtp !== "123456") {
    return { error: "Incorrect Phone OTP code. Use 123456." };
  }

  try {
    // 2. Verify Email OTP inside db
    const record = await db.otpVerification.findUnique({
      where: { email },
    });

    if (!record || record.otp !== emailOtp || new Date() > record.expiresAt) {
      return { error: "Invalid or expired Email Verification code. Please re-verify." };
    }

    // 3. Check if email is already taken
    const existingUser = await db.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return { error: "An account with this email already exists." };
    }

    const passwordHash = hashPassword(password);

    // 4. Create User and Delivery Profile inside a Transaction
    const user = await db.$transaction(async (tx: any) => {
      const newUser = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          phone,
          role: "DELIVERY_BOY",
        },
      });

      await tx.deliveryProfile.create({
        data: {
          userId: newUser.id,
          vehicleNumber,
          licenseNumber,
          status: "PENDING",
        },
      });

      // Delete the verified OTP
      await tx.otpVerification.delete({
        where: { email },
      });

      return newUser;
    });

    return { success: true, message: "Registration successful! Awaiting Admin approval." };
  } catch (err: any) {
    console.error("Delivery boy registration error:", err);
    return { error: err.message || "Failed to create account. Please try again." };
  }
}

export async function deliveryLoginAction(input: {
  email: string;
  password: string;
}) {
  const { email, password } = input;

  if (!email || !password) {
    return { error: "Email and password are required." };
  }

  try {
    // 1. Find User by email
    const user = await db.user.findUnique({
      where: { email },
      include: { deliveryProfile: true },
    });

    if (!user || user.role !== "DELIVERY_BOY" || !user.deliveryProfile) {
      return { error: "Access Denied. Invalid credentials or not a Delivery Partner." };
    }

    // 2. Verify password
    const passwordHash = hashPassword(password);
    if (user.passwordHash !== passwordHash) {
      return { error: "Invalid email or password." };
    }

    // 3. Verify Account Status
    const status = user.deliveryProfile.status;
    if (status === "PENDING") {
      return { error: "Your account is awaiting Admin approval. Please try again later." };
    }
    if (status === "SUSPENDED") {
      return { error: "Your account has been suspended. Please contact support." };
    }

    // 4. Create session cookie
    const cookieStore = await cookies();
    cookieStore.set(
      "user_session",
      JSON.stringify({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      }),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 7, // 7 days
        path: "/",
      }
    );

    return { 
      success: true, 
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        vehicleNumber: user.deliveryProfile.vehicleNumber,
        licenseNumber: user.deliveryProfile.licenseNumber,
        isActive: user.deliveryProfile.isActive
      }
    };
  } catch (err: any) {
    console.error("Delivery boy login error:", err);
    return { error: "Failed to connect to server. Try again." };
  }
}

export async function getDeliveryBoysAction() {
  try {
    const list = await db.user.findMany({
      where: { role: "DELIVERY_BOY" },
      include: { deliveryProfile: true },
      orderBy: { createdAt: "desc" },
    });

    return list.map(item => ({
      id: item.id,
      name: item.name,
      email: item.email,
      phone: item.phone,
      createdAt: item.createdAt.toISOString(),
      vehicleNumber: item.deliveryProfile?.vehicleNumber || "N/A",
      licenseNumber: item.deliveryProfile?.licenseNumber || "N/A",
      status: (item.deliveryProfile?.status || "PENDING") as DeliveryStatus,
      isActive: item.deliveryProfile?.isActive || false,
    }));
  } catch (err) {
    console.error("Error fetching delivery partners:", err);
    return [];
  }
}

export async function updateDeliveryBoyStatusAction(userId: number, status: DeliveryStatus) {
  try {
    const profile = await db.deliveryProfile.update({
      where: { userId },
      data: { status },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      }
    });

    // If status is APPROVED, send notification email to the rider!
    if (status === "APPROVED" && profile.user.email) {
      try {
        const transporter = getTransporter();
        await transporter.sendMail({
          from: `"Gourmet Hub" <${process.env.SMTP_USER || "info@webnexatechnologies.com"}>`,
          to: profile.user.email,
          subject: "Your Gourmet Hub Delivery Partner Application is Approved!",
          text: `Hi ${profile.user.name},\n\nCongratulations! Your Gourmet Hub Delivery Partner application has been approved by the Admin moderation team.\n\nYou can now open the Delivery Partner mobile application, sign in with your email, and start delivering orders.\n\nSafe riding,\nGourmet Hub Operations Team`,
          html: `
            <div style="font-family: sans-serif; padding: 24px; color: #1f2937; max-width: 500px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px;">
              <h2 style="font-size: 20px; font-weight: bold; margin-bottom: 8px; color: #10b981;">Application Approved! 🎉</h2>
              <p style="font-size: 14px; color: #374151; line-height: 1.6;">
                Hi <strong>${profile.user.name}</strong>,
              </p>
              <p style="font-size: 14px; color: #4b5563; line-height: 1.6;">
                Congratulations! Your application to join Gourmet Hub as a Delivery Partner has been reviewed and **approved** by our moderation team.
              </p>
              <div style="background-color: #f0fdf4; border: 1px solid #bbf7d0; padding: 16px; border-radius: 8px; margin: 20px 0;">
                <h4 style="margin: 0 0 6px 0; color: #166534; font-size: 13px;">What's next?</h4>
                <ol style="margin: 0; padding-left: 20px; font-size: 12.5px; color: #14532d; line-height: 1.6;">
                  <li>Open the **Delivery Partner app** on your device.</li>
                  <li>Sign in using your email and password.</li>
                  <li>Toggle your status to **"Online"**.</li>
                  <li>Start accepting pickup orders and earning!</li>
                </ol>
              </div>
              <p style="font-size: 13px; color: #4b5563;">
                Thank you for joining our network. Ride safely!
              </p>
              <p style="font-size: 11px; color: #9ca3af; border-top: 1px solid #e5e7eb; padding-top: 16px; margin-top: 16px;">
                This is an automated operational notification sent by Gourmet Hub Operations.
              </p>
            </div>
          `,
        });
        console.log(`Approval email sent successfully to delivery partner: ${profile.user.email}`);
      } catch (mailErr) {
        console.error("Failed to send rider approval notification email:", mailErr);
      }
    }

    revalidatePath("/admin/delivery");
    return { success: true };
  } catch (err: any) {
    console.error("Error updating delivery partner status:", err);
    return { error: err.message || "Failed to update status." };
  }
}

export async function getAvailableDeliveryOrdersAction() {
  try {
    const orders = await db.order.findMany({
      where: {
        status: "PAID",
        deliveryBoyId: null,
      },
      include: {
        customer: {
          select: {
            name: true,
            phone: true,
          }
        },
        items: {
          include: {
            product: {
              select: {
                name: true,
              }
            }
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return orders.map(o => ({
      id: o.id,
      totalAmount: o.totalAmount.toString(),
      shippingAddress: o.shippingAddress,
      status: o.status,
      createdAt: o.createdAt.toISOString(),
      customerName: o.customer.name,
      customerPhone: o.customer.phone,
      items: o.items.map(item => ({
        productName: item.product.name,
        quantity: item.quantity,
      }))
    }));
  } catch (err) {
    console.error("Error fetching available delivery orders:", err);
    return [];
  }
}

export async function getRiderDeliveriesAction(deliveryBoyId: number) {
  try {
    const deliveries = await db.order.findMany({
      where: {
        deliveryBoyId,
      },
      include: {
        customer: {
          select: {
            name: true,
            phone: true,
          }
        },
        items: {
          include: {
            product: {
              select: {
                name: true,
              }
            }
          }
        }
      },
      orderBy: { updatedAt: "desc" }
    });

    return deliveries.map(o => ({
      id: o.id,
      totalAmount: o.totalAmount.toString(),
      shippingAddress: o.shippingAddress,
      status: o.status,
      createdAt: o.createdAt.toISOString(),
      customerName: o.customer.name,
      customerPhone: o.customer.phone,
      items: o.items.map(item => ({
        productName: item.product.name,
        quantity: item.quantity,
      }))
    }));
  } catch (err) {
    console.error("Error fetching rider deliveries:", err);
    return [];
  }
}

import { sendInvoiceEmail, settleOrderWalletEarnings } from "@/actions/order";

export async function acceptDeliveryAction(orderId: number, deliveryBoyId: number) {
  try {
    const order = await db.order.findUnique({
      where: { id: orderId }
    });

    if (!order) {
      return { error: "Order not found." };
    }

    if (order.deliveryBoyId !== null) {
      return { error: "This order has already been accepted by another delivery partner." };
    }

    await db.order.update({
      where: { id: orderId },
      data: {
        deliveryBoyId,
        status: "SHIPPED"
      }
    });

    return { success: true };
  } catch (err: any) {
    console.error("Error accepting delivery:", err);
    return { error: err.message || "Failed to accept delivery." };
  }
}

export async function completeDeliveryAction(orderId: number) {
  try {
    await db.order.update({
      where: { id: orderId },
      data: {
        status: "DELIVERED"
      }
    });

    // Settle wallet earnings for vendors
    await settleOrderWalletEarnings(orderId);

    sendInvoiceEmail(orderId).catch(err => {
      console.error("Error sending invoice email in background:", err);
    });

    return { success: true };
  } catch (err: any) {
    console.error("Error completing delivery:", err);
    return { error: err.message || "Failed to complete delivery." };
  }
}

export async function getRiderStatsAction(deliveryBoyId: number) {
  try {
    const completedCount = await db.order.count({
      where: {
        deliveryBoyId,
        status: "DELIVERED"
      }
    });

    const activeCount = await db.order.count({
      where: {
        deliveryBoyId,
        status: "SHIPPED"
      }
    });

    const earnings = completedCount * 45; // ₹45 per delivery payout

    return {
      success: true,
      completedCount,
      earnings: earnings.toFixed(2),
      activeCount
    };
  } catch (err: any) {
    console.error("Error getting rider stats:", err);
    return { error: err.message || "Failed to fetch stats." };
  }
}

export async function updateRiderLocationAction(deliveryBoyId: number, latitude: number, longitude: number) {
  try {
    const updated = await db.riderLocation.upsert({
      where: { deliveryBoyId },
      update: { latitude, longitude },
      create: { deliveryBoyId, latitude, longitude }
    });
    return { success: true, location: updated };
  } catch (err: any) {
    console.error("Error updating rider location:", err);
    return { error: err.message || "Failed to update location." };
  }
}
