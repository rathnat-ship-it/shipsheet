/**
 * Order intake parsing: CSV, XLSX, raw text / WhatsApp / Instagram DM format.
 * Detects phone, 6-digit Indian pincode, name, city, state; merges address lines.
 * Never throws; returns incomplete flag when fields are missing.
 */

export interface ParsedOrder {
  name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  incomplete: boolean;
  raw?: string;
}

const INDIAN_PHONE_REGEX = /(\+91[\s-]*)?[6-9]\d{9}\b/g;
const PINCODE_REGEX = /\b([1-9][0-9]{5})\b/g;
const LINE_BREAK = /\r?\n/;

function extractPhones(text: string): string[] {
  const matches = text.match(INDIAN_PHONE_REGEX) || [];
  return [...new Set(matches.map((m) => m.replace(/\D/g, "").slice(-10)))];
}

function extractPincode(text: string): string {
  const m = text.match(PINCODE_REGEX);
  return m ? m[m.length - 1] : "";
}

function firstValidNamePart(line: string): string {
  const trimmed = (line || "").trim();
  const withoutNumbers = trimmed.replace(/^[\d\s\-\.]+/, "").trim();
  const part = withoutNumbers.split(/[\s,]+/)[0];
  return (part || trimmed).slice(0, 100);
}

/**
 * Parse raw text (paste): detect phone, pincode, then treat first line as name, rest as address;
 * try to infer city/state from last lines or near pincode.
 */
export function parseRawText(raw: string): ParsedOrder[] {
  const results: ParsedOrder[] = [];
  if (!raw || typeof raw !== "string") return results;

  try {
    const blocks = raw.split(/\n\s*\n/).filter((b) => b.trim());
    for (const block of blocks) {
      const lines = block.split(LINE_BREAK).map((l) => l.trim()).filter(Boolean);
      if (lines.length === 0) continue;

      const fullText = block;
      const phones = extractPhones(fullText);
      const pincode = extractPincode(fullText);

      const name = firstValidNamePart(lines[0] || "");
      const addressLines = lines.slice(1).filter((l) => !l.match(/^\d{10}$/) && !l.match(/^[1-9][0-9]{5}$/));
      const address = addressLines.join(", ").slice(0, 500);

      let city = "";
      let state = "";
      const lastLine = addressLines[addressLines.length - 1] || "";
      const parts = lastLine.split(/[,]/).map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 2) {
        city = parts[parts.length - 2] || "";
        state = parts[parts.length - 1] || "";
      } else if (parts.length === 1) {
        city = parts[0] || "";
      }

      const incomplete = !name || !phones.length || !pincode;
      results.push({
        name,
        phone: phones[0] || "",
        address,
        city,
        state,
        pincode,
        incomplete,
        raw: block.slice(0, 200),
      });
    }

    if (results.length === 0 && raw.trim()) {
      const phones = extractPhones(raw);
      const pincode = extractPincode(raw);
      const lines = raw.split(LINE_BREAK).map((l) => l.trim()).filter(Boolean);
      const name = firstValidNamePart(lines[0] || "");
      const address = lines.slice(1).join(", ").slice(0, 500);
      results.push({
        name,
        phone: phones[0] || "",
        address,
        city: "",
        state: "",
        pincode,
        incomplete: !name || !phones.length || !pincode,
        raw: raw.slice(0, 200),
      });
    }
  } catch {
    // swallow parse errors
  }
  return results;
}

/**
 * Parse CSV text: header row optional; columns: name, phone, address, city, state, pincode (any case).
 */
