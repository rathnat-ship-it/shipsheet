/**
 * Error detection module – pure validation engine.
 * Validates: empty fields, invalid phone, invalid pincode, duplicate addresses, incorrect formatting.
 * Returns validAddresses, invalidAddresses, errorReport.
 * No UI logic. No export. No batch processing.
 */

import type { AddressInput, ErrorDetectionResult, ValidationError } from "./types";

const INDIAN_PHONE_REGEX = /^(\+91[\s-]*)?[6-9]\d{9}$/;
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

function normalizePhone(phone: string): string {
  return (phone || "").trim().replace(/\D/g, "").slice(-10);
}

function normalizePincode(pincode: string): string {
  return (pincode || "").trim().replace(/\D/g, "").slice(0, 6);
}

function duplicateKey(addr: AddressInput): string {
  const p = normalizePhone(addr.phone) || "na";
  const pin = normalizePincode(addr.pincode) || "na";
  const name = (addr.name || "").trim().toLowerCase().slice(0, 40);
  const addrLine = (addr.address || "").trim().toLowerCase().slice(0, 40);
  return `${p}|${pin}|${name}|${addrLine}`;
}

export function detectErrors(addresses: AddressInput[]): ErrorDetectionResult {
  const validAddresses: AddressInput[] = [];
  const invalidAddresses: AddressInput[] = [];
  const errorReport: ValidationError[] = [];
  const seenKeys = new Set<string>();

  for (let i = 0; i < addresses.length; i++) {
    const addr = addresses[i];
    const errors: string[] = [];

    // Empty fields
    if (!(addr.name || "").trim()) errors.push("Name is required");
    if (!(addr.phone || "").trim()) errors.push("Phone is required");
    if (!(addr.pincode || "").trim()) errors.push("Pincode is required");
    if (!(addr.address || "").trim()) errors.push("Address is required");
    if (!(addr.city || "").trim()) errors.push("City is required");
    if (!(addr.state || "").trim()) errors.push("State is required");

    // Invalid phone (10-digit Indian mobile)
    const phoneNorm = normalizePhone(addr.phone);
    if (phoneNorm && !INDIAN_PHONE_REGEX.test(addr.phone.replace(/\s/g, ""))) {
      errors.push("Invalid phone number (must be 10-digit Indian mobile)");
    }
    if (phoneNorm && phoneNorm.length !== 10) {
      errors.push("Phone must be 10 digits");
    }

    // Invalid pincode (6-digit Indian)
    const pinNorm = normalizePincode(addr.pincode);
    if (pinNorm && !PINCODE_REGEX.test(pinNorm)) {
      errors.push("Invalid pincode (must be 6-digit Indian pincode)");
    }

    // Duplicate
    const key = duplicateKey(addr);
    if (seenKeys.has(key)) {
      errors.push("Duplicate address");
    } else {
      seenKeys.add(key);
    }

    // Add to error report
    errors.forEach((msg) => {
      errorReport.push({ field: "address", message: msg, index: i });
    });

    if (errors.length > 0) {
      invalidAddresses.push(addr);
    } else {
      validAddresses.push(addr);
    }
  }

  return {
    validAddresses,
    invalidAddresses,
    errorReport,
  };
}
