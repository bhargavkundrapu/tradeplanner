import { Decimal } from "decimal.js";

export interface ChargeSettings {
  sttRate: number;         // e.g. 0.000625 (0.0625% on sell side)
  exchangeRate: number;    // e.g. 0.000505 (0.0505% on buy + sell)
  gstRate: number;         // e.g. 0.18 (18% on brokerage + exchange)
  sebiRate: number;        // e.g. 0.000001 (0.0001% or Rs 10/crore on buy + sell)
  stampDutyRate: number;   // e.g. 0.00003 (0.003% on buy side)
  slippagePoints: number;  // e.g. 0.1 points per share/quantity
}

export const DEFAULT_CHARGES: ChargeSettings = {
  sttRate: 0.000625,
  exchangeRate: 0.000505,
  gstRate: 0.18,
  sebiRate: 0.000001,
  stampDutyRate: 0.00003,
  slippagePoints: 0.1,
};

export function calculateGrossPnL(entryPrice: number, exitPrice: number | null, quantity: number): number {
  if (exitPrice === null) return 0;
  // (exitPrice - entryPrice) * quantity
  const entry = new Decimal(entryPrice);
  const exit = new Decimal(exitPrice);
  return exit.minus(entry).times(quantity).toNumber();
}

export function calculateBrokerage(numberOfOrders: number, brokeragePerOrder: number): number {
  // numberOfOrders * brokeragePerOrder
  return new Decimal(numberOfOrders).times(brokeragePerOrder).toNumber();
}

export function calculateChargesDetail(
  entryPrice: number,
  exitPrice: number | null,
  quantity: number,
  numberOfOrders: number,
  brokeragePerOrder: number,
  settings: Partial<ChargeSettings> = {}
) {
  const s = { ...DEFAULT_CHARGES, ...settings };
  const qty = new Decimal(quantity);
  const entry = new Decimal(entryPrice);
  const exit = exitPrice !== null ? new Decimal(exitPrice) : entry; // Fallback to entry for active trades

  const buyValue = entry.times(qty);
  const sellValue = exitPrice !== null ? exit.times(qty) : new Decimal(0);
  const totalValue = buyValue.plus(sellValue);

  const brokerage = new Decimal(calculateBrokerage(numberOfOrders, brokeragePerOrder));

  // STT: 0.0625% on sell value
  const stt = sellValue.times(s.sttRate);

  // Exchange transaction charges: on buy + sell
  const exchangeCharges = totalValue.times(s.exchangeRate);

  // GST: 18% of (brokerage + exchange charges)
  const gst = brokerage.plus(exchangeCharges).times(s.gstRate);

  // SEBI turnover fee: on buy + sell
  const sebiCharges = totalValue.times(s.sebiRate);

  // Stamp duty: 0.003% on buy side only
  const stampDuty = buyValue.times(s.stampDutyRate);

  // Slippage: slippagePoints * quantity
  const slippage = new Decimal(s.slippagePoints).times(qty);

  const totalCharges = stt
    .plus(exchangeCharges)
    .plus(gst)
    .plus(sebiCharges)
    .plus(stampDuty)
    .plus(slippage);

  return {
    brokerage: brokerage.toNumber(),
    stt: stt.toNumber(),
    exchangeCharges: exchangeCharges.toNumber(),
    gst: gst.toNumber(),
    sebiCharges: sebiCharges.toNumber(),
    stampDuty: stampDuty.toNumber(),
    slippage: slippage.toNumber(),
    totalCharges: totalCharges.toNumber(),
  };
}

export function calculateNetPnL(
  entryPrice: number,
  exitPrice: number | null,
  quantity: number,
  numberOfOrders: number,
  brokeragePerOrder: number,
  settings: Partial<ChargeSettings> = {}
): number {
  if (exitPrice === null) return 0;
  const gross = new Decimal(calculateGrossPnL(entryPrice, exitPrice, quantity));
  const details = calculateChargesDetail(entryPrice, exitPrice, quantity, numberOfOrders, brokeragePerOrder, settings);
  const totalDeductions = new Decimal(details.brokerage).plus(details.totalCharges);
  return gross.minus(totalDeductions).toNumber();
}

export function calculatePlannedRisk(
  entryPrice: number,
  stopLossPrice: number | null,
  quantity: number,
  estimatedCharges: number = 0
): number {
  if (stopLossPrice === null) return 0;
  // abs(entryPrice - stopLossPrice) * quantity + estimatedCharges
  const diff = new Decimal(entryPrice).minus(stopLossPrice).abs();
  return diff.times(quantity).plus(estimatedCharges).toNumber();
}

export function calculatePlannedReward(
  entryPrice: number,
  targetPrice: number | null,
  quantity: number,
  estimatedCharges: number = 0
): number {
  if (targetPrice === null) return 0;
  // abs(targetPrice - entryPrice) * quantity - estimatedCharges
  const diff = new Decimal(targetPrice).minus(entryPrice).abs();
  return diff.times(quantity).minus(estimatedCharges).toNumber();
}

export function calculateRMultiple(netPnL: number, plannedRisk: number): number {
  if (plannedRisk <= 0) return 0;
  return new Decimal(netPnL).div(plannedRisk).toNumber();
}
