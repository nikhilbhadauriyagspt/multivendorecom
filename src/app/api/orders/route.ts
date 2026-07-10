import { NextResponse } from "next/server";
import { createOrderAction, getCustomerOrders, updateOrderStatusAction } from "@/actions/order";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const customerIdStr = searchParams.get("customerId");
    if (!customerIdStr) {
      return NextResponse.json({ error: "customerId is required." }, { status: 400 });
    }
    const customerId = parseInt(customerIdStr);
    const list = await getCustomerOrders(customerId);
    return NextResponse.json(list);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to fetch orders" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const input = await request.json();
    const result = await createOrderAction(input);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to place order" }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const { orderId, status } = await request.json();
    if (!orderId || !status) {
      return NextResponse.json({ error: "orderId and status are required." }, { status: 400 });
    }
    const result = await updateOrderStatusAction(orderId, status);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to update order" }, { status: 500 });
  }
}
