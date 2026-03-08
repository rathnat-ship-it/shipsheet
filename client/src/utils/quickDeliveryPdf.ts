import jsPDF from "jspdf";
import type { FromAddress, QuickDeliveryLayoutResult, ToAddress } from "./quickDeliveryTypes";

export async function generateQuickDeliveryPdf(
  from: FromAddress,
  toList: ToAddress[],
  layout: QuickDeliveryLayoutResult,
): Promise<void> {
  const doc = new jsPDF({
    unit: "mm",
    format: "a4",
  });

  const leftMargin = 15;
  const rightMargin = 15;
  const pageWidth = 210;
  const labelCount = layout.labelsPerPage;

  // Typography scale
  const fontScale = labelCount === 1 ? 1.4 : labelCount === 2 ? 1.0 : 0.85;
  const headerSize = Math.round(10 * fontScale);
  const bodySize = Math.round(11 * fontScale);
  const toNameSize = Math.round(14 * fontScale);
  const lineSpacing = 5 * fontScale;

  const fromX = leftMargin + 4;
  const toX = pageWidth - rightMargin;

  // Vertical gap between FROM and TO (courier-style: TO appears lower)
  const fromToGap = lineSpacing * 2.5;

  layout.positions.forEach((pos, index) => {
    const to = toList[index];
    let top = pos.top;
    const height = pos.height;

    if (labelCount === 1) {
      const estimatedContentHeight = lineSpacing * 14 + fromToGap;
      const verticalOffset = Math.max(0, (height - estimatedContentHeight) / 2);
      top = pos.top + verticalOffset;
    }

    let y = top + lineSpacing;

    // FROM block - top left, 5 lines
    doc.setFont("helvetica", "bold");
    doc.setFontSize(headerSize);
    doc.text("FROM:", fromX, y);
    y += lineSpacing;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(bodySize);
    doc.text(from.companyName || "-", fromX, y);
    y += lineSpacing;
    doc.text(from.phone || "-", fromX, y);
    y += lineSpacing;
    doc.text(from.addressLine || "-", fromX, y);
    y += lineSpacing;
    doc.text(from.city || "-", fromX, y);
    y += lineSpacing;
    doc.text(`${from.state || "-"} – ${from.pincode || "-"}`, fromX, y);
    y += fromToGap;

    // TO block - LOWER than FROM, right-aligned
    doc.setFont("helvetica", "bold");
    doc.setFontSize(headerSize);
    doc.text("TO:", toX, y, { align: "right" });
    y += lineSpacing;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(toNameSize);
    doc.text(to.recipientName || "-", toX, y, { align: "right" });
    y += lineSpacing;
    doc.setFontSize(bodySize);
    doc.text(to.phone || "-", toX, y, { align: "right" });
    y += lineSpacing;
    doc.text(to.addressLine || "-", toX, y, { align: "right" });
    y += lineSpacing;
    doc.text(to.city || "-", toX, y, { align: "right" });
    y += lineSpacing;
    doc.text(`${to.state || "-"} – ${to.pincode || "-"}`, toX, y, { align: "right" });
  });

  doc.save(`ShipSheet_Quick_Delivery_${toList.length}_labels.pdf`);
}
