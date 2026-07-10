import { NextResponse } from "next/server";
import { db } from "@/lib/db";

// GET: Fetch reviews for a specific product
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const productIdStr = searchParams.get("productId");
    
    if (!productIdStr) {
      return NextResponse.json({ error: "productId is required." }, { status: 400 });
    }

    const productId = parseInt(productIdStr);
    if (isNaN(productId)) {
      return NextResponse.json({ error: "Invalid productId." }, { status: 400 });
    }

    const reviews = await db.review.findMany({
      where: { productId },
      include: {
        customer: {
          select: {
            name: true,
            email: true
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json(reviews);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to fetch reviews." }, { status: 500 });
  }
}

// POST: Add or update a review
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { productId, customerId, rating, comment, imageUrl } = body;

    if (!productId || !customerId || !rating) {
      return NextResponse.json({ error: "productId, customerId, and rating are required." }, { status: 400 });
    }

    const pId = parseInt(productId);
    const cId = parseInt(customerId);
    const rVal = parseInt(rating);

    if (isNaN(pId) || isNaN(cId) || isNaN(rVal) || rVal < 1 || rVal > 5) {
      return NextResponse.json({ error: "Invalid inputs. Rating must be 1-5." }, { status: 400 });
    }

    // Check if review already exists
    const existing = await db.review.findFirst({
      where: {
        productId: pId,
        customerId: cId
      }
    });

    let review;
    if (existing) {
      review = await db.review.update({
        where: { id: existing.id },
        data: {
          rating: rVal,
          comment: comment || null,
          imageUrl: imageUrl || null
        }
      });
    } else {
      review = await db.review.create({
        data: {
          productId: pId,
          customerId: cId,
          rating: rVal,
          comment: comment || null,
          imageUrl: imageUrl || null
        }
      });
    }

    return NextResponse.json({ success: true, review });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to save review." }, { status: 500 });
  }
}
