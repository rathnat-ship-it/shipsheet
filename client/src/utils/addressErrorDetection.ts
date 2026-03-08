/**
 * Address error detection for Quick Delivery and Address Intelligence.
 * Detects: missing phone, missing pincode, invalid pincode, missing city, missing state.
 */

export interface AddressError {
  field: string;
  message: string;
  suggestedFix: string;
}

export interface AddressWithErrors {
  recipientName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  errors: AddressError[];
}

const PINCODE_VALID = /^[1-9][0-9]{5}$/;
const PHONE_VALID = /^[6-9]\d{9}$/;

export function detectAddressErrors(addr: {
  recipientName?: string | null;
  phone?: string | null;
  addressLine?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
}): AddressError[] {
  const errors: AddressError[] = [];
  const phone = (addr.phone ?? "").replace(/\D/g, "").trim();
  const pincode = (addr.pincode ?? "").trim().replace(/\D/g, "").slice(0, 6);
  const city = (addr.city ?? "").trim();
  const state = (addr.state ?? "").trim();

  if (!phone || phone.length < 10) {
    errors.push({
      field: "phone",
      message: "Missing phone number",
      suggestedFix: "Add a valid 10-digit Indian mobile number",
    });
  } else if (!PHONE_VALID.test(phone.slice(-10))) {
    errors.push({
      field: "phone",
      message: "Invalid phone number",
      suggestedFix: "Use a 10-digit Indian mobile starting with 6-9",
    });
  }

  if (!pincode) {
    errors.push({
      field: "pincode",
      message: "Missing pincode",
      suggestedFix: "Add valid 6-digit pincode",
    });
  } else if (!PINCODE_VALID.test(pincode) || pincode.length !== 6) {
    errors.push({
      field: "pincode",
      message: "Invalid pincode",
      suggestedFix: "Use a valid 6-digit Indian pincode (e.g. 560001)",
    });
  }

  if (!city) {
    errors.push({
      field: "city",
      message: "Missing city",
      suggestedFix: "Add the city name",
    });
  }

  if (!state) {
    errors.push({
      field: "state",
      message: "Missing state",
      suggestedFix: "Add the state or union territory name",
    });
  }

  return errors;
}

export function formatAddressForDisplay(addr: {
  recipientName?: string | null;
  phone?: string | null;
  addressLine?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
}): string {
  const parts = [
    addr.recipientName,
    addr.phone,
    addr.addressLine,
    [addr.city, addr.state].filter(Boolean).join(", "),
    addr.pincode,
  ].filter(Boolean);
  return parts.join(", ") || "—";
}
