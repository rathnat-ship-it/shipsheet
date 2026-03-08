/**
 * Template module types – layout engine only.
 * Does NOT generate files, fetch profile, or validate data.
 */

export type LayoutType =
  | "1_per_sheet"
  | "2_per_sheet"
  | "3_per_sheet"
  | "4_per_sheet"
  | "avery_dynamic";

export type CourierFormatId =
  | "standard"
  | "dtdc"
  | "amazon"
  | "thermal_4x6";

export interface LabelPosition {
  x: number;
  y: number;
  width: number;
  height: number;
  pageIndex: number;
}

export interface TemplateLayoutResult {
  labelsPerPage: number;
  rows: number;
  columns: number;
  blockWidth: number;
  blockHeight: number;
  margin: number;
  positions: LabelPosition[];
  courierFormat: CourierFormatId;
  totalPages: number;
}
