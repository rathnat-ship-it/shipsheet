/**
 * Analytics module – business intelligence only.
 * Fetches processed batch data, calculates statistics.
 * Never mixes with batch logic. Handles empty state safely.
 */

import {
  getCount,
  getLastBatchSummaries,
  getShipmentCities,
} from "@/services/shipmentService";
import { getExportHistory } from "@/modules/history";
import { computeTopCities } from "@/utils/clustering";
import type { AnalyticsStats } from "./types";

function safeNum(n: unknown): number {
  const v = typeof n === "number" ? n : Number(n);
  return Number.isFinite(v) ? v : 0;
}

export async function getAnalyticsStats(userId: string): Promise<AnalyticsStats> {
  const [shipCount, batchCount, batches, history] = await Promise.all([
    getCount("Shipments", userId),
    getCount("BatchSummary", userId),
    getLastBatchSummaries(userId, 20),
    getExportHistory(userId, 100),
  ]);

  let failedAddressesCount = 0;
  const templateCounts: Record<string, number> = {};
  let excelCount = 0;
  let pdfCount = 0;

  for (const b of batches ?? []) {
    const total = safeNum(b?.total_shipments);
    const errorRate = safeNum(b?.error_rate) / 100;
    failedAddressesCount += Math.round(total * errorRate);
  }

  for (const h of history ?? []) {
    const tpl = h.templateUsed || "1_per_sheet";
    templateCounts[tpl] = (templateCounts[tpl] ?? 0) + 1;
    if (h.exportType === "excel" || h.exportType === "docx") excelCount++;
    else pdfCount++;
  }

  const mostUsedTemplate =
    Object.entries(templateCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ??
    "1_per_sheet";

  return {
    totalLabelsGenerated: shipCount,
    totalBatchesCreated: batchCount,
    failedAddressesCount,
    mostUsedTemplate,
    exportStats: { excel: excelCount, pdf: pdfCount },
  };
}

export async function getErrorTrend(
  userId: string,
  limit = 10
): Promise<{ name: string; error: number }[]> {
  const batches = await getLastBatchSummaries(userId, limit);
  return [...(batches ?? [])].reverse().map((b: any, idx: number) => ({
    name: b?.created_at
      ? new Date(b.created_at).toLocaleDateString()
      : `#${idx + 1}`,
    error: safeNum(b?.error_rate),
  }));
}

export async function getTopCities(userId: string): Promise<{ city: string; percent: number }[]> {
  const cities = await getShipmentCities(userId);
  const items = cities.map((c) => ({ city: c }));
  return computeTopCities(items, 5);
}
