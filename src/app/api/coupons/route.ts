import { NextResponse } from "next/server";
import { getAllCoupons } from "@/actions/coupon";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const list = await getAllCoupons();
    const activeList = list.filter((c: any) => c.isActive);
    return NextResponse.json(activeList);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to fetch coupons" }, { status: 500 });
  }
}
