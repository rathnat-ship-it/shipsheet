import type {
  FromAddress,
  QuickDeliveryLabelCount,
  QuickDeliveryValidationError,
  ToAddress,
} from "./quickDeliveryTypes";
import { calculateQuickDeliveryLayout } from "./quickDeliveryLayout";

export interface QuickDeliveryValidationResult {
  ok: boolean;
  errors: QuickDeliveryValidationError[];
}

export function validateQuickDeliveryInput(
  labelCount: QuickDeliveryLabelCount,
  from: FromAddress | null,
  toList: ToAddress[],
): QuickDeliveryValidationResult {
  const errors: QuickDeliveryValidationError[] = [];

  if (!from) {
    errors.push({ field: "from", message: "Sender profile is required." });
  } else {
    if (!from.companyName.trim()) {
      errors.push({ field: "from.companyName", message: "Company name is required." });
    }
    if (!from.phone.trim()) {
      errors.push({ field: "from.phone", message: "Sender phone is required." });
    }
    if (!from.addressLine.trim()) {
      errors.push({ field: "from.addressLine", message: "Sender address is required." });
    }
    if (!from.city.trim()) {
      errors.push({ field: "from.city", message: "Sender city is required." });
    }
    if (!from.state.trim()) {
      errors.push({ field: "from.state", message: "Sender state is required." });
    }
    if (!/^\d{4,6}$/.test(from.pincode.trim())) {
      errors.push({ field: "from.pincode", message: "Sender pincode must be 4–6 digits." });
    }
  }

  if (toList.length !== labelCount) {
    errors.push({
      field: "to",
      message: `Expected ${labelCount} recipient${labelCount > 1 ? "s" : ""}.`,
    });
  }

  toList.forEach((to, index) => {
    if (!to.recipientName.trim()) {
      errors.push({ field: "to.recipientName", index, message: "Recipient name is required." });
    }
    if (!/^\d{10}$/.test(to.phone.replace(/\D/g, ""))) {
      errors.push({
        field: "to.phone",
        index,
        message: "Recipient phone must be 10 digits.",
      });
    }
    if (!to.addressLine.trim()) {
      errors.push({ field: "to.addressLine", index, message: "Address line is required." });
    }
    if (!to.city.trim()) {
      errors.push({ field: "to.city", index, message: "City is required." });
    }
    if (!to.state.trim()) {
      errors.push({ field: "to.state", index, message: "State is required." });
    }
    if (!/^\d{4,6}$/.test(to.pincode.trim())) {
      errors.push({
        field: "to.pincode",
        index,
        message: "Pincode must be 4–6 digits.",
      });
    }
  });

  try {
    const layout = calculateQuickDeliveryLayout(labelCount);
    const assumedLinesPerLabel = 8;
    const approximateLineHeightMm = 10;
    const requiredHeight = assumedLinesPerLabel * approximateLineHeightMm;
    if (requiredHeight > layout.blockHeight) {
      errors.push({
        field: "layout",
        message: "Content does not fit within label block height.",
      });
    }
  } catch (err) {
    errors.push({
      field: "layout",
      message: err instanceof Error ? err.message : "Invalid layout configuration.",
    });
  }

  return { ok: errors.length === 0, errors };
}

