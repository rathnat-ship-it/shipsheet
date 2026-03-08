/**
 * Export module – PDF rendering.
 * Input: clean addresses, FROM profile, layout structure.
 * Output: PDF file. No validation, parsing, or analytics.
 */

import jsPDF from "jspdf";
import type { FromAddress, ToAddress, ExportLayout } from "./types";

export async function generateLabelPdf(
  from: FromAddress,
  toList: ToAddress[],
  layout: ExportLayout
): Promise<Blob> {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const leftMargin = layout.margin ?? 15;
  const width = layout.blockWidth ?? (210 - leftMargin * 2);

  doc.setDrawColor(0);
  doc.setLineWidth(0.4);

  layout.positions.forEach((pos, index) => {
    const to = toList[index];
    if (!to) return;

    const top = pos.y;
    const height = pos.height;

    doc.rect(pos.x, top, width, height);

    const innerLeft = pos.x + 4;
    const innerRight = pos.x + width - 4;

    let y = top + 8;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("FROM:", innerLeft, y);

    doc.setFont("helvetica", "normal");
    y += 5;
    doc.setFontSize(11);
    doc.text(from.companyName || "-", innerLeft, y);
    y += 5;
    doc.setFontSize(10);
    doc.text(from.phone || "-", innerLeft, y);
    y += 5;
    doc.text(from.addressLine || "-", innerLeft, y);
    y += 5;
    doc.text(
      `${from.city || "-"}, ${from.state || "-"} - ${from.pincode || "-"}`,
      innerLeft,
      y
    );

    let toY = top + 8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text("TO:", innerRight, toY, { align: "right" });
    toY += 6;
    doc.setFontSize(14);
    doc.text(to.recipientName || "-", innerRight, toY, { align: "right" });
    toY += 5;
    doc.setFontSize(11);
    doc.text(to.phone || "-", innerRight, toY, { align: "right" });
    toY += 5;
    doc.setFontSize(10);
    doc.text(to.addressLine || "-", innerRight, toY, { align: "right" });
    toY += 5;
    const cityState = `${to.city || "-"}, ${to.state || "-"}`;
    const pincode = to.pincode || "-";
    doc.text(cityState, innerRight, toY, { align: "right" });
    doc.setFont("helvetica", "bold");
    doc.text(`- ${pincode}`, innerRight, toY + 5, { align: "right" });
  });

  return doc.output("blob");
}
