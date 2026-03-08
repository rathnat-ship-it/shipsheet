/**
 * Export module – Excel rendering (courier formats).
 * Input: clean addresses. Output: Excel blob.
 * No validation, parsing, or analytics. Rendering only.
 */

import type { CourierId } from "@/config/courierFormats";
import { COURIER_FORMATS } from "@/config/courierFormats";

export interface ExcelRowSource {
  name?: string | null;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  riskCategory?: string | null;
  failureProbability?: number | null;
}

function safeString(v: unknown, max = 500): string {
  const s = v == null ? "" : String(v);
  return s.length > max ? s.slice(0, max) : s;
}

export async function generateExcelBlob(
  courier: CourierId,
  rows: ExcelRowSource[]
): Promise<Blob> {
  const fmt = COURIER_FORMATS[courier];
  const { utils, write } = await import("xlsx");

  const header = fmt.columnOrder;
  const aoa: string[][] = [header];

  for (const r of rows) {
    const base = {
      name: safeString(r.name, 100),
      phone: safeString(r.phone, 20).replace(/\D/g, "").slice(-10),
      address: safeString(r.address, 500),
      city: safeString(r.city, 100),
      state: safeString(r.state, 100),
      pincode: safeString(r.pincode, 10).replace(/\D/g, "").slice(0, 6),
      risk_category: safeString(r.riskCategory, 20) || "low",
      failure_probability: Number.isFinite(r.failureProbability)
        ? String(r.failureProbability)
        : "0",
    } as const;

    const rowOut: string[] = header.map((col) => {
      const mapping = fmt.fieldMapping[col];
      if (!mapping) return "";
      if (typeof mapping === "function") return safeString(mapping(base as any));
      return safeString((base as any)[mapping]);
    });
    aoa.push(rowOut);
  }

  const ws = utils.aoa_to_sheet(aoa);
  const wb = utils.book_new();
  utils.book_append_sheet(wb, ws, fmt.label);

  const out = write(wb, { type: "array", bookType: "xlsx" }) as ArrayBuffer;
  return new Blob([out], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
