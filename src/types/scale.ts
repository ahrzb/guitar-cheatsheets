/** Coordinates of a scale in the hierarchy (`family` → `branch` → `scale`). */
export type ScaleCatalogRef = {
  readonly familyId: string;
  readonly branchId: string;
  readonly scaleId: string;
};

/**
 * Resolved catalog scale: stable identity, UI labels, pitch classes from tonic,
 * and parallel degree symbols (same interval/degree pairing as chord diagram hover mode).
 */
export type Scale = ScaleCatalogRef & {
  /** Encoded `familyId|branchId|scaleId` for combobox values. */
  readonly pickerKey: string;
  readonly label: string;
  readonly groupLabel?: string;
  /** Sorted pitch classes 0…11 from tonic. */
  readonly steps: readonly number[];
  /** Same as `steps` (sorted). */
  readonly intervals: readonly number[];
  /** Degree symbol for each entry in `intervals`. */
  readonly degrees: readonly string[];
  readonly degreeCount: number;
  /**
   * Optional framing tones for the Scales page (not members of `steps`).
   * Same meaning as `defaultContext` on the raw hierarchy entry.
   */
  readonly defaultContext: readonly number[];
};
