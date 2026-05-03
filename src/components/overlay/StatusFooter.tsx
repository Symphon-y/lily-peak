import type { Layer } from "../../types/keymap";

interface StatusFooterProps {
  layer: Layer;
  hotkey?: string;
  connected?: boolean;
}

export function StatusFooter({ layer, hotkey = "Ctrl+Alt+K", connected = true }: StatusFooterProps) {
  const parts = hotkey.split("+").map((s) => s.trim()).filter(Boolean);
  return (
    <footer className="flex items-center gap-2.5 border-t border-border-subtle px-3.5 py-1.5">
      <span
        className={
          connected
            ? "block h-1.5 w-1.5 rounded-full bg-accent animate-pulse-soft"
            : "block h-1.5 w-1.5 rounded-full bg-text-dim"
        }
        style={connected ? { boxShadow: "0 0 6px var(--color-accent-glow)" } : undefined}
      />
      <span className="font-mono text-[10px] tracking-wider text-text-dim">
        LAYER {layer.index} — {layer.name}
      </span>
      <span className="ml-auto flex items-center gap-1 font-mono text-[10px] text-text-dim">
        {parts.map((k) => (
          <kbd
            key={k}
            className="rounded border border-border-mid bg-bg-elevated px-1.5 py-px font-mono text-[9px] text-text-secondary"
          >
            {k}
          </kbd>
        ))}
        <span className="ml-1 tracking-wide">to toggle</span>
      </span>
    </footer>
  );
}
