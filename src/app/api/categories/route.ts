import { NextResponse } from "next/server";
import { getAllCategories } from "@/actions/category";

export async function GET() {
  try {
    const list = await getAllCategories();
    return NextResponse.json(list);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to fetch categories" }, { status: 500 });
  }
}
