"use server";

import { db } from "@/db";
import { riskProfiles } from "@/db/schema";
import { riskProfileSchema, RiskProfileInput } from "@/lib/validations";
import { getServerSession } from "@/lib/session";
import { eq } from "drizzle-orm";
import crypto from "crypto";

export async function saveRiskProfile(input: RiskProfileInput) {
  const session = await getServerSession();
  if (!session) {
    throw new Error("Unauthorized. Please sign in.");
  }

  const parsed = riskProfileSchema.parse(input);
  const userId = session.user.id;

  // Extract charges block
  const additionalChargesJson = {
    sttRate: parsed.sttRate,
    exchangeRate: parsed.exchangeRate,
    gstRate: parsed.gstRate,
    sebiRate: parsed.sebiRate,
    stampDutyRate: parsed.stampDutyRate,
    slippagePoints: parsed.slippagePoints,
  };

  // Check if risk profile exists
  const existing = await db.query.riskProfiles.findFirst({
    where: eq(riskProfiles.userId, userId),
  });

  const dbData = {
    userId: userId,
    startingCapital: parsed.startingCapital.toFixed(2),
    currentCapital: parsed.currentCapital.toFixed(2),
    capitalUsedPerLot: parsed.capitalUsedPerLot.toFixed(2),
    lotSize: parsed.lotSize,
    defaultStopLossPoints: parsed.defaultStopLossPoints.toFixed(2),
    defaultRewardRiskRatio: parsed.defaultRewardRiskRatio.toFixed(2),
    brokeragePerOrder: parsed.brokeragePerOrder.toFixed(2),
    additionalChargesJson,
    maxRiskPerTradePct: parsed.maxRiskPerTradePct.toFixed(2),
    maxDailyLossPct: parsed.maxDailyLossPct.toFixed(2),
    maxDailyTrades: parsed.maxDailyTrades,
    maxSlHitsPerDay: parsed.maxSlHitsPerDay,
    maxLotsAllowed: parsed.maxLotsAllowed,
    defaultWithdrawalAmount: parsed.defaultWithdrawalAmount.toFixed(2),
    withdrawalFrequencyDays: parsed.withdrawalFrequencyDays,
    firstWithdrawalDay: parsed.firstWithdrawalDay,
    timezone: parsed.timezone,
    updatedAt: new Date(),
  };

  if (existing) {
    await db
      .update(riskProfiles)
      .set(dbData)
      .where(eq(riskProfiles.id, existing.id));
    return { success: true, message: "Risk profile updated successfully." };
  } else {
    const profileId = crypto.randomUUID();
    await db.insert(riskProfiles).values({
      id: profileId,
      ...dbData,
      createdAt: new Date(),
    });
    return { success: true, message: "Risk profile created successfully." };
  }
}
