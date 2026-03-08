import {
  AlignmentType,
  BorderStyle,
  Document,
  HeightRule,
  Packer,
  Paragraph,
  SectionType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from "docx";
import type { FromAddress, QuickDeliveryLayoutResult, ToAddress } from "./quickDeliveryTypes";
import { downloadBlob } from "./courierExportDocDownload";

const NO_BORDER = {
  top: { style: BorderStyle.NONE, size: 0 },
  bottom: { style: BorderStyle.NONE, size: 0 },
  left: { style: BorderStyle.NONE, size: 0 },
  right: { style: BorderStyle.NONE, size: 0 },
};

export async function generateQuickDeliveryDocx(
  from: FromAddress,
  toList: ToAddress[],
  layout: QuickDeliveryLayoutResult,
): Promise<void> {
  const labelCount = layout.labelsPerPage;
  const isSingle = labelCount === 1;
  const fromSize = isSingle ? 24 : 18;
  const toNameSize = isSingle ? 36 : 24;
  const toBodySize = isSingle ? 24 : 18;
  const spacing = isSingle ? { before: 100, after: 80 } : { before: 60, after: 50 };

  const twipsPerMm = 1440 / 25.4;
  const rowHeightTwips = Math.max(1, Math.floor(layout.blockHeight * twipsPerMm));

  // Courier-style: FROM top-left, TO lower on right
  const toBlockSpacing = isSingle ? 280 : 160;
  const rows: TableRow[] = toList.map((to) => {
    const fromParagraphs: Paragraph[] = [
      new Paragraph({
        children: [new TextRun({ text: "FROM:", bold: true, size: fromSize })],
      }),
      new Paragraph({ text: from.companyName || "-", spacing }),
      new Paragraph({ text: from.phone || "-", spacing }),
      new Paragraph({ text: from.addressLine || "-", spacing }),
      new Paragraph({ text: from.city || "-", spacing }),
      new Paragraph({
        text: `${from.state || "-"} – ${from.pincode || "-"}`,
        spacing: { ...spacing, after: toBlockSpacing },
      }),
    ];

    const toParagraphs: Paragraph[] = [
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: isSingle ? 180 : 100, after: spacing.after },
        children: [new TextRun({ text: "TO:", bold: true, size: fromSize })],
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [new TextRun({ text: to.recipientName || "-", bold: true, size: toNameSize })],
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [new TextRun({ text: to.phone || "-", size: toBodySize })],
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [new TextRun({ text: to.addressLine || "-", size: toBodySize })],
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [new TextRun({ text: to.city || "-", size: toBodySize })],
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [
          new TextRun({
            text: `${to.state || "-"} – ${to.pincode || "-"}`,
            size: toBodySize,
          }),
        ],
      }),
    ];

    return new TableRow({
      cantSplit: true,
      height: { value: rowHeightTwips, rule: HeightRule.EXACT },
      children: [
        new TableCell({
          width: { size: 50, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.TOP,
          children: fromParagraphs,
          borders: NO_BORDER,
        }),
        new TableCell({
          width: { size: 50, type: WidthType.PERCENTAGE },
          verticalAlign: VerticalAlign.TOP,
          children: toParagraphs,
          borders: NO_BORDER,
        }),
      ],
    });
  });

  const labelsTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows,
    borders: NO_BORDER,
    layout: TableLayoutType.FIXED,
  });

  const doc = new Document({
    sections: [
      {
        properties: {
          type: SectionType.CONTINUOUS,
          page: {
            margin: {
              top: Math.floor(20 * twipsPerMm),
              bottom: Math.floor(20 * twipsPerMm),
              left: 850,
              right: 850,
            },
          },
        },
        children: [labelsTable],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, `ShipSheet_Quick_Delivery_${toList.length}_labels.docx`);
}
