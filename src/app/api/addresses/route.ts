import { NextResponse } from "next/server";
import { getUserAddresses, createUserAddressAction, deleteUserAddressAction } from "@/actions/address";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userIdStr = searchParams.get("userId");
    if (!userIdStr) {
      return NextResponse.json({ error: "userId is required." }, { status: 400 });
    }
    const userId = parseInt(userIdStr);
    const list = await getUserAddresses(userId);
    return NextResponse.json(list);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to fetch addresses" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const input = await request.json();
    const result = await createUserAddressAction(input);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to save address" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const idStr = searchParams.get("id");
    if (!idStr) {
      return NextResponse.json({ error: "id is required." }, { status: 400 });
    }
    const id = parseInt(idStr);
    const result = await deleteUserAddressAction(id);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to delete address" }, { status: 500 });
  }
}