export function parseCSV(csvText: string): ParsedOrder[] {
  const results: ParsedOrder[] = [];
  if (!csvText || typeof csvText !== "string") return results;

  try {
    const lines = csvText.split(LINE_BREAK).map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return results;

    const first = lines[0];
    const headerMatch = first.toLowerCase().match(/(name|phone|address|city|state|pincode)/g);
    const hasHeader = headerMatch && headerMatch.length >= 2;
    const start = hasHeader ? 1 : 0;

    // Minimal CSV/TSV parser: supports quoted fields, escaped quotes (""),
    // and ensures separators inside quotes don't split the field.
    const parseRow = (row: string): string[] => {
      const out: string[] = [];
      let current = "";
      let inQuotes = false;
      for (let i = 0; i < row.length; i++) {
        const c = row[i];
        if (c === '"') {
          // Escaped quote inside a quoted field.
          if (inQuotes && row[i + 1] === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (!inQuotes && (c === "," || c === "\t")) {
          out.push(current.trim());
          current = "";
        } else {
          current += c;
        }
      }
      out.push(current.trim());
      return out;
    };

    for (let i = start; i < lines.length; i++) {
      const cells = parseRow(lines[i]);
      const name = (cells[0] ?? "").trim();
      const phone = (cells[1] ?? "").trim().replace(/\D/g, "").slice(-10) || extractPhones(lines[i])[0] || "";
      const address = (cells[2] ?? "").trim();
      const city = (cells[3] ?? "").trim();
      const state = (cells[4] ?? "").trim();
      const pincode = (cells[5] ?? "").trim().replace(/\D/g, "").slice(0, 6) || extractPincode(lines[i]);
      const incomplete = !name || !phone || !pincode;
      results.push({ name, phone, address, city, state, pincode, incomplete });
    }
  } catch {
    // fallback: treat as raw text
    return parseRawText(csvText);
  }
  return results;
}

/**
 * Parse XLSX file (first sheet): first row as header; columns name, phone, address, city, state, pincode.
 */
export async function parseXLSX(file: File): Promise<ParsedOrder[]> {
  const results: ParsedOrder[] = [];
  try {
    const { read, utils } = await import("xlsx");
    const buf = await file.arrayBuffer();
    const wb = read(buf, { type: "array" });
    const firstSheet = wb.SheetNames[0];
    if (!firstSheet) return results;
    const sheet = wb.Sheets[firstSheet];
    const raw = utils.sheet_to_json<string[]>(sheet, { header: 1, defval: "" }) as string[][];
    if (raw.length === 0) return results;

    const firstRow = (raw[0] || []).map((c) => String(c).toLowerCase());
    const col = (key: string) => {
      const i = firstRow.findIndex((h) => (h || "").includes(key));
      return i >= 0 ? i : -1;
    };
    const nameCol = firstRow.some((h) => (h || "").includes("name")) ? col("name") : 0;
    const phoneCol = firstRow.some((h) => (h || "").includes("phone") || (h || "").includes("mobile")) ? (col("phone") >= 0 ? col("phone") : col("mobile")) : 1;
    const addrCol = firstRow.some((h) => (h || "").includes("address")) ? col("address") : 2;
    const cityCol = firstRow.some((h) => (h || "").includes("city")) ? col("city") : 3;
    const stateCol = firstRow.some((h) => (h || "").includes("state")) ? col("state") : 4;
    const pinCol = firstRow.some((h) => (h || "").includes("pincode") || (h || "").includes("pin")) ? (col("pincode") >= 0 ? col("pincode") : col("pin")) : 5;

    const start = firstRow.some((h) => (h || "").includes("name")) ? 1 : 0;
    for (let i = start; i < raw.length; i++) {
      const row = raw[i] || [];
      const cell = (j: number) => (row[j] != null ? String(row[j]).trim() : "");
      let name = nameCol >= 0 ? cell(nameCol) : cell(0);
      let phone = phoneCol >= 0 ? cell(phoneCol).replace(/\D/g, "").slice(-10) : "";
      if (!phone && row.some((c) => String(c).match(/[6-9]\d{9}/))) {
        const m = row.join(" ").match(/[6-9]\d{9}/);
        phone = m ? m[0] : "";
      }
      const address = addrCol >= 0 ? cell(addrCol) : "";
      const city = cityCol >= 0 ? cell(cityCol) : "";
      const state = stateCol >= 0 ? cell(stateCol) : "";
      let pincode = pinCol >= 0 ? cell(pinCol).replace(/\D/g, "").slice(0, 6) : "";
      if (!pincode && row.some((c) => /[1-9][0-9]{5}/.test(String(c)))) {
        const m = row.join(" ").match(PINCODE_REGEX);
        pincode = m ? m[m.length - 1] : "";
      }
      const incomplete = !name || !phone || !pincode;
      results.push({ name, phone, address, city, state, pincode, incomplete });
    }
  } catch {
    // don't crash
  }
  return results;
}

export function isLikelyCSV(file: File): boolean {
  const n = (file.name || "").toLowerCase();
  return n.endsWith(".csv") || file.type === "text/csv";
}

export function isLikelyExcel(file: File): boolean {
  const n = (file.name || "").toLowerCase();
  return n.endsWith(".xlsx") || n.endsWith(".xls") || file.type === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
}
