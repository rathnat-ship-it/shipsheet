import { deriveRegionFromState } from "@/utils/region";

export interface ClusterItem {
  city?: string | null;
  pincode?: string | null;
  state?: string | null;
}

function normKey(v: string | null | undefined) {
  return (v || "").trim();
}

function safePincode(p: string | null | undefined) {
  const s = (p || "").replace(/\D/g, "").slice(0, 6);
  return s;
}

export function computeTopCities(items: ClusterItem[], topN = 3): { city: string; count: number; percent: number }[] {
  const counts = new Map<string, number>();
  const valid = items
    .map((i) => normKey(i.city))
    .filter((c) => c.length > 0);
  for (const c of valid) counts.set(c, (counts.get(c) || 0) + 1);
  const total = valid.length || 0;
  const arr = Array.from(counts.entries())
    .map(([city, count]) => ({ city, count, percent: total > 0 ? (count / total) * 100 : 0 }))
    .sort((a, b) => b.count - a.count)
    .slice(0, topN);
  return arr;
}

export function computeCityDistribution(items: ClusterItem[]): { name: string; value: number }[] {
  const counts = new Map<string, number>();
  for (const i of items) {
    const c = normKey(i.city) || "Unknown";
    counts.set(c, (counts.get(c) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export function computePincodeClusters(items: ClusterItem[], topN = 10): { pincode: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const i of items) {
    const p = safePincode(i.pincode) || "Unknown";
    counts.set(p, (counts.get(p) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([pincode, count]) => ({ pincode, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, topN);
}

export function computeRegionGroups(items: ClusterItem[]): { region: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const i of items) {
    const region = deriveRegionFromState(i.state);
    counts.set(region, (counts.get(region) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([region, count]) => ({ region, count }))
    .sort((a, b) => b.count - a.count);
}

