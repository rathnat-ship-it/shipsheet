import { supabase } from "@/lib/supabase";
import { levenshtein, similarity } from "@/utils/levenshtein";
import { getStateFromPincode } from "@/utils/indianData";
import { isValidIndianStateOrUT, INDIAN_STATES_AND_UTS } from "@/pages/user-dashboard/data/indianStatesDictionary";
import { getShipmentsWithAddresses, updateShipment } from "@/services/shipmentService";

export type ShipmentRow = {
  id: string;
  name: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  created_at: string | null;
};

export type AddressRow = {
  id: string;
  shipment_id: string;
  autocorrected: boolean | null;
  suggestions: Record<string, unknown> | null;
};

export type AutocorrectSuggestion = {
  correctedCity: string;
  correctedState: string;
  reason: string;
};

export type AutocorrectionItem = {
  shipment: ShipmentRow;
  address: AddressRow;
  suggestion: AutocorrectSuggestion | null;
};

const normalize = (s: string) => (s || "").trim();
const normalizeLower = (s: string) => normalize(s).toLowerCase();

function bestStateCorrection(stateRaw: string): { corrected: string; reason: string } | null {
  const state = normalize(stateRaw);
  if (!state) return null;
  if (isValidIndianStateOrUT(state)) return null;

  // Limit comparisons for performance
  const candidates = INDIAN_STATES_AND_UTS.slice(0, 36);
  let best: { corrected: string; score: number } | null = null;
  for (const c of candidates) {
    const sim = similarity(state, c);
    if (!best || sim > best.score) best = { corrected: c, score: sim };
  }
  if (!best) return null;
  if (best.score < 0.72) return null;
  return { corrected: best.corrected, reason: "Invalid state spelling; closest match." };
}

async function getCityCandidatesForState(userId: string, state: string): Promise<string[]> {
  const s = normalize(state);
  if (!s) return [];

  // Limit to 400 rows to cap comparisons
  const { data, error } = await supabase
    .from("Shipments")
    .select("city")
    .eq("user_id", userId)
    .eq("state", s)
    .limit(400);

  if (error) return [];
  const set = new Set<string>();
  for (const r of data ?? []) {
    const c = normalize((r as any)?.city ?? "");
    if (c) set.add(c);
    if (set.size >= 120) break; // cap comparisons further
  }
  return Array.from(set);
}

function topCityMatches(
  input: string,
  candidates: string[],
  limit = 120,
): { city: string; distance: number; sim: number }[] {
  const v = normalize(input);
  if (!v) return [];
  const toCheck = candidates.slice(0, limit);
  const scored = toCheck
    .map((c) => ({
      city: c,
      distance: levenshtein(v, c),
      sim: similarity(v, c),
    }))
    .sort((a, b) => a.distance - b.distance || b.sim - a.sim)
    .slice(0, 3);
  return scored;
}

function computeSuggestion(params: {
  state: string;
  city: string;
  pincode: string;
  stateCorrection: { corrected: string; reason: string } | null;
  expectedStateFromPincode: string | null;
  cityCandidates: string[];
}): AutocorrectSuggestion | null {
  const state = normalize(params.state);
  const city = normalize(params.city);
  const pincode = normalize(params.pincode).replace(/\D/g, "").slice(0, 6);

  const expectedState = params.expectedStateFromPincode ? normalize(params.expectedStateFromPincode) : "";

  // Invalid state
  if (params.stateCorrection) {
    return {
      correctedCity: city,
      correctedState: params.stateCorrection.corrected,
      reason: params.stateCorrection.reason,
    };
  }

  // Pincode-state mismatch
  if (pincode && expectedState && state && normalizeLower(state) !== normalizeLower(expectedState)) {
    return {
      correctedCity: city,
      correctedState: expectedState,
      reason: "Pincode-state mismatch: pincode suggests a different state.",
    };
  }

  // City-state mismatch (only compare within same state)
  if (state && isValidIndianStateOrUT(state) && city && params.cityCandidates.length > 0) {
    const matches = topCityMatches(city, params.cityCandidates, 120);
    const best = matches[0];
    if (best && best.sim >= 0.75 && best.sim < 1 && best.distance <= 3) {
      return {
        correctedCity: best.city,
        correctedState: state,
        reason: "City-state mismatch: closest city match found within the same state.",
      };
    }
  }

  return null;
}

