import { NextResponse } from "next/server";
import { createRazorpayOrderAction } from "@/actions/order";

export async function POST(request: Request) {
  try {
    const { amount } = await request.json();
    if (!amount || isNaN(amount)) {
      return NextResponse.json({ error: "Amount is required and must be a number." }, { status: 400 });
    }
    const result = await createRazorpayOrderAction(amount);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to create Razorpay order" }, { status: 500 });
  }
}
