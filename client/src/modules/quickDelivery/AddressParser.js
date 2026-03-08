import { parseSingleAddress } from "@/modules/quick-delivery";

/**
 * AddressParser.js (Quick Delivery)
 * Returns:
 * { name, phone, address, city, state, pincode }
 */
export function parseAddress(rawText) {
  const parsed = parseSingleAddress(String(rawText ?? ""));
  return {
    name: parsed.recipientName ?? "",
    phone: parsed.phone ?? "",
    address: parsed.addressLine ?? "",
    city: parsed.city ?? "",
    state: parsed.state ?? "",
    pincode: parsed.pincode ?? "",
  };
}

