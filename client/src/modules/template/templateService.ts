/**
 * Template module – layout engine.
 * Calculates grid sections, labels per page, overflow pagination.
 * Returns layout structure only. Does NOT generate files, fetch profile, or validate.
 */

import type { TemplateLayoutResult, LayoutType, CourierFormatId } from "./types";

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const DEFAULT_MARGIN_MM = 15;

export function getTemplateLayout(
  layoutType: LayoutType,
  totalLabels: number,
  courierFormat: CourierFormatId = "standard"
): TemplateLayoutResult {
  const margin = DEFAULT_MARGIN_MM;
  const usableWidth = A4_WIDTH_MM - margin * 2;
  const usableHeight = A4_HEIGHT_MM - margin * 2;

  let labelsPerPage: number;
  let rows: number;
  let columns: number;

  switch (layoutType) {
    case "1_per_sheet":
      labelsPerPage = 1;
      rows = 1;
      columns = 1;
      break;
    case "2_per_sheet":
      labelsPerPage = 2;
      rows = 2;
      columns = 1;
      break;
    case "3_per_sheet":
      labelsPerPage = 3;
      rows = 3;
      columns = 1;
      break;
    case "4_per_sheet":
      labelsPerPage = 4;
      rows = 2;
      columns = 2;
      break;
    case "avery_dynamic":
      labelsPerPage = 4;
      rows = 2;
      columns = 2;
      break;
    default:
      labelsPerPage = 1;
      rows = 1;
      columns = 1;
  }

  const blockWidth = usableWidth / columns;
  const blockHeight = usableHeight / rows;

  const positions: TemplateLayoutResult["positions"] = [];
  const totalPages = Math.ceil(totalLabels / labelsPerPage) || 1;

  for (let page = 0; page < totalPages; page++) {
    const labelsOnThisPage = Math.min(
      labelsPerPage,
      totalLabels - page * labelsPerPage
    );
    for (let i = 0; i < labelsOnThisPage; i++) {
      const row = Math.floor(i / columns);
      const col = i % columns;
      positions.push({
        x: margin + col * blockWidth,
        y: margin + row * blockHeight,
        width: blockWidth,
        height: blockHeight,
        pageIndex: page,
      });
    }
  }

  return {
    labelsPerPage,
    rows,
    columns,
    blockWidth,
    blockHeight,
    margin,
    positions,
    courierFormat,
    totalPages,
  };
}
