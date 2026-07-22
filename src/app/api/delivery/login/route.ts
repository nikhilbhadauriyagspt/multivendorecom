import { NextResponse } from "next/server";
import { deliveryLoginAction } from "@/actions/delivery";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = await deliveryLoginAction(body);

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}
