import { NextResponse } from "next/server";
import { getProductsList } from "@/actions/product";

export async function GET() {
  try {
    const list = await getProductsList();
    const active = list.filter(p => p.status === "ACTIVE");
    return NextResponse.json(active);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to fetch products" }, { status: 500 });
  }
}
