import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import crypto from "crypto";

function hashPassword(password: string) {
  return crypto.createHash("sha256").update(password).digest("hex");
}

export async function POST(request: Request) {
  try {
    const { email, password, phone, otp } = await request.json();

    // Mode 1: Phone/OTP Login
    if (phone && otp) {
      if (otp !== "123456") {
        return NextResponse.json({ error: "Invalid OTP code. Use 123456." }, { status: 401 });
      }

      let user = await db.user.findFirst({
        where: { phone },
      });

      if (!user) {
        return NextResponse.json({ error: "This phone number is not registered. Please sign up first." }, { status: 400 });
      }

      return NextResponse.json({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          phone: user.phone
        }
      });
    }

    // Mode 2: Email/Password Login
    if (!email || !password) {
      return NextResponse.json({ error: "Email/password or phone/OTP is required." }, { status: 400 });
    }

    const user = await db.user.findUnique({
      where: { email },
    });

    if (!user) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    const passwordHash = hashPassword(password);
    if (user.passwordHash !== passwordHash) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        phone: user.phone
      }
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to login." }, { status: 500 });
  }
}
