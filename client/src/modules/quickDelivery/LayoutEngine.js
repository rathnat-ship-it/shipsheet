import { calculateQuickDeliveryLayout } from "@/utils/quickDeliveryLayout";

export function getLayout(layoutType) {
  return calculateQuickDeliveryLayout(layoutType);
}

