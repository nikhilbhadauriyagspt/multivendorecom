import { NextResponse } from "next/server";
import { acceptDeliveryAction } from "@/actions/delivery";

export async function POST(request: Request) {
  try {
    const { orderId, deliveryBoyId } = await request.json();

    if (!orderId || !deliveryBoyId) {
      return NextResponse.json({ error: "orderId and deliveryBoyId are required" }, { status: 400 });
    }

    const result = await acceptDeliveryAction(orderId, deliveryBoyId);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}
