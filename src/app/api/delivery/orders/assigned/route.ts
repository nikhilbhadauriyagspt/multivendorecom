import { NextResponse } from "next/server";
import { getRiderDeliveriesAction } from "@/actions/delivery";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = parseInt(searchParams.get("userId") || "");

    if (isNaN(userId)) {
      return NextResponse.json({ error: "Valid userId parameter is required" }, { status: 400 });
    }

    const data = await getRiderDeliveriesAction(userId);
    return NextResponse.json({ success: true, orders: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to fetch deliveries" }, { status: 500 });
  }
}
