/**
 * Quick Delivery module – address parsing.
 * Parses freeform WhatsApp/Instagram DM format and key-value format.
 * Single-address parsing: treats entire input as one address (no auto-splitting).
 */

export interface ParsedQuickDelivery {
  recipientName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
}

const PHONE_REGEX = /[6-9]\d{9}\b/g;
const PINCODE_REGEX = /\b([1-9][0-9]{5})\b/g;
const LAST_LINE_PATTERN = /^(.+?),\s*(.+?)\s*[-–—]\s*(\d{6})\s*$/; // City, State - Pincode
const LAST_LINE_ALT = /^(.+?),\s*(.+?)\s+(\d{6})\s*$/; // City, State Pincode

const KEY_PATTERNS: Record<string, RegExp> = {
  name: /^(?:name|recipient|consignee)\s*:?\s*/i,
  phone: /^(?:phone|mobile|contact)\s*:?\s*/i,
  address: /^(?:address(?:\s*line\s*1)?|addr|street)\s*:?\s*/i,
  city: /^city\s*:?\s*/i,
  state: /^state\s*:?\s*/i,
  pincode: /^(?:pincode|pin\s*code|pin)\s*:?\s*/i,
};

function matchKey(line: string, key: string): string | null {
  const pattern = KEY_PATTERNS[key as keyof typeof KEY_PATTERNS];
  if (!pattern) return null;
  const m = line.match(pattern);
  if (!m) return null;
  return line.replace(pattern, "").trim() || null;
}

function extractPhone(text: string): string {
  const matches = text.match(PHONE_REGEX);
  return matches?.[0]?.replace(/\D/g, "").slice(-10) ?? "";
}

function extractPincode(text: string): string {
  const m = text.match(PINCODE_REGEX);
  return m?.[m.length - 1] ?? "";
}

function isPhoneLine(line: string): boolean {
  return /^[6-9]\d{9}$/.test(line.replace(/\D/g, "")) && line.replace(/\D/g, "").length === 10;
}

function isPincodeOnly(line: string): boolean {
  return /^[1-9][0-9]{5}$/.test(line.trim());
}

/**
 * Parse a single address from freeform text (WhatsApp/Instagram format).
 * Handles:
 *   Jayam
 *   9944539825
 *   20/2 Periyar Street
 *   Select, Tamil Nadu - 625018
 *
 * Also supports key-value format:
 *   Name: Karthik Raj
 *   Address Line 1: 45 Brigade Road
 *   City: Bengaluru
 *   State: Karnataka
 *   PIN Code: 560001
 *   Phone: 9345678901
 */
export function parseSingleAddress(raw: string): ParsedQuickDelivery {
  const empty: ParsedQuickDelivery = {
    recipientName: "",
    phone: "",
    addressLine: "",
    city: "",
    state: "",
    pincode: "",
  };

  if (!raw || typeof raw !== "string") return empty;
  const text = raw.trim();
  if (!text) return empty;

  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length === 0) return empty;

  // Try key-value format first
  const hasKeyValue = lines.some(
    (l) =>
      /^(?:name|phone|address|city|state|pincode|pin)\s*:/i.test(l) ||
      /^(?:recipient|mobile|contact|addr)\s*:/i.test(l)
  );

  if (hasKeyValue) {
    const recipientName =
      lines.map((l) => matchKey(l, "name")).find(Boolean) ||
      lines[0].replace(/^(?:name|recipient)\s*:?\s*/i, "").trim() ||
      lines[0];
    const phone =
      lines.map((l) => matchKey(l, "phone")).find(Boolean) ||
      extractPhone(text);
    const addressLine =
      lines.map((l) => matchKey(l, "address")).find(Boolean) ||
      lines
        .filter(
          (l) =>
            !/^(?:city|state|pincode|pin|phone|mobile)\s*:/i.test(l) &&
            !isPincodeOnly(l) &&
            !isPhoneLine(l)
        )
        .slice(1)
        .join(", ") ||
      "";
    const city = lines.map((l) => matchKey(l, "city")).find(Boolean) ?? "";
    const state = lines.map((l) => matchKey(l, "state")).find(Boolean) ?? "";
    const pincode =
      lines.map((l) => matchKey(l, "pincode")).find(Boolean) ||
      extractPincode(text);

    return {
      recipientName: recipientName.slice(0, 100),
      phone,
      addressLine: addressLine.slice(0, 500),
      city,
      state,
      pincode,
    };
  }

  // Freeform: Name, Phone, Address lines, City State - Pincode
  const phone = extractPhone(text);
  const pincode = extractPincode(text);

  let city = "";
  let state = "";
  let addressLines: string[] = [];
  let name = "";

  const lastLine = lines[lines.length - 1];
  const lastLineMatch =
    lastLine.match(LAST_LINE_PATTERN) || lastLine.match(LAST_LINE_ALT);
  if (lastLineMatch) {
    city = (lastLineMatch[1] ?? "").trim();
    state = (lastLineMatch[2] ?? "").trim();
    addressLines = lines.slice(1, -1).filter((l) => !isPhoneLine(l) && !isPincodeOnly(l));
    name = lines[0] && !isPhoneLine(lines[0]) ? lines[0] : "";
  } else {
    addressLines = lines.slice(1).filter((l) => !isPhoneLine(l) && !isPincodeOnly(l));
    name = lines[0] && !isPhoneLine(lines[0]) ? lines[0] : "";
    if (lastLine) {
      const p = extractPincode(lastLine);
      if (p) {
        const withoutPincode = lastLine.replace(PINCODE_REGEX, "").trim().replace(/,\s*$/, "");
        const parts = withoutPincode.split(/,\s*(.+)$/);
        if (parts.length >= 2) {
          city = parts[0]?.trim() ?? "";
          state = parts[1]?.trim() ?? "";
        }
      }
    }
  }

  const finalPincode = (lastLineMatch?.[3] as string | undefined) ?? pincode ?? extractPincode(text);
  const addressLine = addressLines.join(", ");

  return {
    recipientName: name.slice(0, 100),
    phone,
    addressLine: addressLine.slice(0, 500),
    city,
    state,
    pincode: finalPincode,
  };
}

/**
 * Parse raw paste - for backward compatibility.
 * When parsing multiple blocks (double-newline separated), use parseSingleAddress per block.
 * Prefer parseSingleAddress for single-address parsing to avoid spurious splits.
 */
export function parseQuickDeliveryPaste(raw: string): ParsedQuickDelivery[] {
  if (!raw || typeof raw !== "string") return [];

  const blocks = raw.split(/\n\s*\n/).filter((b) => b.trim());
  const toParse = blocks.length > 0 ? blocks : [raw.trim()].filter(Boolean);

  return toParse.map((block) => parseSingleAddress(block));
}
