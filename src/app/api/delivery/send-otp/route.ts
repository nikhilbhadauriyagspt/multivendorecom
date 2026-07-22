import { NextResponse } from "next/server";
import { sendDeliveryOtp } from "@/actions/delivery";

export async function POST(request: Request) {
  try {
    const { email } = await request.json();
    const result = await sendDeliveryOtp(email);

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}
