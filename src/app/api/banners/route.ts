import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  try {
    const banners = await db.banner.findMany({
      where: { isActive: true },
      orderBy: { id: "desc" },
    });
    return NextResponse.json(banners);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to fetch banners." }, { status: 500 });
  }
}
