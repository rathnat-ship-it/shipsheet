/**
 * History module – export audit.
 * Stores: batch name, template, courier format, labels count, export type, date, status.
 * Re-download, re-print, audit tracking.
 */

import { supabase } from "@/lib/supabase";
import type { ExportHistoryEntry } from "./types";

export async function recordExport(
  userId: string,
  params: {
    batchName: string;
    templateUsed: string;
    courierFormat: string;
    labelsCount: number;
    exportType: "pdf" | "excel" | "docx";
    status?: "completed" | "failed";
  }
): Promise<string | null> {
  const { data, error } = await supabase
    .from("ExportHistory")
    .insert({
      user_id: userId,
      batch_name: params.batchName,
      template_used: params.templateUsed,
      courier_format: params.courierFormat,
      labels_count: params.labelsCount,
      export_type: params.exportType,
      status: params.status ?? "completed",
    })
    .select("id")
    .single();

  if (error) {
    console.error("recordExport error", error);
    return null;
  }
  return (data as { id: string })?.id ?? null;
}

export async function getExportHistory(
  userId: string,
  limit = 50
): Promise<ExportHistoryEntry[]> {
  const { data, error } = await supabase
    .from("ExportHistory")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("getExportHistory error", error);
    return [];
  }

  return (data ?? []).map((r: any) => ({
    id: r.id,
    batchName: r.batch_name ?? "",
    templateUsed: r.template_used ?? "",
    courierFormat: r.courier_format ?? "",
    labelsCount: r.labels_count ?? 0,
    exportType: r.export_type ?? "pdf",
    status: r.status ?? "completed",
    createdAt: r.created_at ?? "",
  }));
}
