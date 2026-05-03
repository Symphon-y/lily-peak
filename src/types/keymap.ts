export type KeyType = "alpha" | "mod" | "fn" | "thumb" | "sym" | "num" | "rotary";

export interface KeyDef {
  label: string;
  sub?: string;
  /** Label shown when Shift is held. Falls back to `label` if absent. */
  shifted?: string;
  /** Sub-label shown when Shift is held. Falls back to `sub` if absent. */
  shiftedSub?: string;
  type?: KeyType;
  tip?: string;
}

export interface Layer {
  index: number;
  name: string;
  keys: Record<string, KeyDef>;
}

export interface Keymap {
  id: string;
  name: string;
  layout: string;
  layers: Layer[];
}
