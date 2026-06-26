import { Decimal } from "decimal.js";

export interface SimulationParams {
  startingCapital: number;
  mode: "FIXED" | "COMPOUNDING" | "RISK_PCT";
  fixedLots?: number;         // Used only in FIXED mode
  riskPercentage?: number;    // Used only in RISK_PCT mode (e.g. 2 for 2%)
  lotsLimit: number;
  stopLossPoints: number;
  rewardRiskRatio: number;
  capitalUsedPerLot: number;
  lotSize: number;
  brokeragePerOrder: number;
  ordersPerTrade: number;
  otherChargesPerLot: number;
  withdrawalAmount: number;
  withdrawalFrequencyDays: number;
  firstWithdrawalDay: number;
  slippagePoints: number;
  numDays: number;
  winRate: number;            // e.g. 60 for 60% (used to generate sequence if not provided)
  sequence?: ("WIN" | "LOSS")[]; // Pre-defined win/loss sequence
}

export interface SimulationRow {
  dayNumber: number;
  tradeSequence: string;
  startingCapital: number;
  lots: number;
  result: "WIN" | "LOSS" | "WITHDRAWAL" | "STOPPED" | null;
  grossPnL: number;
  netPnL: number;
  brokerage: number;
  otherCharges: number;
  withdrawalAmount: number;
  endingCapital: number;
  isWithdrawalRow: boolean;
  description: string;
}

export interface SimulationResult {
  rows: SimulationRow[];
  endingCapital: number;
  netProfit: number;
  grossProfit: number;
  totalCharges: number;
  totalWithdrawals: number;
  maxDrawdown: number;
  maxDrawdownPct: number;
  survivalStatus: "SURVIVED" | "FAILED";
  failureReason?: string;
}

