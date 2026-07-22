import { NextResponse } from "next/server";
import { getRiderStatsAction } from "@/actions/delivery";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = parseInt(searchParams.get("userId") || "");

    if (isNaN(userId)) {
      return NextResponse.json({ error: "Valid userId parameter is required" }, { status: 400 });
    }

    const result = await getRiderStatsAction(userId);
    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Internal server error" }, { status: 500 });
  }
}
