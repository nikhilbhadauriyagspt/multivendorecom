"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function getUserAddresses(userId: number) {
  try {
    return await db.userAddress.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" }
    });
  } catch (err) {
    console.error("Error fetching user addresses:", err);
    return [];
  }
}

interface CreateAddressInput {
  userId: number;
  title: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
  latitude?: number | null;
  longitude?: number | null;
}

export async function createUserAddressAction(input: CreateAddressInput) {
  try {
    const { userId, title, name, phone, address, city, pincode, latitude, longitude } = input;
    
    if (!name.trim() || !phone.trim() || !address.trim() || !city.trim() || !pincode.trim()) {
      return { error: "Please fill in all address details fields." };
    }

    const newAddress = await db.userAddress.create({
      data: {
        userId,
        title: title || "Home",
        name,
        phone,
        address,
        city,
        pincode,
        latitude,
        longitude
      }
    });

    revalidatePath("/checkout");
    return { success: true, address: newAddress };
  } catch (err: any) {
    console.error("Error creating address:", err);
    return { error: err.message || "Failed to save address." };
  }
}

export async function deleteUserAddressAction(id: number) {
  try {
    await db.userAddress.delete({
      where: { id }
    });
    revalidatePath("/checkout");
    return { success: true };
  } catch (err: any) {
    console.error("Error deleting address:", err);
    return { error: err.message || "Failed to delete address." };
  }
}
