import type { QuickDeliveryLabelCount, QuickDeliveryLayoutResult } from "./quickDeliveryTypes";

const A4_HEIGHT_MM = 297;
const TOP_MARGIN_MM = 20;
const BOTTOM_MARGIN_MM = 20;

export function calculateQuickDeliveryLayout(labelCount: QuickDeliveryLabelCount): QuickDeliveryLayoutResult {
  if (labelCount < 1 || labelCount > 3) {
    throw new Error("Quick Delivery supports 1 to 3 labels per page.");
  }

  const pageHeight = A4_HEIGHT_MM;
  const usableHeight = pageHeight - TOP_MARGIN_MM - BOTTOM_MARGIN_MM;

  // Equal vertical blocks for 1/2/3 labels within a single A4 page.
  // Keep spacing at 0 so each section is an equal division (whitespace is handled by inner padding).
  const spacing = 0;
  const blockHeight = usableHeight / labelCount;

  const positions = Array.from({ length: labelCount }, (_v, index) => {
    const top = TOP_MARGIN_MM + index * blockHeight;
    return {
      top,
      height: blockHeight,
    };
  });

  const last = positions[positions.length - 1];
  const bottomOfLast = last.top + last.height;
  const maxBottom = pageHeight - BOTTOM_MARGIN_MM + 1e-6;
  if (bottomOfLast > maxBottom) {
    throw new Error("Calculated layout exceeds A4 page height.");
  }

  return {
    pageHeight,
    usableHeight,
    blockHeight,
    spacing,
    positions,
    labelsPerPage: labelCount,
  };
}

