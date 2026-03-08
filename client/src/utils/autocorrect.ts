/**
 * Smart address autocorrection: Indian states validation, Levenshtein city correction,
 * pincode-state mismatch detection. Suggestions stored in JSON; autocorrected = false until user accepts.
 */

import { INDIAN_STATES, getStateFromPincode, isValidIndianState } from "./indianData";
import { bestMatch } from "./levenshtein";
import type { ParsedOrder } from "./orderParser";

export interface Suggestion {
  field: string;
  original: string;
  suggested: string;
  reason: string;
}

const CITY_CANDIDATES = [
  "Mumbai", "Delhi", "Bangalore", "Hyderabad", "Chennai", "Kolkata", "Pune", "Ahmedabad",
  "Jaipur", "Surat", "Lucknow", "Kanpur", "Nagpur", "Indore", "Thane", "Bhopal", "Visakhapatnam",
  "Patna", "Vadodara", "Ghaziabad", "Ludhiana", "Agra", "Nashik", "Faridabad", "Meerut",
  "Rajkot", "Varanasi", "Srinagar", "Aurangabad", "Dhanbad", "Amritsar", "Allahabad", "Ranchi",
  "Coimbatore", "Kochi", "Guwahati", "Chandigarh", "Bhubaneswar", "Dehradun", "Shimoga",
];

const MAX_FUZZY_CITIES = 15;

export function suggestCorrections(order: ParsedOrder): Suggestion[] {
  const suggestions: Suggestion[] = [];
  const state = (order.state || "").trim();
  const city = (order.city || "").trim();
  const pincode = (order.pincode || "").trim();

  if (pincode && /^[1-9][0-9]{5}$/.test(pincode)) {
    const expectedState = getStateFromPincode(pincode);
    if (expectedState && state && !state.toLowerCase().includes(expectedState.toLowerCase()) && !isValidIndianState(state)) {
      suggestions.push({
        field: "state",
        original: state,
        suggested: expectedState,
        reason: "Pincode-state mismatch: pincode suggests this state.",
      });
    }
    if (!state && expectedState) {
      suggestions.push({
        field: "state",
        original: "",
        suggested: expectedState,
        reason: "State inferred from pincode.",
      });
    }
  }

  if (state && !isValidIndianState(state)) {
    const match = bestMatch(state, [...INDIAN_STATES], MAX_FUZZY_CITIES);
    if (match) {
      suggestions.push({
        field: "state",
        original: state,
        suggested: match.match,
        reason: "Possible state name correction.",
      });
    }
  }

  if (city && city.length >= 2) {
    const match = bestMatch(city, CITY_CANDIDATES, MAX_FUZZY_CITIES);
    if (match && match.similarity >= 0.6 && match.similarity < 1) {
      suggestions.push({
        field: "city",
        original: city,
        suggested: match.match,
        reason: "Possible city name correction.",
      });
    }
  }

  return suggestions;
}

export function applySuggestion(
  order: ParsedOrder,
  suggestion: Suggestion
): ParsedOrder {
  const next = { ...order };
  if (suggestion.field === "state") next.state = suggestion.suggested;
  if (suggestion.field === "city") next.city = suggestion.suggested;
  return next;
}
