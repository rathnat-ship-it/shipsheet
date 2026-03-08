/**
 * History module types – export audit.
 */

export interface ExportHistoryEntry {
  id: string;
  batchName: string;
  templateUsed: string;
  courierFormat: string;
  labelsCount: number;
  exportType: "pdf" | "excel" | "docx";
  status: "completed" | "failed";
  createdAt: string;
}
