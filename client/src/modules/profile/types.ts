/**
 * Profile module types.
 * Manages: Company Name, Phone, Address, City, State, Pincode.
 * Stored once per user. No knowledge of layout, export, or validation.
 */

export interface UserProfile {
  companyName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
}
