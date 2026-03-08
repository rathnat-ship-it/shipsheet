/**
 * ML-based risk prediction: z = sum(wi * feature_i) + bias, probability = sigmoid(z), category by percentage.
 */

import type { ParsedOrder } from "./orderParser";
import { isValidIndianState } from "./indianData";

export interface RiskWeights {
  missing_pincode_weight: number;
  invalid_phone_weight: number;
  missing_state_weight: number;
  short_address_weight: number;
  special_char_weight: number;
  bias: number;
}

export const DEFAULT_WEIGHTS: RiskWeights = {
  missing_pincode_weight: 0.25,
  invalid_phone_weight: 0.2,
  missing_state_weight: 0.15,
  short_address_weight: 0.1,
  special_char_weight: 0.05,
  bias: 0,
};

function sigmoid(z: number): number {
  const clamped = Math.max(-20, Math.min(20, z));
  return 1 / (1 + Math.exp(-clamped));
}

function finiteNumber(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function isValidIndianPhone(phone: string): boolean {
  const p = (phone || "").replace(/\D/g, "");
  return /^[6-9]\d{9}$/.test(p);
}

export function computeRisk(
  order: ParsedOrder,
  weights: RiskWeights = DEFAULT_WEIGHTS
): { probability: number; riskCategory: "low" | "medium" | "high" } {
  const safeWeights: RiskWeights = {
    missing_pincode_weight: finiteNumber(weights?.missing_pincode_weight, DEFAULT_WEIGHTS.missing_pincode_weight),
    invalid_phone_weight: finiteNumber(weights?.invalid_phone_weight, DEFAULT_WEIGHTS.invalid_phone_weight),
    missing_state_weight: finiteNumber(weights?.missing_state_weight, DEFAULT_WEIGHTS.missing_state_weight),
    short_address_weight: finiteNumber(weights?.short_address_weight, DEFAULT_WEIGHTS.short_address_weight),
    special_char_weight: finiteNumber(weights?.special_char_weight, DEFAULT_WEIGHTS.special_char_weight),
    bias: finiteNumber(weights?.bias, DEFAULT_WEIGHTS.bias),
  };

  const w1 = safeWeights.missing_pincode_weight;
  const w2 = safeWeights.invalid_phone_weight;
  const w3 = safeWeights.missing_state_weight;
  const w4 = safeWeights.short_address_weight;
  const w5 = safeWeights.special_char_weight;
  const bias = safeWeights.bias;

  const missing_pincode = !(order.pincode || "").trim() || !/^[1-9][0-9]{5}$/.test((order.pincode || "").trim()) ? 1 : 0;
  const invalid_phone = !isValidIndianPhone(order.phone) ? 1 : 0;
  const missing_state = !(order.state || "").trim() || !isValidIndianState(order.state) ? 1 : 0;
  const short_address = (order.address || "").trim().length < 10 ? 1 : 0;
  const special_char = /[<>{}[\]\\|]/.test([order.name, order.address, order.city].join("")) ? 1 : 0;

  const z =
    w1 * missing_pincode +
    w2 * invalid_phone +
    w3 * missing_state +
    w4 * short_address +
    w5 * special_char +
    bias;

  const probability = sigmoid(Number.isFinite(z) ? z : 0);
  const percentage = Math.round(probability * 100);

  let riskCategory: "low" | "medium" | "high" = "low";
  if (percentage >= 71) riskCategory = "high";
  else if (percentage >= 31) riskCategory = "medium";

  return { probability: percentage / 100, riskCategory };
}
