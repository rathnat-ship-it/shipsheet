export type QuickDeliveryLabelCount = 1 | 2 | 3;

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

export interface QuickDeliveryLayoutPosition {
  top: number;
  height: number;
}

export interface QuickDeliveryLayoutResult {
  pageHeight: number;
  usableHeight: number;
  blockHeight: number;
  spacing: number;
  positions: QuickDeliveryLayoutPosition[];
  labelsPerPage: number;
}

export interface QuickDeliveryValidationError {
  field: string;
  message: string;
  index?: number;
}

