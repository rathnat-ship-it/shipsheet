/**
 * Export module types – rendering only.
 * Does NOT validate, parse CSV, or compute analytics.
 */

export interface FromAddress {
  companyName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
}

export interface ToAddress {
  recipientName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
}

export interface LabelPosition {
  x: number;
  y: number;
  width: number;
  height: number;
  pageIndex: number;
}

export interface ExportLayout {
  positions: LabelPosition[];
  blockWidth: number;
  blockHeight: number;
  margin: number;
  labelsPerPage: number;
}
