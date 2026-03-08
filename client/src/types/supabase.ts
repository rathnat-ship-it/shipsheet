/**
 * Types for Supabase Phase 1/2 tables: Shipments, Addresses, RiskModelWeights, BatchSummary.
 */

export interface ShipmentRow {
  id: string;
  user_id: string;
  name: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  created_at: string;
}

export interface AddressRow {
  id: string;
  shipment_id: string;
  failure_probability: number | null;
  risk_category: string | null;
  autocorrected: boolean;
  suggestions: Record<string, unknown> | null;
  optimized_route_order: number | null;
}

export interface RiskModelWeightsRow {
  id: string;
  user_id: string | null;
  missing_pincode_weight: number | null;
  invalid_phone_weight: number | null;
  missing_state_weight: number | null;
  short_address_weight: number | null;
  special_char_weight: number | null;
  bias: number | null;
  updated_at: string | null;
}

export interface BatchSummaryRow {
  id: string;
  user_id: string;
  total_shipments: number | null;
  error_rate: number | null;
  duplicate_rate: number | null;
  high_risk_percentage: number | null;
  paper_saved: number | null;
  created_at: string;
}

export interface SuggestionItem {
  field: string;
  original: string;
  suggested: string;
  reason: string;
}
