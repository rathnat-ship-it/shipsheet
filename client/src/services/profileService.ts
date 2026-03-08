/**
 * Profile service – FROM address.
 * Uses Supabase profiles for Supabase-authenticated users.
 * Export module calls getUserProfile(). Profile module does not know about layout/export/validation.
 */

import { getUserProfile as getSupabaseProfile } from "@/modules/profile";
import type { FromAddress } from "@/utils/quickDeliveryTypes";

/**
 * Fetches FROM address for the current user.
 * Uses Supabase profiles table (works with Supabase auth).
 */
export async function fetchFromAddress(userId: string): Promise<FromAddress> {
  const profile = await getSupabaseProfile(userId);
  if (profile) {
    return {
      companyName: profile.companyName,
      phone: profile.phone,
      addressLine: profile.address,
      city: profile.city,
      state: profile.state,
      pincode: profile.pincode,
    };
  }
  return {
    companyName: "",
    phone: "",
    addressLine: "",
    city: "",
    state: "",
    pincode: "",
  };
}
