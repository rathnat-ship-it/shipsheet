import { supabase } from "@/lib/supabase";
import { upsertAddressOptimizedOrders } from "@/services/shipmentService";

export type RouteShipment = {
  shipmentId: string;
  addressId: string;
  city: string;
  pincode: string;
  name: string | null;
  phone: string | null;
  optimizedRouteOrder: number | null;
};

const norm = (s: string | null | undefined) => (s || "").trim();
const safePin = (p: string | null | undefined) => (p || "").replace(/\D/g, "").slice(0, 6);

export async function loadRouteOptimizationShipments(userId: string, limit = 2000): Promise<RouteShipment[]> {
  const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.min(5000, Math.floor(limit))) : 2000;
  const { data, error } = await supabase
    .from("Shipments")
    .select("id,name,phone,city,pincode,Addresses(id,optimized_route_order)")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(safeLimit);

  if (error || !data) return [];

  const rows: RouteShipment[] = [];
  for (const r of data as any[]) {
    const city = norm(r.city);
    const pincode = safePin(r.pincode);
    const address = Array.isArray(r.Addresses) ? r.Addresses[0] : r.Addresses;
    if (!address?.id) continue;
    if (!city || !pincode) continue;
    rows.push({
      shipmentId: r.id,
      addressId: address.id,
      city,
      pincode,
      name: r.name ?? null,
      phone: r.phone ?? null,
      optimizedRouteOrder: address.optimized_route_order ?? null,
    });
  }
  return rows;
}

export function computeOptimizedOrders(rows: RouteShipment[]): { id: string; optimized_route_order: number }[] {
  const byCity = new Map<string, RouteShipment[]>();
  for (const r of rows) {
    if (!byCity.has(r.city)) byCity.set(r.city, []);
    byCity.get(r.city)!.push(r);
  }

  const updates: { id: string; optimized_route_order: number }[] = [];
  for (const [city, group] of byCity.entries()) {
    // same-city only, sort by pincode asc (numeric)
    const sorted = [...group].sort((a, b) => Number(a.pincode) - Number(b.pincode));
    let order = 1;
    for (const r of sorted) {
      updates.push({ id: r.addressId, optimized_route_order: order });
      order += 1;
    }
    void city;
  }

  return updates;
}

export async function applyOptimizedOrders(updates: { id: string; optimized_route_order: number }[]): Promise<boolean> {
  return upsertAddressOptimizedOrders(updates);
}