export async function loadAutocorrectionItems(userId: string, limit = 100): Promise<AutocorrectionItem[]> {
  const safeLimit = Number.isFinite(limit) ? Math.max(1, Math.min(200, Math.floor(limit))) : 100;

  const rows = await getShipmentsWithAddresses(userId, safeLimit);
  if (rows.length === 0) return [];

  // Preload city candidates per state (cached in-memory per load call)
  const candidatesByState = new Map<string, string[]>();

  const items: AutocorrectionItem[] = [];
  for (const row of rows) {
    const shipment: ShipmentRow = {
      id: row.id,
      name: row.name ?? null,
      phone: row.phone ?? null,
      address: row.address ?? null,
      city: row.city ?? null,
      state: row.state ?? null,
      pincode: row.pincode ?? null,
      created_at: row.created_at ?? null,
    };

    const addressRec = row.addressRecord;
    if (!addressRec?.id) continue;

    const address = addressRec;

    const addr: AddressRow = {
      id: address.id,
      shipment_id: (address as { shipment_id?: string }).shipment_id ?? shipment.id,
      autocorrected: address.autocorrected ?? false,
      suggestions: (address.suggestions ?? null) as Record<string, unknown> | null,
    };

    const state = normalize(shipment.state ?? "");
    const city = normalize(shipment.city ?? "");
    const pincode = normalize(shipment.pincode ?? "");

    const stateCorrection = bestStateCorrection(state);
    const expectedStateFromPincode = pincode ? getStateFromPincode(pincode) : null;

    let cityCandidates: string[] = [];
    const stateForCity = stateCorrection?.corrected ?? state;
    if (stateForCity && isValidIndianStateOrUT(stateForCity)) {
      const key = normalizeLower(stateForCity);
      if (!candidatesByState.has(key)) {
        candidatesByState.set(key, await getCityCandidatesForState(userId, stateForCity));
      }
      cityCandidates = candidatesByState.get(key) ?? [];
    }

    const suggestion = computeSuggestion({
      state,
      city,
      pincode,
      stateCorrection,
      expectedStateFromPincode,
      cityCandidates,
    });

    items.push({ shipment, address: addr, suggestion });
  }

  return items;
}

export async function storeSuggestion(addressId: string, suggestion: AutocorrectSuggestion | null): Promise<boolean> {
  const payload = suggestion
    ? ({
        suggestions: { suggestions: suggestion, autocorrected: false } as unknown as Record<string, unknown>,
        autocorrected: false,
      } satisfies Record<string, unknown>)
    : ({ suggestions: null } satisfies Record<string, unknown>);

  const { error } = await supabase.from("Addresses").update(payload).eq("id", addressId);
  return !error;
}

export async function loadAndPersistAutocorrections(userId: string, limit = 100): Promise<AutocorrectionItem[]> {
  const rows = await loadAutocorrectionItems(userId, limit);
  await Promise.all(rows.map((r) => storeSuggestion(r.address.id, r.suggestion)));
  return rows;
}

export async function acceptSuggestion(params: {
  shipmentId: string;
  addressId: string;
  suggestion: AutocorrectSuggestion;
}): Promise<boolean> {
  const update: Record<string, string | null> = {};
  if (params.suggestion.correctedCity) update.city = params.suggestion.correctedCity;
  if (params.suggestion.correctedState) update.state = params.suggestion.correctedState;

  const okShipment = await updateShipment(params.shipmentId, update);
  if (!okShipment) return false;

  const { error } = await supabase
    .from("Addresses")
    .update({ autocorrected: true, suggestions: null })
    .eq("id", params.addressId);
  return !error;
}

export async function rejectSuggestion(params: { addressId: string }): Promise<boolean> {
  const { error } = await supabase.from("Addresses").update({ suggestions: null, autocorrected: false }).eq("id", params.addressId);
  return !error;
}

