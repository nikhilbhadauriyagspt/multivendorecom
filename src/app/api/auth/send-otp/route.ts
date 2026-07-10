import { NextResponse } from "next/server";
import { sendOtp } from "@/actions/auth";

export async function POST(request: Request) {
  try {
    const { email } = await request.json();
    if (!email) {
      return NextResponse.json({ error: "Email is required." }, { status: 400 });
    }
    const result = await sendOtp(email);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to send OTP." }, { status: 500 });
  }
}
