/**
 * Profile service – FROM address management.
 * Fetches/upserts user profile. No layout, export, or validation logic.
 */

import { supabase } from "@/lib/supabase";
import type { UserProfile } from "./types";

export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("company_name, phone, address, city, state, pincode")
    .eq("user_id", userId)
    .maybeSingle();

  if (error || !data) return null;

  return {
    companyName: (data.company_name ?? "").trim(),
    phone: (data.phone ?? "").trim(),
    address: (data.address ?? "").trim(),
    city: (data.city ?? "").trim(),
    state: (data.state ?? "").trim(),
    pincode: (data.pincode ?? "").trim(),
  };
}

export async function upsertUserProfile(
  userId: string,
  profile: Partial<UserProfile>
): Promise<UserProfile | null> {
  const row = {
    user_id: userId,
    company_name: profile.companyName ?? null,
    phone: profile.phone ?? null,
    address: profile.address ?? null,
    city: profile.city ?? null,
    state: profile.state ?? null,
    pincode: profile.pincode ?? null,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("profiles")
    .upsert(row, { onConflict: "user_id" })
    .select("company_name, phone, address, city, state, pincode")
    .single();

  if (error || !data) return null;

  return {
    companyName: (data.company_name ?? "").trim(),
    phone: (data.phone ?? "").trim(),
    address: (data.address ?? "").trim(),
    city: (data.city ?? "").trim(),
    state: (data.state ?? "").trim(),
    pincode: (data.pincode ?? "").trim(),
  };
}
