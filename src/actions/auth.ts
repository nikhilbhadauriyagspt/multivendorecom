"use server";

import { db } from "@/lib/db";
import { cookies } from "next/headers";
import crypto from "crypto";
import nodemailer from "nodemailer";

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

/* =========================================================================
   1. OTP GENERATION & EMAIL DELIVERY
   ========================================================================= */

export async function sendOtp(email: string) {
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
      from: `"Merchant Hub" <${process.env.SMTP_USER || "info@webnexatechnologies.com"}>`,
      to: email,
      subject: "Your OTP Verification Code",
      text: `Your email verification OTP code is ${otp}. It will expire in 10 minutes.`,
      html: `
        <div style="font-family: sans-serif; padding: 24px; color: #1f2937; max-width: 500px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h2 style="font-size: 18px; font-weight: bold; margin-bottom: 8px; color: #111827;">Email Verification OTP</h2>
          <p style="font-size: 13px; color: #4b5563; line-height: 1.5;">Use the following 6-digit verification code to complete your business profile registration. This code will expire in 10 minutes.</p>
          <div style="font-size: 26px; font-weight: bold; font-family: monospace; background: #f3f4f6; padding: 12px 24px; border-radius: 6px; display: inline-block; letter-spacing: 4px; color: #4f46e5; margin: 16px 0;">
            ${otp}
          </div>
          <p style="font-size: 11px; color: #9ca3af; margin-top: 16px;">If you didn't request this verification code, you can safely ignore this email.</p>
        </div>
      `,
    });

    return { success: true, message: "OTP verification code sent to your email." };
  } catch (err: any) {
    console.error("Error sending OTP email:", err);
    return { error: "Failed to send verification email. Please check credentials or try again." };
  }
}

// Instant Verification Action for OTP input fields
export async function verifyOtpAction(email: string, otp: string) {
  if (!email || !otp) {
    return { error: "Email and OTP code are required." };
  }

  try {
    const record = await db.otpVerification.findUnique({
      where: { email },
    });

    if (!record) {
      return { error: "No verification request found for this email." };
    }

    if (record.otp !== otp) {
      return { error: "Incorrect verification code." };
    }

    if (new Date() > record.expiresAt) {
      return { error: "Verification code has expired. Please request a new one." };
    }

    return { success: true };
  } catch (err) {
    console.error("OTP verification error:", err);
    return { error: "Failed to verify OTP code. Please try again." };
  }
}

/* =========================================================================
   2. GENERAL USER AUTH ACTIONS (CUSTOMERS & VENDORS)
   ========================================================================= */

export async function userRegister(prevState: any, formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const phone = formData.get("phone") as string;
  const otp = formData.get("otp") as string;

  if (!name || !email || !password || !otp) {
    return { error: "Please fill in all required fields." };
  }

  try {
    // Verify and delete OTP inside a transaction to prevent reuse
    const record = await db.otpVerification.findUnique({
      where: { email },
    });

    if (!record || record.otp !== otp || new Date() > record.expiresAt) {
      return { error: "Verification expired or invalid. Please re-verify email." };
    }

    const existingUser = await db.user.findUnique({
      where: { email },
    });
    if (existingUser) {
      return { error: "An account with this email already exists." };
    }

    const passwordHash = hashPassword(password);

    const user = await db.$transaction(async (tx: any) => {
      const newUser = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          phone: phone || null,
          role: "CUSTOMER",
        },
      });

      await tx.otpVerification.delete({
        where: { email },
      });

      return newUser;
    });

    const cookieStore = await cookies();
    cookieStore.set("user_session", JSON.stringify({ id: user.id, email: user.email, name: user.name, role: user.role }), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return { success: true };
  } catch (err: any) {
    console.error("User registration error:", err);
    return { error: "Failed to create account. Please verify details." };
  }
}

export async function userLogin(prevState: any, formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const phone = formData.get("phone") as string;
  const otp = formData.get("otp") as string;

  // Mode 1: Phone/OTP Login
  if (phone && otp) {
    if (otp !== "123456") {
      return { error: "Invalid OTP code. Please use 123456." };
    }

    try {
      let user = await db.user.findFirst({
        where: { phone },
      });

      if (!user) {
        return { error: "This phone number is not registered. Please register/sign up first." };
      }

      // Set secure cookie for User
      const cookieStore = await cookies();
      cookieStore.set("user_session", JSON.stringify({ id: user.id, email: user.email, name: user.name, role: user.role }), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 7, // 7 days
        path: "/",
      });

      return { success: true };
    } catch (err: any) {
      console.error("Phone OTP login error:", err);
      return { error: "Database connection failed. Please try again." };
    }
  }

  // Mode 2: Email/Password Login
  if (!email || !password) {
    return { error: "Please enter email & password or phone & OTP." };
  }

  try {
    const user = await db.user.findUnique({
      where: { email },
    });

    if (!user) {
      return { error: "Invalid email or password." };
    }

    const passwordHash = hashPassword(password);
    if (user.passwordHash !== passwordHash) {
      return { error: "Invalid email or password." };
    }

    // Set secure cookie for User
    const cookieStore = await cookies();
    cookieStore.set("user_session", JSON.stringify({ id: user.id, email: user.email, name: user.name, role: user.role }), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: "/",
    });

    return { success: true };
  } catch (err: any) {
    console.error("User login error:", err);
    return { error: "Database connection failed. Please try again." };
  }
}

