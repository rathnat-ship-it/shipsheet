/**
 * Error detection module types.
 * Pure validation engine. No UI, export, or batch logic.
 */

export interface AddressInput {
  name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

export interface ValidationError {
  field: string;
  message: string;
  index: number;
}

export interface ErrorDetectionResult {
  validAddresses: AddressInput[];
  invalidAddresses: AddressInput[];
  errorReport: ValidationError[];
}
