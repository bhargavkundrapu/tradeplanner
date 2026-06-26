"use server";

import { db } from "@/db";
import { dailyReviews, tradingDays, trades, riskProfiles, aiAnalyses } from "@/db/schema";
import { dailyPlanReviewSchema, DailyPlanReviewInput } from "@/lib/validations";
import { getServerSession } from "@/lib/session";
import { eq, and, desc, gte, lte } from "drizzle-orm";
import crypto from "crypto";
import { GoogleGenAI } from "@google/genai";
import { AiReview } from "@/lib/ai-schema";
import { getDailyStats, getDrawdownStats, getCashflowSummary } from "@/lib/db-helpers";
import { Decimal } from "decimal.js";
import { isRateLimited } from "@/lib/rate-limit";

// Helper to initialize Gemini
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key") {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

export async function saveDailyReview(input: DailyPlanReviewInput) {
  const session = await getServerSession();
  if (!session) {
    throw new Error("Unauthorized.");
  }

  const parsed = dailyPlanReviewSchema.parse(input);
  const userId = session.user.id;

  const day = await db.query.tradingDays.findFirst({
    where: and(eq(tradingDays.userId, userId), eq(tradingDays.date, parsed.date)),
  });

  if (!day) {
    throw new Error("Trading day not found. Please log trades first to initialize the day.");
  }

  const stats = await getDailyStats(userId, parsed.date);

  const existing = await db.query.dailyReviews.findFirst({
    where: and(eq(dailyReviews.userId, userId), eq(dailyReviews.date, parsed.date)),
  });

  const dbData = {
    userId,
    tradingDayId: day.id,
    date: parsed.date,
    netPnl: stats.netPnl.toFixed(2),
    numTrades: stats.totalTrades,
    rulesFollowedCount: stats.rulesFollowed,
    rulesBrokenCount: stats.rulesBroken,
    bestTradeId: parsed.bestTradeId || null,
    worstTradeId: parsed.worstTradeId || null,
    emotionalPattern: parsed.emotionalPattern || null,
    actionFocus: parsed.actionFocus || null,
    reflectionAnswer: parsed.reflectionAnswer || null,
    updatedAt: new Date(),
  };

  if (existing) {
    await db
      .update(dailyReviews)
      .set(dbData)
      .where(eq(dailyReviews.id, existing.id));
    return { success: true, reviewId: existing.id, message: "Daily review saved." };
  } else {
    const reviewId = crypto.randomUUID();
    await db.insert(dailyReviews).values({
      id: reviewId,
      ...dbData,
      createdAt: new Date(),
    });
    return { success: true, reviewId, message: "Daily review created." };
  }
}

