import { describe, it, expect } from "vitest";
import {
  calculateGrossPnL,
  calculateBrokerage,
  calculateChargesDetail,
  calculateNetPnL,
  calculatePlannedRisk,
  calculatePlannedReward,
  calculateRMultiple,
  DEFAULT_CHARGES,
} from "../lib/calculations";
import { runSimulation, SimulationParams } from "../lib/simulator";
import { aiReviewSchema } from "../lib/ai-schema";

describe("Trade Calculations Engine", () => {
  it("calculates gross P&L correctly", () => {
    // Gross P&L: (exitPrice - entryPrice) * quantity
    const pnl = calculateGrossPnL(100, 120, 50);
    expect(pnl).toBe(1000); // (120 - 100) * 50 = 1000
  });

  it("calculates brokerage for entry and exit", () => {
    // 2 orders (1 entry + 1 exit) * 20 Rs/order = 40
    const brokerage = calculateBrokerage(2, 20);
    expect(brokerage).toBe(40);
  });

  it("calculates reward:risk ratio planned values", () => {
    // planned risk = abs(entry - stopLoss) * qty + charges
    const risk = calculatePlannedRisk(100, 90, 50, 40);
    expect(risk).toBe(540); // 10 * 50 + 40 = 540

    // planned reward = abs(target - entry) * qty - charges
    const reward = calculatePlannedReward(100, 130, 50, 40);
    expect(reward).toBe(1460); // 30 * 50 - 40 = 1460

    // R multiple = netPnL / plannedRisk
    const rMultiple = calculateRMultiple(1080, 540);
    expect(rMultiple).toBe(2);
  });

  it("calculates net P&L after all charges", () => {
    // buy: 100, sell: 120, qty: 50, orders: 2, brokeragePerOrder: 20
    // stt = 120 * 50 * 0.000625 = 3.75
    // exchangeCharges = (100 * 50 + 120 * 50) * 0.000505 = (5000 + 6000) * 0.000505 = 5.555
    // brokerage = 40
    // gst = (40 + 5.555) * 0.18 = 8.1999
    // sebi = 11000 * 0.000001 = 0.011
    // stamp = 5000 * 0.00003 = 0.15
    // slippage = 0.1 * 50 = 5.0
    // Total charges = stt + exchangeCharges + gst + sebi + stamp + slippage + brokerage
    // = 3.75 + 5.555 + 8.1999 + 0.011 + 0.15 + 5.0 + 40 = 62.6659
    // Net P&L = Gross(1000) - 62.6659 = 937.3341
    const netPnl = calculateNetPnL(100, 120, 50, 2, 20, DEFAULT_CHARGES);
    expect(netPnl).toBeCloseTo(937.33, 1);
  });
});

describe("Simulator Engine", () => {
  const baseParams: SimulationParams = {
    startingCapital: 10000,
    mode: "FIXED",
    fixedLots: 1,
    lotsLimit: 10,
    stopLossPoints: 10,
    rewardRiskRatio: 2,
    capitalUsedPerLot: 5000,
    lotSize: 75,
    brokeragePerOrder: 20,
    ordersPerTrade: 2,
    otherChargesPerLot: 15,
    withdrawalAmount: 1000,
    withdrawalFrequencyDays: 10,
    firstWithdrawalDay: 36,
    slippagePoints: 0.1,
    numDays: 40,
    winRate: 50,
    sequence: ["LOSS", "WIN"], // Repeated later if short, but we will pass explicit sequence
  };

  it("stops simulation when one SL reduces capital below capitalUsedPerLot", () => {
    // Starting Capital: 6,000
    // capitalUsedPerLot: 5,000
    // Stop loss points: 50. Lot size: 75. Lots: 1.
    // SL loss: 50 * 75 * 1 = 3750 Rs
    // charges: 2 * 20 (brokerage) + 1 * 15 (otherCharges) + 0.1 * 75 * 1 (slippage) = 40 + 15 + 7.5 = 62.5
    // Net loss: 3750 + 62.5 = 3812.5 Rs
    // Capital becomes: 6000 - 3812.5 = 2187.5 Rs
    // 2187.5 is less than capitalUsedPerLot (5,000), so simulation must stop.
    const params: SimulationParams = {
      ...baseParams,
      startingCapital: 6000,
      capitalUsedPerLot: 5000,
      stopLossPoints: 50,
      sequence: ["LOSS"],
      numDays: 1,
    };

    const result = runSimulation(params);
    expect(result.survivalStatus).toBe("FAILED");
    expect(result.rows.some(r => r.result === "STOPPED")).toBe(true);
    expect(result.endingCapital).toBeLessThan(5000);
  });

  it("limits lots by maximum lots restriction", () => {
    // Starting Capital: 100,000. capitalUsedPerLot: 5,000. Mode: COMPOUNDING.
    // Raw calculated lots = 100,000 / 5,000 = 20.
    // Capped by lotsLimit = 5.
    const params: SimulationParams = {
      ...baseParams,
      startingCapital: 100000,
      capitalUsedPerLot: 5000,
      mode: "COMPOUNDING",
      lotsLimit: 5,
      sequence: ["WIN"],
      numDays: 1,
    };

    const result = runSimulation(params);
    expect(result.rows[0].lots).toBe(5);
  });

  it("deducts expense starting on Day 36 and repeating every 10 days", () => {
    // Run simulation for 47 days.
    // Sequence of 47 wins so capital is always high.
    // Withdrawals should trigger on Day 36 and Day 46.
    const sequence: ("WIN" | "LOSS")[] = Array(47).fill("WIN");
    const params: SimulationParams = {
      ...baseParams,
      startingCapital: 50000,
      capitalUsedPerLot: 5000,
      numDays: 47,
      sequence,
      firstWithdrawalDay: 36,
      withdrawalFrequencyDays: 10,
      withdrawalAmount: 2000,
    };

    const result = runSimulation(params);
    
    // Find all rows of type WITHDRAWAL
    const withdrawalRows = result.rows.filter(r => r.result === "WITHDRAWAL");
    expect(withdrawalRows.length).toBe(2);
    
    // First withdrawal must be on dayNumber = 36
    expect(withdrawalRows[0].dayNumber).toBe(36);
    expect(withdrawalRows[0].withdrawalAmount).toBe(2000);
    
    // Second withdrawal must be on dayNumber = 46
    expect(withdrawalRows[1].dayNumber).toBe(46);
    expect(withdrawalRows[1].withdrawalAmount).toBe(2000);
  });
});

describe("AI Schema Parsing", () => {
  it("correctly parses a mocked Gemini structured JSON response", () => {
    const mockPayload = {
      summary: "Trader followed rules but overtraded banknifty options.",
      factual_observations: [
        "Win rate was 55% over 20 trades.",
        "Drawdown peaked at 8.5% on Tuesday."
      ],
      rule_violations: [
        "Traded 5 lots instead of 2 lots limit."
      ],
      positive_behaviours: [
        "Cut loss quickly on Trade 3."
      ],
      repeated_mistakes: [
        "Revenge trade after a stop-loss hit."
      ],
      risk_flags: [
        "Leverage exceeded safe bounds."
      ],
      next_session_focus: "Limit trades to max 2 per day.",
      reflection_question: "Why did you override the lot size limit?",
      confidence_level: "HIGH",
      sample_size_warning: false
    };

    const parsed = aiReviewSchema.parse(mockPayload);
    expect(parsed.confidence_level).toBe("HIGH");
    expect(parsed.sample_size_warning).toBe(false);
    expect(parsed.rule_violations[0]).toContain("5 lots");
  });
});
