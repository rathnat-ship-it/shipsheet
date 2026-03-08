import { supabase } from "@/lib/supabase";
import { getCount, getLastBatchSummaries, getShipmentCities } from "@/services/shipmentService";
import { getExportHistory } from "@/modules/history";
import { computeCityDistribution, computePincodeClusters, computeTopCities } from "@/utils/clustering";

function safeNum(n: unknown): number {
  const v = typeof n === "number" ? n : Number(n);
  return Number.isFinite(v) ? v : 0;
}

export type OverviewMetricCards = {
  totalShipmentsProcessed: number;
  totalBatchesProcessed: number;
  topCities: { city: string; percent: number }[];
  duplicateRatePercent: number;
  errorTrendLast3: { name: string; error: number }[];
  estimatedShipmentRiskPercent: number;
  paperSavedPercent: number;
  mostUsedTemplate: string;
};

export type OverviewCharts = {
  cityDistribution: { name: string; value: number }[];
  pincodeClusters: { pincode: string; count: number }[];
  errorTrend: { name: string; error: number }[];
  templateUsage: { name: string; value: number }[];
};

export async function getUserDashboardOverview(userId: string): Promise<{
  metrics: OverviewMetricCards;
  charts: OverviewCharts;
}> {
  const [shipCount, batchCount, batches, cities, history, pincodes] = await Promise.all([
    getCount("Shipments", userId),
    getCount("BatchSummary", userId),
    getLastBatchSummaries(userId, 20),
    getShipmentCities(userId, 5000),
    getExportHistory(userId, 250),
    (async () => {
      const { data } = await supabase
        .from("Shipments")
        .select("pincode")
        .eq("user_id", userId)
        .limit(5000);
      return (data ?? []).map((r: any) => (r?.pincode ? String(r.pincode) : "")).filter(Boolean);
    })(),
  ]);

  const safeBatches = batches ?? [];
  const last3 = safeBatches.slice(0, 3);

  const avg = (key: keyof (typeof safeBatches)[number]) =>
    safeNum(
      safeBatches.reduce((acc, b) => acc + safeNum((b as any)?.[key]), 0) /
        (safeBatches.length || 1),
    );

  const duplicateRatePercent = avg("duplicate_rate");
  const estimatedShipmentRiskPercent = avg("high_risk_percentage");
  const paperSavedPercent = avg("paper_saved");

  const errorTrend = [...safeBatches]
    .reverse()
    .map((b: any, idx: number) => ({
      name: b?.created_at ? new Date(b.created_at).toLocaleDateString() : `#${idx + 1}`,
      error: safeNum(b?.error_rate),
    }));

  const errorTrendLast3 = [...last3]
    .reverse()
    .map((b: any, idx: number) => ({
      name: b?.created_at
        ? new Date(b.created_at).toLocaleDateString(undefined, { month: "short", day: "2-digit" })
        : `#${idx + 1}`,
      error: safeNum(b?.error_rate),
    }));

  const topCities = computeTopCities(cities.map((c) => ({ city: c })), 3).map((c) => ({
    city: c.city,
    percent: c.percent,
  }));

  const cityDistribution = computeCityDistribution(cities.map((c) => ({ city: c }))).slice(0, 8);
  const pincodeClusters = computePincodeClusters(pincodes.map((p) => ({ pincode: p })), 10);

  const templateCounts: Record<string, number> = {};
  for (const h of history ?? []) {
    const tpl = h.templateUsed || "unknown";
    templateCounts[tpl] = (templateCounts[tpl] ?? 0) + 1;
  }
  const mostUsedTemplate =
    Object.entries(templateCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "unknown";

  const templateUsage = Object.entries(templateCounts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);

  return {
    metrics: {
      totalShipmentsProcessed: shipCount,
      totalBatchesProcessed: batchCount,
      topCities,
      duplicateRatePercent,
      errorTrendLast3,
      estimatedShipmentRiskPercent,
      paperSavedPercent,
      mostUsedTemplate,
    },
    charts: {
      cityDistribution,
      pincodeClusters,
      errorTrend,
      templateUsage,
    },
  };
}

