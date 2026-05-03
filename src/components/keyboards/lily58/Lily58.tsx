import { Key } from "../Key";
import type { Layer } from "../../../types/keymap";
import {
  COLS_PER_HALF,
  COL_STAGGER,
  KEY_GAP,
  ROWS_PER_HALF,
  THUMBS_PER_HALF,
  gridKey,
  innerKey,
  thumbKey,
  type Side,
} from "./layout";

interface Lily58Props {
  layer: Layer;
  pressedKeys?: Set<string>;
  shiftHeld?: boolean;
  selectedPosition?: string;
  onSelect?: (position: string) => void;
}

export function Lily58({
  layer,
  pressedKeys,
  shiftHeld,
  selectedPosition,
  onSelect,
}: Lily58Props) {
  return (
    <div className="flex items-start justify-center" style={{ gap: 24 }}>
      <Half
        side="L"
        layer={layer}
        pressedKeys={pressedKeys}
        shiftHeld={shiftHeld}
        selectedPosition={selectedPosition}
        onSelect={onSelect}
      />
      <div className="self-stretch w-px bg-border-subtle mx-0.5 flex-shrink-0" />
      <Half
        side="R"
        layer={layer}
        pressedKeys={pressedKeys}
        shiftHeld={shiftHeld}
        selectedPosition={selectedPosition}
        onSelect={onSelect}
      />
    </div>
  );
}

interface HalfProps extends Omit<Lily58Props, "layer"> {
  side: Side;
  layer: Layer;
}

function Half({ side, layer, pressedKeys, shiftHeld, selectedPosition, onSelect }: HalfProps) {
  const innerPos = innerKey(side);
  const innerDef = layer.keys[innerPos];
  const isLeft = side === "L";

  // Each half is sized to the widest row (row 3 with the inner extra key).
  // Rows 0-2 have only 6 keys, so they need to align to the *outer* edge —
  // left-align on the left half, right-align on the right half — leaving the
  // inner column empty for rows that don't use it. This matches the physical
  // Lily58 where only the bottom row has the inner key.
  const rowJustify = isLeft ? "flex-start" : "flex-end";

  return (
    <div className="flex flex-col" style={{ gap: KEY_GAP }}>
      {Array.from({ length: ROWS_PER_HALF }).map((_, row) => (
        <div
          key={row}
          className="flex items-end"
          style={{ gap: KEY_GAP, justifyContent: rowJustify }}
        >
          {/* Right half: inner extra rendered first → visually leftmost
              (toward the divider) inside the right-aligned content. */}
          {row === ROWS_PER_HALF - 1 && !isLeft && innerDef && (
            <Key
              def={innerDef}
              shiftHeld={shiftHeld}
              pressed={pressedKeys?.has(innerPos)}
              selected={selectedPosition === innerPos}
              onSelect={onSelect ? () => onSelect(innerPos) : undefined}
            />
          )}
          {Array.from({ length: COLS_PER_HALF }).map((_, col) => {
            const pos = gridKey(side, row, col);
            const stagger = row === 0 ? staggerFor(side, col) : 0;
            return (
              <Key
                key={col}
                def={layer.keys[pos]}
                shiftHeld={shiftHeld}
                pressed={pressedKeys?.has(pos)}
                selected={selectedPosition === pos}
                onSelect={onSelect ? () => onSelect(pos) : undefined}
                style={stagger ? { marginTop: stagger } : undefined}
              />
            );
          })}
          {/* Left half: inner extra rendered last → visually rightmost
              (toward the divider) in the left-aligned content. */}
          {row === ROWS_PER_HALF - 1 && isLeft && innerDef && (
            <Key
              def={innerDef}
              shiftHeld={shiftHeld}
              pressed={pressedKeys?.has(innerPos)}
              selected={selectedPosition === innerPos}
              onSelect={onSelect ? () => onSelect(innerPos) : undefined}
            />
          )}
        </div>
      ))}
      <ThumbRow
        side={side}
        layer={layer}
        pressedKeys={pressedKeys}
        selectedPosition={selectedPosition}
        onSelect={onSelect}
      />
    </div>
  );
}

function ThumbRow({ side, layer, pressedKeys, shiftHeld, selectedPosition, onSelect }: HalfProps) {
  const isLeft = side === "L";
  return (
    <div
      className="flex items-end"
      style={{
        gap: KEY_GAP,
        marginTop: 2,
        justifyContent: isLeft ? "flex-end" : "flex-start",
        paddingRight: isLeft ? KEY_GAP : 0,
        paddingLeft: isLeft ? 0 : KEY_GAP,
      }}
    >
      {Array.from({ length: THUMBS_PER_HALF }).map((_, idx) => {
        const pos = thumbKey(side, idx);
        return (
          <Key
            key={idx}
            def={layer.keys[pos]}
            shiftHeld={shiftHeld}
            pressed={pressedKeys?.has(pos)}
            selected={selectedPosition === pos}
            onSelect={onSelect ? () => onSelect(pos) : undefined}
          />
        );
      })}
    </div>
  );
}

function staggerFor(side: Side, col: number): number {
  return side === "L" ? COL_STAGGER[col] : COL_STAGGER[COLS_PER_HALF - 1 - col];
}
