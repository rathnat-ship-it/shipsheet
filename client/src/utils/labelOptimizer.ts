export type LabelsPerPage = 1 | 2 | 3 | 4;

export interface LabelOptimizationResult {
  labelsPerPage: LabelsPerPage;
  totalShipments: number;
  totalPages: number;
  paperSavedPercent: number; // 0..100
  grid: { rows: number; cols: number };
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

export function optimizeLabels(totalShipments: number, labelsPerPage: LabelsPerPage): LabelOptimizationResult {
  const total = Number.isFinite(totalShipments) && totalShipments > 0 ? Math.floor(totalShipments) : 0;
  const lpp = labelsPerPage;
  const totalPages = total === 0 ? 0 : Math.ceil(total / lpp);

  // Baseline: 1 label per page => pages = shipments.
  const baselinePages = total;
  const paperSaved = baselinePages > 0 ? (1 - totalPages / baselinePages) * 100 : 0;

  // Simple grid heuristic
  const grid =
    lpp === 1 ? { rows: 1, cols: 1 } :
    lpp === 2 ? { rows: 2, cols: 1 } :
    lpp === 3 ? { rows: 3, cols: 1 } :
    { rows: 2, cols: 2 };

  return {
    labelsPerPage: lpp,
    totalShipments: total,
    totalPages,
    paperSavedPercent: clamp(Number.isFinite(paperSaved) ? paperSaved : 0, 0, 100),
    grid,
  };
}

