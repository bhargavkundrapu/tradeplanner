"use server";

import { db } from "@/db";
import { cashWithdrawals, riskProfiles } from "@/db/schema";
import { cashflowSchema, CashflowInput } from "@/lib/validations";
import { getServerSession } from "@/lib/session";
import { eq, and } from "drizzle-orm";
import crypto from "crypto";
import { Decimal } from "decimal.js";

export async function createWithdrawal(input: CashflowInput) {
  const session = await getServerSession();
  if (!session) {
    throw new Error("Unauthorized. Please sign in.");
  }

  const parsed = cashflowSchema.parse(input);
  const userId = session.user.id;

  const profile = await db.query.riskProfiles.findFirst({
    where: eq(riskProfiles.userId, userId),
  });

  if (!profile) {
    throw new Error("Risk profile not found.");
  }

  const withdrawalId = crypto.randomUUID();

  // Save withdrawal
  await db.insert(cashWithdrawals).values({
    id: withdrawalId,
    userId,
    date: parsed.date,
    amount: parsed.amount.toFixed(2),
    description: parsed.description || null,
    createdAt: new Date(),
  });

  // Subtract from current capital in risk profiles
  const updatedCapital = new Decimal(profile.currentCapital).minus(new Decimal(parsed.amount));
  await db
    .update(riskProfiles)
    .set({ currentCapital: updatedCapital.toFixed(2), updatedAt: new Date() })
    .where(eq(riskProfiles.id, profile.id));

  return { success: true, message: "Withdrawal logged successfully." };
}

export async function deleteWithdrawal(withdrawalId: string) {
  const session = await getServerSession();
  if (!session) {
    throw new Error("Unauthorized.");
  }

  const userId = session.user.id;

  const record = await db.query.cashWithdrawals.findFirst({
    where: and(eq(cashWithdrawals.id, withdrawalId), eq(cashWithdrawals.userId, userId)),
  });

  if (!record) {
    throw new Error("Withdrawal record not found.");
  }

  const profile = await db.query.riskProfiles.findFirst({
    where: eq(riskProfiles.userId, userId),
  });

  if (profile) {
    // Add back to current capital in risk profiles
    const restoredCapital = new Decimal(profile.currentCapital).plus(new Decimal(record.amount));
    await db
      .update(riskProfiles)
      .set({ currentCapital: restoredCapital.toFixed(2), updatedAt: new Date() })
      .where(eq(riskProfiles.id, profile.id));
  }

  // Delete withdrawal
  await db.delete(cashWithdrawals).where(eq(cashWithdrawals.id, withdrawalId));

  return { success: true, message: "Withdrawal deleted successfully." };
}