export function runSimulation(params: SimulationParams): SimulationResult {
  const rows: SimulationRow[] = [];
  let currentCapital = new Decimal(params.startingCapital);
  let peakCapital = new Decimal(params.startingCapital);
  let maxDrawdown = new Decimal(0);
  let maxDrawdownPct = new Decimal(0);

  let totalGross = new Decimal(0);
  let totalBrokerage = new Decimal(0);
  let totalChargesVal = new Decimal(0);
  let totalWithdrawalsVal = new Decimal(0);
  let survivalStatus: "SURVIVED" | "FAILED" = "SURVIVED";
  let failureReason: string | undefined;

  // Determine the sequence
  const sequence = params.sequence || generateRandomSequence(params.numDays, params.winRate);

  let day = 1;
  for (const outcome of sequence) {
    const startCap = currentCapital;

    // Check if capital is less than capitalUsedPerLot BEFORE starting the day
    if (currentCapital.lessThan(params.capitalUsedPerLot)) {
      survivalStatus = "FAILED";
      failureReason = "Insufficient capital for next lot.";
      rows.push({
        dayNumber: day,
        tradeSequence: "STOPPED",
        startingCapital: startCap.toNumber(),
        lots: 0,
        result: "STOPPED",
        grossPnL: 0,
        netPnL: 0,
        brokerage: 0,
        otherCharges: 0,
        withdrawalAmount: 0,
        endingCapital: startCap.toNumber(),
        isWithdrawalRow: false,
        description: "Insufficient capital to continue trading.",
      });
      break;
    }

    // Determine lots
    let lots = 0;
    if (params.mode === "FIXED") {
      lots = params.fixedLots || 1;
    } else if (params.mode === "COMPOUNDING") {
      lots = currentCapital.div(params.capitalUsedPerLot).floor().toNumber();
    } else if (params.mode === "RISK_PCT") {
      const riskPct = new Decimal(params.riskPercentage || 2).div(100);
      const riskAmount = currentCapital.times(riskPct);
      const riskPerLot = new Decimal(params.stopLossPoints).times(params.lotSize);
      if (riskPerLot.greaterThan(0)) {
        lots = riskAmount.div(riskPerLot).floor().toNumber();
      } else {
        lots = 1;
      }
    }

    // Never force one lot when capital is insufficient
    const requiredCapitalForLots = new Decimal(lots).times(params.capitalUsedPerLot);
    if (currentCapital.lessThan(requiredCapitalForLots)) {
      lots = currentCapital.div(params.capitalUsedPerLot).floor().toNumber();
    }

    // Cap at max lots allowed
    if (lots > params.lotsLimit) {
      lots = params.lotsLimit;
    }

    if (lots < 1) {
      survivalStatus = "FAILED";
      failureReason = "Insufficient capital for next lot.";
      rows.push({
        dayNumber: day,
        tradeSequence: "STOPPED",
        startingCapital: startCap.toNumber(),
        lots: 0,
        result: "STOPPED",
        grossPnL: 0,
        netPnL: 0,
        brokerage: 0,
        otherCharges: 0,
        withdrawalAmount: 0,
        endingCapital: startCap.toNumber(),
        isWithdrawalRow: false,
        description: "Insufficient capital to trade 1 lot.",
      });
      break;
    }

    // P&L Calculations
    // riskPerSL = stopLossPoints × lotSize × lots
    // rewardPerTarget = stopLossPoints × rewardRiskRatio × lotSize × lots
    const riskPerSL = new Decimal(params.stopLossPoints).times(params.lotSize).times(lots);
    const rewardPerTarget = new Decimal(params.stopLossPoints).times(params.rewardRiskRatio).times(params.lotSize).times(lots);

    let grossPnL = new Decimal(0);
    if (outcome === "WIN") {
      grossPnL = rewardPerTarget;
    } else {
      grossPnL = riskPerSL.negated();
    }

    // Charges
    const brokerage = new Decimal(params.ordersPerTrade).times(params.brokeragePerOrder);
    const slippage = new Decimal(params.slippagePoints).times(params.lotSize).times(lots);
    const otherCharges = new Decimal(params.otherChargesPerLot).times(lots);
    const totalDeductions = brokerage.plus(slippage).plus(otherCharges);

    const netPnL = grossPnL.minus(totalDeductions);
    currentCapital = currentCapital.plus(netPnL);

    totalGross = totalGross.plus(grossPnL);
    totalBrokerage = totalBrokerage.plus(brokerage);
    totalChargesVal = totalChargesVal.plus(totalDeductions);

    // Track Drawdown
    if (currentCapital.greaterThan(peakCapital)) {
      peakCapital = currentCapital;
    }
    const currentDrawdown = peakCapital.minus(currentCapital);
    if (currentDrawdown.greaterThan(maxDrawdown)) {
      maxDrawdown = currentDrawdown;
    }
    if (peakCapital.greaterThan(0)) {
      const currentDrawdownPct = currentDrawdown.div(peakCapital).times(100);
      if (currentDrawdownPct.greaterThan(maxDrawdownPct)) {
        maxDrawdownPct = currentDrawdownPct;
      }
    }

    rows.push({
      dayNumber: day,
      tradeSequence: `Trade ${day}`,
      startingCapital: startCap.toNumber(),
      lots,
      result: outcome,
      grossPnL: grossPnL.toNumber(),
      netPnL: netPnL.toNumber(),
      brokerage: brokerage.toNumber(),
      otherCharges: totalDeductions.minus(brokerage).toNumber(),
      withdrawalAmount: 0,
      endingCapital: currentCapital.toNumber(),
      isWithdrawalRow: false,
      description: `Trading Day ${day} (${outcome})`,
    });

    // Check if capital has fallen below capitalUsedPerLot immediately AFTER the trade
    if (currentCapital.lessThan(params.capitalUsedPerLot)) {
      survivalStatus = "FAILED";
      failureReason = "Insufficient capital for next lot.";
      rows.push({
        dayNumber: day,
        tradeSequence: "STOPPED",
        startingCapital: currentCapital.toNumber(),
        lots: 0,
        result: "STOPPED",
        grossPnL: 0,
        netPnL: 0,
        brokerage: 0,
        otherCharges: 0,
        withdrawalAmount: 0,
        endingCapital: currentCapital.toNumber(),
        isWithdrawalRow: false,
        description: "Insufficient capital for next lot.",
      });
      break;
    }

    // Check Withdrawal schedule after trading on the selected day
    if (
      day >= params.firstWithdrawalDay &&
      (day - params.firstWithdrawalDay) % params.withdrawalFrequencyDays === 0 &&
      params.withdrawalAmount > 0
    ) {
      const capBeforeWithdrawal = currentCapital;
      const amountToWithdraw = Decimal.min(new Decimal(params.withdrawalAmount), currentCapital);
      currentCapital = currentCapital.minus(amountToWithdraw);
      totalWithdrawalsVal = totalWithdrawalsVal.plus(amountToWithdraw);

      rows.push({
        dayNumber: day,
        tradeSequence: "WITHDRAWAL",
        startingCapital: capBeforeWithdrawal.toNumber(),
        lots: 0,
        result: "WITHDRAWAL",
        grossPnL: 0,
        netPnL: 0,
        brokerage: 0,
        otherCharges: 0,
        withdrawalAmount: amountToWithdraw.toNumber(),
        endingCapital: currentCapital.toNumber(),
        isWithdrawalRow: true,
        description: `Scheduled Personal Withdrawal`,
      });

      // If capital is wiped out by withdrawal or falls below lot threshold
      if (currentCapital.lessThan(params.capitalUsedPerLot)) {
        survivalStatus = "FAILED";
        failureReason = "Insufficient capital for next lot.";
        rows.push({
          dayNumber: day,
          tradeSequence: "STOPPED",
          startingCapital: currentCapital.toNumber(),
          lots: 0,
          result: "STOPPED",
          grossPnL: 0,
          netPnL: 0,
          brokerage: 0,
          otherCharges: 0,
          withdrawalAmount: 0,
          endingCapital: currentCapital.toNumber(),
          isWithdrawalRow: false,
          description: "Insufficient capital for next lot.",
        });
        break;
      }
    }

    day++;
  }

  const netProfit = currentCapital.minus(params.startingCapital);

  return {
    rows,
    endingCapital: currentCapital.toNumber(),
    netProfit: netProfit.toNumber(),
    grossProfit: totalGross.toNumber(),
    totalCharges: totalChargesVal.toNumber(),
    totalWithdrawals: totalWithdrawalsVal.toNumber(),
    maxDrawdown: maxDrawdown.toNumber(),
    maxDrawdownPct: maxDrawdownPct.toNumber(),
    survivalStatus,
    failureReason,
  };
}

export function generateRandomSequence(numDays: number, winRate: number): ("WIN" | "LOSS")[] {
  const seq: ("WIN" | "LOSS")[] = [];
  for (let i = 0; i < numDays; i++) {
    seq.push(Math.random() * 100 < winRate ? "WIN" : "LOSS");
  }
  return seq;
}

export function generateLosingStreakSequence(numDays: number, streakLength: number): ("WIN" | "LOSS")[] {
  const seq: ("WIN" | "LOSS")[] = [];
  // Place losing streak at the beginning, then random or win
  for (let i = 0; i < streakLength; i++) {
    seq.push("LOSS");
  }
  for (let i = streakLength; i < numDays; i++) {
    seq.push("WIN"); // standard wins to see if recovery is possible
  }
  return seq;
}

export function runRRComparison(params: SimulationParams, rrRatios: number[]): Record<number, SimulationResult> {
  const comparison: Record<number, SimulationResult> = {};
  for (const rr of rrRatios) {
    comparison[rr] = runSimulation({
      ...params,
      rewardRiskRatio: rr,
    });
  }
  return comparison;
}
