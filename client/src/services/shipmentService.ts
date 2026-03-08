/**
 * Supabase service for Shipments, Addresses, RiskModelWeights, BatchSummary.
 * Phase 2: order intake, batch processing, ML risk, autocorrection, batch summary.
 */

import { supabase } from "@/lib/supabase";
import type { RiskWeights } from "@/utils/riskPredictor";
import type { Suggestion } from "@/utils/autocorrect";

export interface ProcessedShipment {
  shipmentId: string;
  duplicate: boolean;
  failureProbability: number;
  riskCategory: string;
  autocorrected: boolean;
  suggestions: Suggestion[] | null;
}

function mapWeightsRow(row: {
  missing_pincode_weight?: number | null;
  invalid_phone_weight?: number | null;
  missing_state_weight?: number | null;
  short_address_weight?: number | null;
  special_char_weight?: number | null;
  bias?: number | null;
}): RiskWeights {
  return {
    missing_pincode_weight: row.missing_pincode_weight ?? 0.25,
    invalid_phone_weight: row.invalid_phone_weight ?? 0.2,
    missing_state_weight: row.missing_state_weight ?? 0.15,
    short_address_weight: row.short_address_weight ?? 0.1,
    special_char_weight: row.special_char_weight ?? 0.05,
    bias: row.bias ?? 0,
  };
}

export async function getRiskWeights(userId: string): Promise<RiskWeights> {
  try {
    const { data, error } = await supabase
      .from("RiskModelWeights")
      .select("*")
      .eq("user_id", userId)
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      if (error) console.error("getRiskWeights error", error);
      return mapWeightsRow({});
    }
    return mapWeightsRow(data);
  } catch (e) {
    console.error("getRiskWeights exception", e);
    return mapWeightsRow({});
  }
}

export async function upsertRiskWeights(
  userId: string,
  weights: Partial<RiskWeights>
): Promise<void> {
  try {
    const { data: existing, error: existingError } = await supabase
      .from("RiskModelWeights")
      .select("id")
      .eq("user_id", userId)
      .limit(1)
      .maybeSingle();
    if (existingError) console.error("upsertRiskWeights lookup error", existingError);

    const row = {
      user_id: userId,
      missing_pincode_weight: weights.missing_pincode_weight,
      invalid_phone_weight: weights.invalid_phone_weight,
      missing_state_weight: weights.missing_state_weight,
      short_address_weight: weights.short_address_weight,
      special_char_weight: weights.special_char_weight,
      bias: weights.bias,
      updated_at: new Date().toISOString(),
    };

    if (existing?.id) {
      const { error } = await supabase.from("RiskModelWeights").update(row).eq("id", existing.id);
      if (error) console.error("upsertRiskWeights update error", error);
    } else {
      const { error } = await supabase.from("RiskModelWeights").insert(row);
      if (error) console.error("upsertRiskWeights insert error", error);
    }
  } catch (e) {
    console.error("upsertRiskWeights exception", e);
  }
}

export async function insertShipment(
  userId: string,
  row: { name: string | null; phone: string | null; address: string | null; city: string | null; state: string | null; pincode: string | null }
): Promise<{ id: string } | null> {
  try {
    const { data, error } = await supabase
      .from("Shipments")
      .insert({
        user_id: userId,
        name: row.name || null,
        phone: row.phone || null,
        address: row.address || null,
        city: row.city || null,
        state: row.state || null,
        pincode: row.pincode || null,
      })
      .select("id")
      .single();

    if (error) {
      console.error("insertShipment error", error);
      return null;
    }
    return data as { id: string };
  } catch (e) {
    console.error("insertShipment exception", e);
    return null;
  }
}

export async function insertAddress(
  shipmentId: string,
  row: {
    failure_probability: number;
    risk_category: string;
    autocorrected: boolean;
    suggestions: Suggestion[] | null;
    optimized_route_order?: number | null;
  }
): Promise<{ id: string } | null> {
  try {
    const { data, error } = await supabase
      .from("Addresses")
      .insert({
        shipment_id: shipmentId,
        failure_probability: row.failure_probability,
        risk_category: row.risk_category,
        autocorrected: row.autocorrected,
        suggestions: (row.suggestions ?? null) as unknown as Record<string, unknown> | null,
        optimized_route_order: row.optimized_route_order ?? null,
      })
      .select("id")
      .single();

    if (error) {
      console.error("insertAddress error", error);
      return null;
    }
    return data as { id: string };
  } catch (e) {
    console.error("insertAddress exception", e);
    return null;
  }
}

export async function updateShipment(
  shipmentId: string,
  row: Partial<{ name: string | null; phone: string | null; address: string | null; city: string | null; state: string | null; pincode: string | null }>
): Promise<boolean> {
  try {
    const { error } = await supabase.from("Shipments").update(row).eq("id", shipmentId);
    if (error) console.error("updateShipment error", error);
    return !error;
  } catch (e) {
    console.error("updateShipment exception", e);
    return false;
  }
}

export async function insertBatchSummary(
  userId: string,
  row: {
    total_shipments: number;
    error_rate: number;
    duplicate_rate: number;
    high_risk_percentage: number;
    paper_saved?: number | null;
  }
): Promise<void> {
  try {
    const { error } = await supabase.from("BatchSummary").insert({
      user_id: userId,
      total_shipments: row.total_shipments,
      error_rate: row.error_rate,
      duplicate_rate: row.duplicate_rate,
      high_risk_percentage: row.high_risk_percentage,
      paper_saved: row.paper_saved ?? null,
    });
    if (error) console.error("insertBatchSummary error", error);
  } catch (e) {
    console.error("insertBatchSummary exception", e);
  }
}

