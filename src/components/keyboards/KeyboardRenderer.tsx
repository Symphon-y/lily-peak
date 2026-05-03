import type { Layer } from "../../types/keymap";
import { Lily58 } from "./lily58/Lily58";

interface KeyboardRendererProps {
  keyboardId: string;
  layer: Layer;
  pressedKeys?: Set<string>;
  selectedPosition?: string;
  onSelect?: (position: string) => void;
}

export function KeyboardRenderer({
  keyboardId,
  layer,
  pressedKeys,
  selectedPosition,
  onSelect,
}: KeyboardRendererProps) {
  switch (keyboardId) {
    case "lily58":
      return (
        <Lily58
          layer={layer}
          pressedKeys={pressedKeys}
          selectedPosition={selectedPosition}
          onSelect={onSelect}
        />
      );
    default:
      return (
        <div className="font-mono text-xs text-text-dim">
          No renderer for keyboard "{keyboardId}".
        </div>
      );
  }
}
