/**
 * Indian states and pincode zone mapping for validation and autocorrection.
 * Pincode first digit zones: 1=Delhi/Punjab, 2=UP/Uttarakhand, 3=Rajasthan/Gujarat, 4=Maharashtra/Goa, 5=AP/Telangana/Karnataka, 6=Tamil Nadu/Kerala, 7=West Bengal/NE, 8=Odisha, 9=North East.
 */

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Delhi",
  "Chandigarh",
  "Jammu and Kashmir",
  "Ladakh",
  "Puducherry",
] as const;

export const STATE_ABBREV: Record<string, string> = {
  "Andhra Pradesh": "AP",
  "Arunachal Pradesh": "AR",
  "Assam": "AS",
  "Bihar": "BR",
  "Chhattisgarh": "CG",
  "Goa": "GA",
  "Gujarat": "GJ",
  "Haryana": "HR",
  "Himachal Pradesh": "HP",
  "Jharkhand": "JH",
  "Karnataka": "KA",
  "Kerala": "KL",
  "Madhya Pradesh": "MP",
  "Maharashtra": "MH",
  "Manipur": "MN",
  "Meghalaya": "ML",
  "Mizoram": "MZ",
  "Nagaland": "NL",
  "Odisha": "OD",
  "Punjab": "PB",
  "Rajasthan": "RJ",
  "Sikkim": "SK",
  "Tamil Nadu": "TN",
  "Telangana": "TS",
  "Tripura": "TR",
  "Uttar Pradesh": "UP",
  "Uttarakhand": "UK",
  "West Bengal": "WB",
  "Delhi": "DL",
  "Chandigarh": "CH",
  "Jammu and Kashmir": "JK",
  "Ladakh": "LA",
  "Puducherry": "PY",
};

/** First digit of pincode -> possible states (simplified). */
export const PINCODE_ZONE_TO_STATES: Record<string, string[]> = {
  "1": ["Delhi", "Punjab", "Haryana", "Himachal Pradesh", "Chandigarh", "Jammu and Kashmir", "Ladakh"],
  "2": ["Uttar Pradesh", "Uttarakhand"],
  "3": ["Rajasthan", "Gujarat", "Dadra and Nagar Haveli", "Daman and Diu"],
  "4": ["Maharashtra", "Goa", "Madhya Pradesh", "Chhattisgarh"],
  "5": ["Andhra Pradesh", "Telangana", "Karnataka"],
  "6": ["Tamil Nadu", "Kerala", "Puducherry"],
  "7": ["West Bengal", "Odisha", "Assam", "Sikkim", "Arunachal Pradesh", "Nagaland", "Manipur", "Mizoram", "Tripura", "Meghalaya"],
  "8": ["Odisha", "West Bengal"],
  "9": ["Uttar Pradesh", "Bihar", "Jharkhand", "Madhya Pradesh"],
};

export function getStateFromPincode(pincode: string): string | null {
  const trimmed = (pincode || "").trim();
  if (!/^[1-9][0-9]{5}$/.test(trimmed)) return null;
  const first = trimmed.charAt(0);
  const states = PINCODE_ZONE_TO_STATES[first];
  return states && states.length > 0 ? states[0] : null;
}

export function isValidIndianState(state: string): boolean {
  const s = (state || "").trim();
  if (!s) return false;
  return INDIAN_STATES.some((st) => st.toLowerCase() === s.toLowerCase());
}
