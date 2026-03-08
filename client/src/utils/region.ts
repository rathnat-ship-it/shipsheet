export type Region = "North" | "South" | "East" | "West" | "Central" | "North-East" | "Unknown";

const normalize = (s: string) => (s || "").trim().toLowerCase();

const NORTH = new Set(["delhi", "haryana", "punjab", "uttar pradesh", "uttarakhand", "himachal pradesh", "jammu and kashmir", "ladakh"]);
const SOUTH = new Set(["tamil nadu", "kerala", "karnataka", "andhra pradesh", "telangana", "puducherry"]);
const EAST = new Set(["west bengal", "odisha", "bihar", "jharkhand"]);
const WEST = new Set(["maharashtra", "gujarat", "goa", "rajasthan", "dadra and nagar haveli", "daman and diu"]);
const CENTRAL = new Set(["madhya pradesh", "chhattisgarh"]);
const NORTH_EAST = new Set(["assam", "meghalaya", "manipur", "mizoram", "nagaland", "tripura", "arunachal pradesh", "sikkim"]);

export function deriveRegionFromState(state: string | null | undefined): Region {
  const s = normalize(state || "");
  if (!s) return "Unknown";
  if (NORTH.has(s)) return "North";
  if (SOUTH.has(s)) return "South";
  if (EAST.has(s)) return "East";
  if (WEST.has(s)) return "West";
  if (CENTRAL.has(s)) return "Central";
  if (NORTH_EAST.has(s)) return "North-East";
  return "Unknown";
}

