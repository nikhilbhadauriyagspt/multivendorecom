import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const list = await db.vendor.findMany({
      where: { status: "APPROVED" },
      orderBy: { id: "desc" },
    });
    return NextResponse.json(list);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to fetch vendors." }, { status: 500 });
  }
}
