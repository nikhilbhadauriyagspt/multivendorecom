"use server";

import { db } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function getAllDisputesAction() {
  try {
    const disputes = await db.dispute.findMany({
      include: {
        order: {
          include: {
            customer: {
              select: {
                name: true,
                email: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: "desc" }
    });

    return disputes.map(d => ({
      id: d.id,
      orderId: d.orderId,
      customerName: d.order.customer.name,
      customerEmail: d.order.customer.email,
      reason: d.reason,
      amount: d.amount.toString(),
      status: d.status,
      createdAt: d.createdAt.toISOString()
    }));
  } catch (err) {
    console.error("Error fetching disputes:", err);
    return [];
  }
}

export async function createDisputeAction(orderId: number, reason: string) {
  try {
    const order = await db.order.findUnique({
      where: { id: orderId }
    });

    if (!order) {
      return { error: "Order not found." };
    }

    const dispute = await db.dispute.create({
      data: {
        orderId,
        reason,
        amount: order.totalAmount,
        status: "PENDING"
      }
    });

    return { success: true, disputeId: dispute.id };
  } catch (err: any) {
    console.error("Error creating dispute:", err);
    return { error: err.message || "Failed to log dispute." };
  }
}

export async function resolveDisputeAction(disputeId: number, status: "APPROVED" | "REJECTED") {
  try {
    const dispute = await db.dispute.findUnique({
      where: { id: disputeId },
      include: {
        order: {
          include: {
            items: {
              include: {
                vendor: true
              }
            }
          }
        }
      }
    });

    if (!dispute) {
      return { error: "Dispute request not found." };
    }

    if (dispute.status !== "PENDING") {
      return { error: "Dispute has already been resolved." };
    }

    if (status === "APPROVED") {
      // Transactional updates: Update dispute, cancel order, debit seller wallets if previously credited
      await db.$transaction(async (tx) => {
        // 1. Update dispute status
        await tx.dispute.update({
          where: { id: disputeId },
          data: { status: "APPROVED" }
        });

        // 2. Update order status to CANCELLED
        await tx.order.update({
          where: { id: dispute.orderId },
          data: { status: "CANCELLED" }
        });

        // 3. Reverse vendor earnings if order was previously completed / paid
        for (const item of dispute.order.items) {
          if (item.vendorId && item.vendor) {
            const itemTotal = parseFloat(item.price.toString()) * item.quantity;
            const rate = item.vendor.commissionRate ? parseFloat(item.vendor.commissionRate.toString()) : 10.00;
            const commission = itemTotal * (rate / 100);
            const netEarnings = itemTotal - commission;

            // Find seller wallet
            const wallet = await tx.wallet.findUnique({
              where: { vendorId: item.vendorId }
            });

            if (wallet) {
              const newBalance = parseFloat(wallet.balance.toString()) - netEarnings;

              await tx.wallet.update({
                where: { id: wallet.id },
                data: {
                  balance: newBalance,
                  txs: {
                    create: {
                      amount: netEarnings,
                      type: "DEBIT",
                      description: `Reversal / refund chargeback for cancelled Order #${dispute.orderId}`
                    }
                  }
                }
              });
            }
          }
        }
      });
    } else {
      await db.dispute.update({
        where: { id: disputeId },
        data: { status: "REJECTED" }
      });
    }

    revalidatePath("/admin");
    return { success: true };
  } catch (err: any) {
    console.error("Error resolving dispute:", err);
    return { error: err.message || "Failed to resolve dispute." };
  }
}
