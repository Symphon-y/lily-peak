import clsx from "clsx";
import type { Layer } from "../../types/keymap";

interface LayerTabsProps {
  layers: Layer[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

export function LayerTabs({ layers, activeIndex, onSelect }: LayerTabsProps) {
  return (
    <div className="flex gap-0.5">
      {layers.map((layer, i) => {
        const isActive = i === activeIndex;
        return (
          <button
            key={layer.index}
            type="button"
            onClick={() => onSelect(i)}
            className={clsx(
              "rounded border px-2.5 py-0.5 font-mono text-[10px] tracking-wider transition-colors",
              isActive
                ? "border-accent bg-accent-dim text-accent"
                : "border-border-subtle bg-transparent text-text-dim hover:border-border-mid hover:text-text-secondary",
            )}
          >
            {layer.name}
          </button>
        );
      })}
    </div>
  );
}
