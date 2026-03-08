-- ShipSheet Phase 2: Profiles (FROM address) and Export History
-- Profiles: Company Name, Phone, Address, City, State, Pincode per user
-- ExportHistory: Batch name, template, courier format, labels count, export type, date, status

-- Profiles (sender FROM address - one per user)
CREATE TABLE IF NOT EXISTS public."profiles" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name text,
  phone text,
  address text,
  city text,
  state text,
  pincode text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public."profiles" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own profiles"
  ON public."profiles"
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public."profiles"(user_id);

-- ExportHistory (audit trail for re-download, re-print)
CREATE TABLE IF NOT EXISTS public."ExportHistory" (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  batch_name text,
  template_used text,
  courier_format text,
  labels_count int,
  export_type text NOT NULL, -- 'pdf' | 'excel'
  status text DEFAULT 'completed', -- 'completed' | 'failed'
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public."ExportHistory" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own ExportHistory"
  ON public."ExportHistory"
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_export_history_user_id ON public."ExportHistory"(user_id);
CREATE INDEX IF NOT EXISTS idx_export_history_created_at ON public."ExportHistory"(created_at DESC);