export async function getLastBatchSummaryHighRisk(userId: string): Promise<number | null> {
  try {
    const { data, error } = await supabase
      .from("BatchSummary")
      .select("high_risk_percentage")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) console.error("getLastBatchSummaryHighRisk error", error);
    return data?.high_risk_percentage ?? null;
  } catch (e) {
    console.error("getLastBatchSummaryHighRisk exception", e);
    return null;
  }
}

export interface BatchSummaryRow {
  id: string;
  user_id: string;
  total_shipments: number | null;
  error_rate: number | null;
  duplicate_rate: number | null;
  high_risk_percentage: number | null;
  paper_saved: number | null;
  created_at: string | null;
}

export async function getLastBatchSummaries(userId: string, limit = 3): Promise<BatchSummaryRow[]> {
  try {
    const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.min(20, Math.floor(limit))) : 3;
    const { data, error } = await supabase
      .from("BatchSummary")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(safeLimit);
    if (error) {
      console.error("getLastBatchSummaries error", error);
      return [];
    }
    return (data ?? []) as BatchSummaryRow[];
  } catch (e) {
    console.error("getLastBatchSummaries exception", e);
    return [];
  }
}

export async function updateLatestBatchSummaryPaperSaved(userId: string, paperSaved: number): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from("BatchSummary")
      .select("id")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) {
      console.error("updateLatestBatchSummaryPaperSaved lookup error", error);
      return false;
    }
    const id = data?.id as string | undefined;
    if (!id) return false;
    const value = Number.isFinite(paperSaved) ? Math.max(0, Math.min(100, paperSaved)) : 0;
    const { error: updErr } = await supabase.from("BatchSummary").update({ paper_saved: value }).eq("id", id);
    if (updErr) {
      console.error("updateLatestBatchSummaryPaperSaved update error", updErr);
      return false;
    }
    return true;
  } catch (e) {
    console.error("updateLatestBatchSummaryPaperSaved exception", e);
    return false;
  }
}

export async function getCount(table: "Shipments" | "BatchSummary", userId: string): Promise<number> {
  try {
    const { count, error } = await supabase
      .from(table)
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId);
    if (error) {
      console.error("getCount error", table, error);
      return 0;
    }
    return count ?? 0;
  } catch (e) {
    console.error("getCount exception", table, e);
    return 0;
  }
}

export interface ShipmentWithAddress {
  id: string;
  name: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  created_at: string | null;
  addressRecord: {
    id: string;
    shipment_id: string;
    autocorrected: boolean | null;
    suggestions: unknown;
  } | null;
}

export async function getShipmentsWithAddresses(
  userId: string,
  limit = 200,
): Promise<ShipmentWithAddress[]> {
  try {
    const safeLimit = Math.max(1, Math.min(500, Math.floor(limit)));
    const { data: shipments, error: shipError } = await supabase
      .from("Shipments")
      .select("id,name,phone,address,city,state,pincode,created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(safeLimit);

    if (shipError || !shipments?.length) return [];

    const ids = shipments.map((s: { id: string }) => s.id);
    const { data: addresses, error: addrError } = await supabase
      .from("Addresses")
      .select("id,shipment_id,autocorrected,suggestions")
      .in("shipment_id", ids);

    const addrByShip = new Map<string, (typeof addresses)[0]>();
    if (!addrError && addresses) {
      for (const a of addresses as { shipment_id: string }[]) {
        addrByShip.set(a.shipment_id, a);
      }
    }

    return shipments.map((s: Record<string, unknown>) => ({
      ...s,
      addressRecord: addrByShip.get(s.id as string) ?? null,
    })) as ShipmentWithAddress[];
  } catch (e) {
    console.error("getShipmentsWithAddresses exception", e);
    return [];
  }
}

export async function getShipmentCities(userId: string, limit = 5000): Promise<string[]> {
  try {
    const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.min(5000, Math.floor(limit))) : 5000;
    const { data, error } = await supabase
      .from("Shipments")
      .select("city")
      .eq("user_id", userId)
      .limit(safeLimit);
    if (error) {
      console.error("getShipmentCities error", error);
      return [];
    }
    return (data ?? []).map((r: any) => (r?.city ? String(r.city) : "")).filter(Boolean);
  } catch (e) {
    console.error("getShipmentCities exception", e);
    return [];
  }
}

export async function upsertAddressOptimizedOrders(updates: { id: string; optimized_route_order: number }[]): Promise<boolean> {
  try {
    if (!updates || updates.length === 0) return true;
    // chunk to avoid payload limits
    const chunkSize = 200;
    for (let i = 0; i < updates.length; i += chunkSize) {
      const chunk = updates.slice(i, i + chunkSize).map((u) => ({
        id: u.id,
        optimized_route_order: u.optimized_route_order,
      }));
      const { error } = await supabase.from("Addresses").upsert(chunk, { onConflict: "id" });
      if (error) {
        console.error("upsertAddressOptimizedOrders error", error);
        return false;
      }
    }
    return true;
  } catch (e) {
    console.error("upsertAddressOptimizedOrders exception", e);
    return false;
  }
}