export async function userLogout() {
  const cookieStore = await cookies();
  cookieStore.delete("user_session");
}

export async function getUserSession() {
  const cookieStore = await cookies();
  const session = cookieStore.get("user_session");
  if (!session?.value) return null;
  try {
    return JSON.parse(session.value);
  } catch {
    return null;
  }
}

/* =========================================================================
   3. ADMIN AUTH ACTIONS
   ========================================================================= */

export async function adminLogin(prevState: any, formData: FormData) {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!email || !password) {
    return { error: "Please fill in all fields." };
  }

  try {
    const user = await db.user.findUnique({
      where: { email },
    });

    if (!user || user.role !== "ADMIN") {
      return { error: "Access denied. Invalid credentials or not an Admin." };
    }

    const passwordHash = hashPassword(password);
    if (user.passwordHash !== passwordHash) {
      return { error: "Invalid email or password." };
    }

    // Set secure cookie for Admin
    const cookieStore = await cookies();
    cookieStore.set("admin_session", JSON.stringify({ id: user.id, email: user.email, name: user.name, role: user.role, adminRole: user.adminRole }), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24, // 1 day
      path: "/",
    });

    return { success: true };
  } catch (err: any) {
    console.error("Admin login error:", err);
    return { error: "Database connection failed. Please try again." };
  }
}

export async function adminLogout() {
  const cookieStore = await cookies();
  cookieStore.delete("admin_session");
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  const session = cookieStore.get("admin_session");
  if (!session?.value) return null;
  try {
    return JSON.parse(session.value);
  } catch {
    return null;
  }
}

export async function sendRecoveryOtp(email: string) {
  if (!email || !email.includes("@")) {
    return { error: "Please enter a valid email address." };
  }

  try {
    const existingUser = await db.user.findFirst({
      where: { email, role: "VENDOR" },
    });

    if (!existingUser) {
      return { error: "No vendor account found with this email address." };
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
      from: `"Merchant Hub" <${process.env.SMTP_USER || "info@webnexatechnologies.com"}>`,
      to: email,
      subject: "Password Reset OTP Code",
      text: `Your password reset OTP code is ${otp}. It will expire in 10 minutes.`,
      html: `
        <div style="font-family: sans-serif; padding: 24px; color: #1f2937; max-width: 500px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h2 style="font-size: 18px; font-weight: bold; margin-bottom: 8px; color: #111827;">Password Reset OTP</h2>
          <p style="font-size: 13px; color: #4b5563; line-height: 1.5;">Use the following 6-digit verification code to reset your seller account password.</p>
          <div style="font-size: 26px; font-weight: bold; font-family: monospace; background: #f3f4f6; padding: 12px 24px; border-radius: 6px; display: inline-block; letter-spacing: 4px; color: #dc2626; margin: 16px 0;">
            ${otp}
          </div>
          <p style="font-size: 11px; color: #9ca3af; margin-top: 16px;">If you didn't request a password reset, you can safely ignore this email.</p>
        </div>
      `,
    });

    return { success: true, message: "Verification OTP code sent to your email." };
  } catch (err: any) {
    console.error("Error sending recovery OTP:", err);
    return { error: "Failed to send verification email. Please check credentials or try again." };
  }
}

export async function resetPasswordWithOtpAction(email: string, otp: string, newPassword: string) {
  if (!email || !otp || !newPassword) {
    return { error: "All fields are required." };
  }

  try {
    const record = await db.otpVerification.findUnique({
      where: { email },
    });

    if (!record || record.otp !== otp || new Date() > record.expiresAt) {
      return { error: "Invalid or expired OTP code. Please request a new one." };
    }

    const user = await db.user.findFirst({
      where: { email, role: "VENDOR" }
    });

    if (!user) {
      return { error: "Vendor account not found." };
    }

    const passwordHash = hashPassword(newPassword);

    await db.$transaction([
      db.user.update({
        where: { id: user.id },
        data: { passwordHash }
      }),
      db.otpVerification.delete({
        where: { email }
      })
    ]);

    return { success: true, message: "Your password has been updated successfully! You can now log in using your new password." };
  } catch (err: any) {
    console.error("Reset password with OTP error:", err);
    return { error: "Failed to reset password. Please try again." };
  }
}
