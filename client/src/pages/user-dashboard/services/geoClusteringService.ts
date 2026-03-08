import { supabase } from "@/lib/supabase";
import { computeCityDistribution, computePincodeClusters, computeTopCities } from "@/utils/clustering";
import { deriveRegionFromState } from "@/utils/region";
import { getStateFromPincode } from "@/utils/indianData";

export type ShipmentLite = {
  id: string;
  city: string | null;
  state: string | null;
  pincode: string | null;
};

export type GeoClusteringResult = {
  totals: {
    shipments: number;
    top3Cities: { city: string; count: number; percent: number }[];
    pincodeConcentrationPercent: number;
    pincodeStateMismatchPercent: number;
  };
  charts: {
    cityDistribution: { name: string; value: number }[];
    pincodeClusters: { pincode: string; count: number }[];
  };
  regionGroups: { region: string; count: number }[];
};

const norm = (s: string | null | undefined) => (s || "").trim();
const normLower = (s: string | null | undefined) => norm(s).toLowerCase();
const safePincode = (p: string | null | undefined) => (p || "").replace(/\D/g, "").slice(0, 6);

export async function loadGeoClustering(userId: string, limit = 5000): Promise<GeoClusteringResult> {
  const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.min(5000, Math.floor(limit))) : 5000;
  const { data, error } = await supabase
    .from("Shipments")
    .select("id,city,state,pincode")
    .eq("user_id", userId)
    .limit(safeLimit);

  const shipments: ShipmentLite[] = !error && data ? (data as any[]).map((r) => ({
    id: r.id,
    city: r.city ?? null,
    state: r.state ?? null,
    pincode: r.pincode ?? null,
  })) : [];

  const items = shipments.map((s) => ({ city: s.city, state: s.state, pincode: s.pincode }));
  const cityDistribution = computeCityDistribution(items).slice(0, 8);
  const pincodeClusters = computePincodeClusters(items, 12);
  const top3Cities = computeTopCities(items, 3);

  // Pincode concentration: % of shipments that fall into the top pincode cluster
  const total = shipments.length || 0;
  const topPincodeCount = pincodeClusters[0]?.count ?? 0;
  const pincodeConcentrationPercent = total > 0 ? (topPincodeCount / total) * 100 : 0;

  // Pincode-state mismatch %
  let mismatch = 0;
  let checked = 0;
  for (const s of shipments) {
    const pin = safePincode(s.pincode);
    const state = norm(s.state);
    if (!pin || pin.length !== 6 || !state) continue;
    const expected = getStateFromPincode(pin);
    if (!expected) continue;
    checked += 1;
    if (normLower(expected) !== normLower(state)) mismatch += 1;
  }
  const pincodeStateMismatchPercent = checked > 0 ? (mismatch / checked) * 100 : 0;

  // Region grouping (derived from state)
  const regionCounts = new Map<string, number>();
  for (const s of shipments) {
    const region = deriveRegionFromState(s.state);
    regionCounts.set(region, (regionCounts.get(region) || 0) + 1);
  }
  const regionGroups = Array.from(regionCounts.entries())
    .map(([region, count]) => ({ region, count }))
    .sort((a, b) => b.count - a.count);

  return {
    totals: {
      shipments: total,
      top3Cities,
      pincodeConcentrationPercent,
      pincodeStateMismatchPercent,
    },
    charts: {
      cityDistribution,
      pincodeClusters,
    },
    regionGroups,
  };
}

