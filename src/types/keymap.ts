export type KeyType = "alpha" | "mod" | "fn" | "thumb" | "sym" | "num";

export interface KeyDef {
  label: string;
  sub?: string;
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
