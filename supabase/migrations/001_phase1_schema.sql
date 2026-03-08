-- ShipSheet Phase 1: Core tables and RLS
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor → New query)

-- Shipments
CREATE TABLE IF NOT EXISTS public."Shipments" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text,
  phone text,
  address text,
  city text,
  state text,
  pincode text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public."Shipments" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own Shipments"
  ON public."Shipments"
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Addresses
CREATE TABLE IF NOT EXISTS public."Addresses" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid NOT NULL REFERENCES public."Shipments"(id) ON DELETE CASCADE,
  failure_probability float,
  risk_category text,
  autocorrected boolean DEFAULT false,
  suggestions jsonb,
  optimized_route_order int
);

ALTER TABLE public."Addresses" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage Addresses via Shipments"
  ON public."Addresses"
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public."Shipments" s
      WHERE s.id = shipment_id AND s.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public."Shipments" s
      WHERE s.id = shipment_id AND s.user_id = auth.uid()
    )
  );

-- RiskModelWeights (global or per-user; using user_id for consistency with RLS)
CREATE TABLE IF NOT EXISTS public."RiskModelWeights" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  missing_pincode_weight float,
  invalid_phone_weight float,
  missing_state_weight float,
  short_address_weight float,
  special_char_weight float,
  bias float,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public."RiskModelWeights" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own RiskModelWeights"
  ON public."RiskModelWeights"
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- BatchSummary
CREATE TABLE IF NOT EXISTS public."BatchSummary" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  total_shipments int,
  error_rate float,
  duplicate_rate float,
  high_risk_percentage float,
  paper_saved float,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public."BatchSummary" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own BatchSummary"
  ON public."BatchSummary"
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Optional: indexes for common lookups
CREATE INDEX IF NOT EXISTS idx_shipments_user_id ON public."Shipments"(user_id);
CREATE INDEX IF NOT EXISTS idx_shipments_created_at ON public."Shipments"(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_addresses_shipment_id ON public."Addresses"(shipment_id);
CREATE INDEX IF NOT EXISTS idx_batch_summary_user_id ON public."BatchSummary"(user_id);
