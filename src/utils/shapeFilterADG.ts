/**
 * Interactive shape filter for A·D·G voicings on Triads page.
 * Grid width = 2 * maxSpread; anchor column = maxSpread - 1 (A / lowest string always selected there).
 */

export type ShapeWithFrets = { frets: unknown[] };

export function shapeGridWidth(maxSpread: number): number {
  const m = Math.max(0, Number(maxSpread) || 0);
  return Math.max(2, 2 * m);
}

/** Column index of the fixed low-A (bass) cell. */
export function shapeGridAnchorCol(maxSpread: number): number {
  const m = Math.max(0, Number(maxSpread) || 0);
  return Math.max(0, m - 1);
}

function fretColOnGrid(fv: unknown, fA: number, anchorCol: number): number | null {
  if (fv === 'x') return null;
  const delta = typeof fv === 'number' ? fv - fA : 0 - fA;
  return anchorCol + delta;
}

/** All played A·D·G notes lie within grid columns [0, width). */
export function chordFitsShapeGridWindow(shape: ShapeWithFrets, anchorCol: number, width: number): boolean {
  const f = shape.frets;
  const fA = f[1];
  if (typeof fA !== 'number' || fA < 0) return false;
  for (const si of [1, 2, 3] as const) {
    const fv = f[si];
    if (fv === 'x') return false;
    const col = fretColOnGrid(fv, fA, anchorCol);
    if (col == null || col < 0 || col >= width) return false;
  }
  return true;
}

export function shapeMatchesShapeGrid(
  shape: ShapeWithFrets,
  selectedCols: [number, number | null, number | null],
  anchorCol: number,
  width: number,
): boolean {
  const dReq = selectedCols[1];
  const gReq = selectedCols[2];
  if (dReq == null && gReq == null) return true;

  if (!chordFitsShapeGridWindow(shape, anchorCol, width)) return false;

  const f = shape.frets;
  const fA = f[1];
  if (typeof fA !== 'number') return false;

  for (const r of [1, 2] as const) {
    const req = selectedCols[r];
    if (req == null) continue;
    const si = r + 1;
    const fv = f[si];
    if (fv === 'x') return false;
    const col = fretColOnGrid(fv, fA, anchorCol);
    if (col !== req) return false;
  }
  return true;
}
