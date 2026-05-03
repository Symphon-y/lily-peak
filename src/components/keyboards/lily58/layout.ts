export const KEY_U = 38;
export const KEY_GAP = 4;

/** Top-offset (px) per column for the first row, producing the column stagger
 *  the prototype renders. Index 0 = outermost (pinky) column on the left half.
 *  Right half mirrors this — col 0 of the right half (innermost) reads from
 *  index 5, and col 5 (outer pinky) reads from index 0.
 */
export const COL_STAGGER = [9, 3, 0, 0, 3, 9] as const;

export const ROWS_PER_HALF = 4;
export const COLS_PER_HALF = 6;
export const THUMBS_PER_HALF = 4;

export type Side = "L" | "R";

export function gridKey(side: Side, row: number, col: number): string {
  return `${side}${row},${col}`;
}

export function thumbKey(side: Side, idx: number): string {
  return `${side}T,${idx}`;
}

/** Position key for the inner extra key on row 3. The Lily58 has one
 *  additional key per half on the bottom row (right of B on the left half,
 *  left of N on the right half). On the user's board the right-side inner
 *  position is a rotary encoder; both are still represented as positions
 *  in the keymap. */
export function innerKey(side: Side): string {
  return `${side}I`;
}
