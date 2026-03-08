/**
 * Batch processing: duplicate detection, ML risk, autocorrection, persist to Supabase, batch summary.
 * Adaptive learning: if high_risk_percentage increases, increment weights by 0.01.
 */

import type { ParsedOrder } from "@/utils/orderParser";
import { suggestCorrections } from "@/utils/autocorrect";
import { computeRisk, DEFAULT_WEIGHTS, type RiskWeights } from "@/utils/riskPredictor";
import {
  getRiskWeights,
  upsertRiskWeights,
  insertShipment,
  insertAddress,
  insertBatchSummary,
  getLastBatchSummaryHighRisk,
  upsertAddressOptimizedOrders,
} from "./shipmentService";

export interface ProcessedItem {
  order: ParsedOrder;
  shipmentId: string | null;
  duplicate: boolean;
  failureProbability: number;
  riskCategory: string;
  autocorrected: boolean;
  suggestions: { field: string; original: string; suggested: string; reason: string }[] | null;
  incomplete: boolean;
}

export interface BatchResult {
  processed: ProcessedItem[];
  totalShipments: number;
  duplicateCount: number;
  errorCount: number;
  highRiskCount: number;
  duplicateRate: number;
  errorRate: number;
  highRiskPercentage: number;
}

function duplicateKey(order: ParsedOrder): string {
  const p = (order.phone || "").trim().replace(/\D/g, "").slice(-10);
  const pin = (order.pincode || "").trim().replace(/\D/g, "").slice(0, 6);
  // Avoid collapsing all "missing phone/pincode" into the same key.
  const name = (order.name || "").trim().toLowerCase().slice(0, 40);
  const addr = (order.address || "").trim().toLowerCase().slice(0, 40);
  return `${p || "na"}|${pin || "na"}|${name}|${addr}`;
}

function safeRate(numerator: number, denominator: number): number {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) return 0;
  return (numerator / denominator) * 100;
}

