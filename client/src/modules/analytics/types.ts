/**
 * Analytics module types – business intelligence only.
 */

export interface AnalyticsStats {
  totalLabelsGenerated: number;
  totalBatchesCreated: number;
  failedAddressesCount: number;
  mostUsedTemplate: string;
  exportStats: { excel: number; pdf: number };
}