export async function generateAiDailyReview(dateStr: string) {
  const session = await getServerSession();
  if (!session) {
    throw new Error("Unauthorized.");
  }

  const userId = session.user.id;
  if (isRateLimited(`ai_daily_${userId}`, 10, 900000)) {
    throw new Error("AI review rate limit reached. Please wait 15 minutes before retrying.");
  }

  const stats = await getDailyStats(userId, dateStr);
  const dayTrades = await db.query.trades.findMany({
    where: and(eq(trades.userId, userId), eq(trades.tradeDate, dateStr)),
  });

  const profile = await db.query.riskProfiles.findFirst({
    where: eq(riskProfiles.userId, userId),
  });

  if (dayTrades.length === 0) {
    return {
      success: false,
      message: "No trades found for this day. You must record trades before triggering an AI review.",
    };
  }

  const tradesSummary = dayTrades.map((t, idx) => ({
    number: idx + 1,
    symbol: t.underlyingSymbol,
    option: t.optionType,
    lots: t.numberOfLots,
    netPnl: t.netPnl ? Number(t.netPnl) : 0,
    entry: Number(t.entryPrice),
    exit: t.exitPrice ? Number(t.exitPrice) : null,
    sl: t.stopLossPrice ? Number(t.stopLossPrice) : null,
    target: t.targetPrice ? Number(t.targetPrice) : null,
    compliant: t.ruleFollowed,
    mistakes: t.mistakeTags,
    emotions: `${t.emotionBefore} -> ${t.emotionAfter}`,
    notes: t.notes,
  }));

  const systemPrompt = `You are a strict, objective, and supportive trading discipline coach and risk analyst.
Analyze the user's trading journal logs for the day and output a structured performance review.

Strict Safety Constraints:
- DO NOT predict market direction or NIFTY movement.
- DO NOT suggest or recommend specific strike prices, CE, PE, targets, entries, or stop losses.
- DO NOT claim any strategy is profitable unless the sample size is statistically significant (minimum 30 trades).
- State clearly if there is insufficient data to draw conclusions.
- Base every single statement only on the provided JSON data. Do not make up trades or assume values.
- Never state that the user is guaranteed to become profitable or successful.
- Prioritize risk control and psychology over motivation.
- Highlight the number of trades taken, win rate, total net P&L today, and rule violations.
- Always include this exact disclaimer: "AI review is based on your journal data and is not financial advice."`;

  const userPrompt = `Date: ${dateStr}
Daily Net P&L: ₹${stats.netPnl.toLocaleString("en-IN")}
Total Trades Taken: ${stats.totalTrades}
Rule Adherence Score: ${stats.rulesFollowed}/${stats.totalTrades} followed
Max Daily Trades Allowed Limit: ${profile?.maxDailyTrades || 4}
Max Lots Allowed Limit: ${profile?.maxLotsAllowed || 4}

Logged Trades:
${JSON.stringify(tradesSummary, null, 2)}`;

  let aiResponse: AiReview;
  const gemini = getGeminiClient();

  if (gemini) {
    try {
      const response = await gemini.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
        contents: [
          { role: "user", parts: [{ text: userPrompt }] }
        ],
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: "application/json",
          responseSchema: {
            type: "object",
            properties: {
              summary: { type: "string", description: "A concise summary of the trader's session or week." },
              factual_observations: {
                type: "array",
                items: { type: "string" },
                description: "Factual performance statements, strictly citing numbers from the journal."
              },
              rule_violations: {
                type: "array",
                items: { type: "string" },
                description: "List of rules violated during the trading period."
              },
              positive_behaviours: {
                type: "array",
                items: { type: "string" },
                description: "Positive actions or choices the trader made."
              },
              repeated_mistakes: {
                type: "array",
                items: { type: "string" },
                description: "Mistakes that were repeated multiple times during the period."
              },
              risk_flags: {
                type: "array",
                items: { type: "string" },
                description: "Risk alerts related to drawdown, leverage, or scaling issues."
              },
              next_session_focus: { type: "string", description: "The primary behavioral or risk objective for the next session." },
              reflection_question: { type: "string", description: "A challenging question for the trader to answer to prompt mindfulness." },
              confidence_level: {
                type: "string",
                enum: ["HIGH", "MEDIUM", "LOW"],
                description: "The analyst's level of certainty based on the data provided."
              },
              sample_size_warning: { type: "boolean", description: "Whether there is insufficient data to draw statistically significant conclusions." }
            },
            required: [
              "summary",
              "factual_observations",
              "rule_violations",
              "positive_behaviours",
              "repeated_mistakes",
              "risk_flags",
              "next_session_focus",
              "reflection_question",
              "confidence_level",
              "sample_size_warning"
            ]
          }
        }
      });

      if (!response.text) {
        throw new Error("Empty response from Gemini.");
      }
      aiResponse = JSON.parse(response.text) as AiReview;
    } catch (err: any) {
      console.error("Gemini Daily review failed, using fallback:", err);
      aiResponse = getMockAiReview(stats, dayTrades);
    }
  } else {
    aiResponse = getMockAiReview(stats, dayTrades);
  }

  const reviewText = `${aiResponse.summary}\n\nFactual Observations:\n${aiResponse.factual_observations.map(o => `- ${o}`).join("\n")}\n\nRule Violations:\n${aiResponse.rule_violations.map(v => `- ${v}`).join("\n") || "- None"}\n\nNext Session Focus:\n${aiResponse.next_session_focus}\n\nDisclaimer: AI review is based on your journal data and is not financial advice.`;

  const dayRecord = await db.query.tradingDays.findFirst({
    where: and(eq(tradingDays.userId, userId), eq(tradingDays.date, dateStr)),
  });

  if (dayRecord) {
    const existing = await db.query.dailyReviews.findFirst({
      where: and(eq(dailyReviews.userId, userId), eq(dailyReviews.date, dateStr)),
    });

    if (existing) {
      await db
        .update(dailyReviews)
        .set({ aiReviewText: reviewText, updatedAt: new Date() })
        .where(eq(dailyReviews.id, existing.id));
    } else {
      await db.insert(dailyReviews).values({
        id: crypto.randomUUID(),
        userId,
        tradingDayId: dayRecord.id,
        date: dateStr,
        netPnl: stats.netPnl.toFixed(2),
        numTrades: stats.totalTrades,
        rulesFollowedCount: stats.rulesFollowed,
        rulesBrokenCount: stats.rulesBroken,
        aiReviewText: reviewText,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
  }

  return {
    success: true,
    review: aiResponse,
  };
}

// ----------------------------------------------------
// Weekly review Server Actions
// ----------------------------------------------------

export async function generateAiWeeklyReview(startStr: string, endStr: string) {
  const session = await getServerSession();
  if (!session) {
    throw new Error("Unauthorized.");
  }

  const userId = session.user.id;
  if (isRateLimited(`ai_weekly_${userId}`, 10, 900000)) {
    throw new Error("AI review rate limit reached. Please wait 15 minutes before retrying.");
  }

  // 1. Fetch trades in date range
  const weeklyTrades = await db.query.trades.findMany({
    where: and(
      eq(trades.userId, userId),
      gte(trades.tradeDate, startStr),
      lte(trades.tradeDate, endStr)
    ),
    orderBy: [desc(trades.tradeDate)],
  });

  if (weeklyTrades.length === 0) {
    return {
      success: false,
      message: "No trades logged for this week. Cannot trigger AI analysis.",
    };
  }

  // Compute stats
  let totalNet = new Decimal(0);
  let totalBrokerage = new Decimal(0);
  let totalCharges = new Decimal(0);
  let winCount = 0;
  let ruleFollowingCount = 0;

  weeklyTrades.forEach(t => {
    totalNet = totalNet.plus(t.netPnl || "0");
    totalBrokerage = totalBrokerage.plus(t.brokerage || "0");
    totalCharges = totalCharges.plus(t.charges || "0");
    if (t.netPnl && new Decimal(t.netPnl).greaterThan(0)) winCount++;
    if (t.ruleFollowed) ruleFollowingCount++;
  });

  const winRate = (winCount / weeklyTrades.length) * 100;
  const adherence = (ruleFollowingCount / weeklyTrades.length) * 100;

  const ddStats = await getDrawdownStats(userId, { start: startStr, end: endStr });
  const cashflow = await getCashflowSummary(userId, { start: startStr, end: endStr });

  const mappedTrades = weeklyTrades.map((t, idx) => ({
    number: idx + 1,
    date: t.tradeDate,
    symbol: t.underlyingSymbol,
    lots: t.numberOfLots,
    netPnl: t.netPnl ? Number(t.netPnl) : 0,
    compliant: t.ruleFollowed,
    mistakes: t.mistakeTags,
    notes: t.notes,
  }));

  const systemPrompt = `You are a strict, objective, and supportive weekly trading discipline coach and risk analyst.
Analyze the user's trading performance for the entire week and output a structured performance report.

Strict Safety Constraints:
- DO NOT predict market direction or NIFTY movement.
- DO NOT suggest or recommend specific strike prices, CE, PE, targets, entries, or stop losses.
- DO NOT claim any strategy is profitable unless the sample size is statistically significant (minimum 30 trades).
- State clearly if there is insufficient data to draw conclusions.
- Base every single statement only on the provided JSON data.
- Never state that the user is guaranteed to become profitable or successful.
- Prioritize risk control and psychology over motivation.
- Highlight the weekly win rate, drawdown, total withdrawals, and rule violations.
- Always include this exact disclaimer: "AI review is based on your journal data and is not financial advice."`;

  const userPrompt = `Week Range: ${startStr} to ${endStr}
Weekly Net P&L: ₹${totalNet.toNumber().toLocaleString("en-IN")}
Total Trades Taken: ${weeklyTrades.length}
Win Rate: ${winRate.toFixed(1)}%
Rule Adherence Score: ${adherence.toFixed(0)}%
Max Weekly Drawdown: ₹${ddStats.maxDrawdown.toLocaleString("en-IN")} (${ddStats.maxDrawdownPct.toFixed(1)}%)
Withdrawals: ₹${cashflow.totalWithdrawals.toLocaleString("en-IN")}

Logged Trades:
${JSON.stringify(mappedTrades, null, 2)}`;

  let aiResponse: AiReview;
  const gemini = getGeminiClient();

  if (gemini) {
    try {
      const response = await gemini.models.generateContent({
        model: process.env.GEMINI_MODEL || "gemini-2.0-flash",
        contents: [
          { role: "user", parts: [{ text: userPrompt }] }
        ],
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: "application/json",
          responseSchema: {
            type: "object",
            properties: {
              summary: { type: "string", description: "A concise summary of the trader's session or week." },
              factual_observations: {
                type: "array",
                items: { type: "string" },
                description: "Factual performance statements, strictly citing numbers from the journal."
              },
              rule_violations: {
                type: "array",
                items: { type: "string" },
                description: "List of rules violated during the trading period."
              },
              positive_behaviours: {
                type: "array",
                items: { type: "string" },
                description: "Positive actions or choices the trader made."
              },
              repeated_mistakes: {
                type: "array",
                items: { type: "string" },
                description: "Mistakes that were repeated multiple times during the period."
              },
              risk_flags: {
                type: "array",
                items: { type: "string" },
                description: "Risk alerts related to drawdown, leverage, or scaling issues."
              },
              next_session_focus: { type: "string", description: "The primary behavioral or risk objective for the next session." },
              reflection_question: { type: "string", description: "A challenging question for the trader to answer to prompt mindfulness." },
              confidence_level: {
                type: "string",
                enum: ["HIGH", "MEDIUM", "LOW"],
                description: "The analyst's level of certainty based on the data provided."
              },
              sample_size_warning: { type: "boolean", description: "Whether there is insufficient data to draw statistically significant conclusions." }
            },
            required: [
              "summary",
              "factual_observations",
              "rule_violations",
              "positive_behaviours",
              "repeated_mistakes",
              "risk_flags",
              "next_session_focus",
              "reflection_question",
              "confidence_level",
              "sample_size_warning"
            ]
          }
        }
      });

      if (!response.text) {
        throw new Error("Empty response from Gemini.");
      }
      aiResponse = JSON.parse(response.text) as AiReview;
    } catch (err: any) {
      console.error("Gemini Weekly review failed, using fallback:", err);
      aiResponse = getMockAiReview({ netPnl: totalNet, totalTrades: weeklyTrades.length, winRate, rulesFollowed: ruleFollowingCount }, weeklyTrades);
    }
  } else {
    aiResponse = getMockAiReview({ netPnl: totalNet, totalTrades: weeklyTrades.length, winRate, rulesFollowed: ruleFollowingCount }, weeklyTrades);
  }

  // Save/cache inside the aiAnalyses table
  const existing = await db.query.aiAnalyses.findFirst({
    where: and(
      eq(aiAnalyses.userId, userId),
      eq(aiAnalyses.dateRangeStart, startStr),
      eq(aiAnalyses.dateRangeEnd, endStr),
      eq(aiAnalyses.type, "WEEKLY")
    ),
  });

  const dbData = {
    userId,
    dateRangeStart: startStr,
    dateRangeEnd: endStr,
    type: "WEEKLY",
    analysisJson: aiResponse as any,
  };

  if (existing) {
    await db.update(aiAnalyses).set(dbData).where(eq(aiAnalyses.id, existing.id));
  } else {
    await db.insert(aiAnalyses).values({
      id: crypto.randomUUID(),
      ...dbData,
      createdAt: new Date(),
    });
  }

  return {
    success: true,
    review: aiResponse,
  };
}

export async function saveWeeklyGoal(startStr: string, endStr: string, nextWeekGoal: string) {
  const session = await getServerSession();
  if (!session) {
    throw new Error("Unauthorized.");
  }

  const userId = session.user.id;

  const existing = await db.query.aiAnalyses.findFirst({
    where: and(
      eq(aiAnalyses.userId, userId),
      eq(aiAnalyses.dateRangeStart, startStr),
      eq(aiAnalyses.dateRangeEnd, endStr),
      eq(aiAnalyses.type, "WEEKLY")
    ),
  });

  if (existing) {
    const currentJson = existing.analysisJson as any;
    const updatedJson = {
      ...currentJson,
      nextWeekGoal,
    };
    await db
      .update(aiAnalyses)
      .set({ analysisJson: updatedJson, createdAt: new Date() }) // update timestamp
      .where(eq(aiAnalyses.id, existing.id));
  } else {
    // Save empty placeholder with goal
    const reviewId = crypto.randomUUID();
    await db.insert(aiAnalyses).values({
      id: reviewId,
      userId,
      dateRangeStart: startStr,
      dateRangeEnd: endStr,
      type: "WEEKLY",
      analysisJson: { nextWeekGoal } as any,
      createdAt: new Date(),
    });
  }

  return { success: true, message: "Weekly objective saved." };
}

// ----------------------------------------------------
// Mock builder
// ----------------------------------------------------
function getMockAiReview(stats: any, dayTrades: any[]): AiReview {
  const violations: string[] = [];
  const mistakes: string[] = [];
  
  dayTrades.forEach(t => {
    if (!t.ruleFollowed) {
      violations.push(`Discipline violation: Broke stop loss or lots limit rules.`);
    }
    const tags = t.mistakeTags as string[] | undefined;
    if (tags && Array.isArray(tags)) {
      tags.forEach(tag => {
        if (!mistakes.includes(tag)) mistakes.push(tag);
      });
    }
  });

  const netPnlVal = stats.netPnl instanceof Decimal ? stats.netPnl.toNumber() : Number(stats.netPnl || 0);

  return {
    summary: `Weekly performance summary: Completed ${stats.totalTrades} trades, with a net P&L of ${
      netPnlVal >= 0 ? "profit" : "loss"
    } of ₹${Math.abs(netPnlVal).toFixed(0)}. Adherence was ${stats.rulesFollowed}/${stats.totalTrades}.`,
    factual_observations: [
      `Completed ${stats.totalTrades} option trades during the weekly session.`,
      `Win rate was ${stats.winRate.toFixed(1)}%.`,
      `Realized Net P&L: ₹${netPnlVal.toFixed(2)}.`,
    ],
    rule_violations: violations.length > 0 ? violations : [],
    positive_behaviours: stats.rulesFollowed > 0 ? ["Followed size parameters on compliant trades."] : [],
    repeated_mistakes: mistakes,
    risk_flags: netPnlVal < -10000 ? ["Drawdown alert triggered. Reduce position sizes."] : [],
    next_session_focus: "Ensure absolute adherence to maximum daily trade caps next week.",
    reflection_question: "Which specific day did you feel the most emotional turbulence, and how did it affect your sizing?",
    confidence_level: "HIGH",
    sample_size_warning: stats.totalTrades < 10,
  };
}