export async function processBatch(
  userId: string,
  orders: ParsedOrder[]
): Promise<BatchResult> {
  const processed: ProcessedItem[] = [];
  const seen = new Map<string, boolean>();
  let duplicateCount = 0;
  let errorCount = 0;
  let highRiskCount = 0;

  if (orders.length === 0) {
    await insertBatchSummary(userId, { total_shipments: 0, error_rate: 0, duplicate_rate: 0, high_risk_percentage: 0 });
    return { processed, totalShipments: 0, duplicateCount: 0, errorCount: 0, highRiskCount: 0, duplicateRate: 0, errorRate: 0, highRiskPercentage: 0 };
  }

  const weights = (await getRiskWeights(userId)) ?? DEFAULT_WEIGHTS;
  const routeCandidates: { addressId: string; city: string; pincode: string }[] = [];

  for (let idx = 0; idx < orders.length; idx++) {
    const order = orders[idx];
    // Yield periodically on very large batches to avoid freezing the UI thread.
    if (idx > 0 && idx % 50 === 0) {
      await new Promise<void>((r) => setTimeout(r, 0));
    }
    const key = duplicateKey(order);
    const duplicate = seen.has(key);
    if (duplicate) duplicateCount++;
    else seen.set(key, true);

    let suggestions: { field: string; original: string; suggested: string; reason: string }[] = [];
    try {
      suggestions = suggestCorrections(order) ?? [];
    } catch {
      suggestions = [];
    }
    const orderToUse = order;
    const autocorrected = false;

    let probability = 0;
    let riskCategory: "low" | "medium" | "high" = "low";
    try {
      const r = computeRisk(orderToUse, weights);
      probability = Number.isFinite(r.probability) ? r.probability : 0;
      riskCategory = r.riskCategory;
    } catch {
      probability = 0;
      riskCategory = "low";
    }
    const failureProbability = Math.round(probability * 100) / 100;
    if (riskCategory === "high") highRiskCount++;

    let shipmentId: string | null = null;
    try {
      const ins = await insertShipment(userId, {
        name: orderToUse.name || null,
        phone: orderToUse.phone || null,
        address: orderToUse.address || null,
        city: orderToUse.city || null,
        state: orderToUse.state || null,
        pincode: orderToUse.pincode || null,
      });
      shipmentId = ins?.id ?? null;
      if (shipmentId) {
        const addr = await insertAddress(shipmentId, {
          failure_probability: failureProbability,
          risk_category: riskCategory,
          autocorrected,
          suggestions: suggestions.length > 0 ? suggestions : null,
        });
        if (addr?.id) {
          const city = (orderToUse.city || "").trim();
          const pincode = (orderToUse.pincode || "").replace(/\D/g, "").slice(0, 6);
          if (city) routeCandidates.push({ addressId: addr.id, city, pincode });
        }
      } else {
        errorCount++;
      }
    } catch {
      errorCount++;
    }

    processed.push({
      order: orderToUse,
      shipmentId,
      duplicate,
      failureProbability,
      riskCategory,
      autocorrected,
      suggestions: suggestions.length > 0 ? suggestions : null,
      incomplete: order.incomplete,
    });
  }

  const totalShipments = orders.length;
  const duplicateRate = safeRate(duplicateCount, totalShipments);
  const errorRate = safeRate(errorCount, totalShipments);
  const highRiskPercentage = safeRate(highRiskCount, totalShipments);

  const prevHighRisk = await getLastBatchSummaryHighRisk(userId);
  const prevValue = prevHighRisk ?? 0;

  await insertBatchSummary(userId, {
    total_shipments: totalShipments,
    error_rate: errorRate,
    duplicate_rate: duplicateRate,
    high_risk_percentage: highRiskPercentage,
    paper_saved: null,
  });

  if (highRiskPercentage > prevValue) {
    const next: RiskWeights = {
      missing_pincode_weight: (weights.missing_pincode_weight ?? DEFAULT_WEIGHTS.missing_pincode_weight) + 0.01,
      invalid_phone_weight: (weights.invalid_phone_weight ?? DEFAULT_WEIGHTS.invalid_phone_weight) + 0.01,
      missing_state_weight: (weights.missing_state_weight ?? DEFAULT_WEIGHTS.missing_state_weight) + 0.01,
      short_address_weight: (weights.short_address_weight ?? DEFAULT_WEIGHTS.short_address_weight) + 0.01,
      special_char_weight: (weights.special_char_weight ?? DEFAULT_WEIGHTS.special_char_weight) + 0.01,
      bias: weights.bias ?? DEFAULT_WEIGHTS.bias,
    };
    await upsertRiskWeights(userId, next);
  }

  // Route optimization simulation: within same city, sort by pincode ascending.
  try {
    if (routeCandidates.length > 0) {
      const byCity = new Map<string, { addressId: string; pincode: string }[]>();
      for (const c of routeCandidates) {
        const city = c.city;
        const arr = byCity.get(city) ?? [];
        arr.push({ addressId: c.addressId, pincode: c.pincode });
        byCity.set(city, arr);
      }
      const updates: { id: string; optimized_route_order: number }[] = [];
      for (const [_, arr] of byCity) {
        arr.sort((a, b) => {
          const pa = Number(a.pincode || "0");
          const pb = Number(b.pincode || "0");
          return (Number.isFinite(pa) ? pa : 0) - (Number.isFinite(pb) ? pb : 0);
        });
        for (let i = 0; i < arr.length; i++) {
          updates.push({ id: arr[i].addressId, optimized_route_order: i + 1 });
        }
      }
      await upsertAddressOptimizedOrders(updates);
    }
  } catch {
    // Never crash batch for optimization step
  }

  return {
    processed,
    totalShipments,
    duplicateCount,
    errorCount,
    highRiskCount,
    duplicateRate,
    errorRate,
    highRiskPercentage,
  };
}
