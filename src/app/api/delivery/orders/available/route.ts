import { NextResponse } from "next/server";
import { getAvailableDeliveryOrdersAction } from "@/actions/delivery";

export async function GET() {
  try {
    const data = await getAvailableDeliveryOrdersAction();
    return NextResponse.json({ success: true, orders: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to fetch orders" }, { status: 500 });
  }
}
