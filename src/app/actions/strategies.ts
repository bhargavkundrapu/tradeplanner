"use server";

import { db } from "@/db";
import { strategies } from "@/db/schema";
import { getServerSession } from "@/lib/session";
import { eq, and } from "drizzle-orm";
import crypto from "crypto";

export async function createStrategy(name: string, description: string) {
  const session = await getServerSession();
  if (!session) {
    throw new Error("Unauthorized.");
  }

  if (!name.trim()) {
    throw new Error("Strategy name is required.");
  }

  const userId = session.user.id;
  const stratId = crypto.randomUUID();

  await db.insert(strategies).values({
    id: stratId,
    userId,
    name: name.trim(),
    description: description.trim() || null,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  return { success: true, message: "Strategy created successfully." };
}

export async function toggleStrategy(strategyId: string, isActive: boolean) {
  const session = await getServerSession();
  if (!session) {
    throw new Error("Unauthorized.");
  }

  const userId = session.user.id;

  const record = await db.query.strategies.findFirst({
    where: and(eq(strategies.id, strategyId), eq(strategies.userId, userId)),
  });

  if (!record) {
    throw new Error("Strategy not found.");
  }

  await db
    .update(strategies)
    .set({ isActive, updatedAt: new Date() })
    .where(eq(strategies.id, strategyId));

  return { success: true, message: "Strategy status updated." };
}
