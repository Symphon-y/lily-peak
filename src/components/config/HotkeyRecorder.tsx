import { useEffect, useState } from "react";
import clsx from "clsx";

interface HotkeyRecorderProps {
  value: string;
  onChange: (next: string) => void;
}

const MOD_LABELS: Record<string, string> = {
  Control: "Ctrl",
  Alt: "Alt",
  AltGraph: "Alt",
  Shift: "Shift",
  Meta: "Gui",
};

function parseValue(value: string): string[] {
  return value
    .split("+")
    .map((s) => s.trim())
    .filter(Boolean);
}

function formatKey(e: KeyboardEvent): string | null {
  if (["Control", "Alt", "Shift", "Meta", "AltGraph"].includes(e.key)) {
    return null;
  }
  if (e.key.length === 1) return e.key.toUpperCase();
  return e.key;
}

export function HotkeyRecorder({ value, onChange }: HotkeyRecorderProps) {
  const [recording, setRecording] = useState(false);
  const parts = parseValue(value);

  useEffect(() => {
    if (!recording) return;

    function onKeyDown(e: KeyboardEvent) {
      e.preventDefault();
      const mods: string[] = [];
      if (e.ctrlKey) mods.push("Ctrl");
      if (e.altKey) mods.push("Alt");
      if (e.shiftKey) mods.push("Shift");
      if (e.metaKey) mods.push("Gui");

      if (e.key === "Escape") {
        setRecording(false);
        return;
      }

      const key = formatKey(e);
      if (!key) return;

      const combo = [...mods, key].join("+");
      onChange(combo);
      setRecording(false);
    }

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [recording, onChange]);

  return (
    <div
      className={clsx(
        "flex items-center gap-2.5 rounded-md border bg-bg-elevated px-3.5 py-3 transition-colors",
        recording ? "border-accent shadow-[0_0_0_2px_var(--color-accent-dim)]" : "border-border-mid",
      )}
    >
      <div className="flex flex-1 gap-1">
        {recording ? (
          <span className="font-mono text-[11px] text-accent">Press your combo… (Esc to cancel)</span>
        ) : parts.length > 0 ? (
          parts.map((p, i) => (
            <kbd
              key={`${p}-${i}`}
              className="rounded border border-border-mid bg-bg-base px-2 py-0.5 font-mono text-[11px] text-text-primary"
            >
              {MOD_LABELS[p] ?? p}
            </kbd>
          ))
        ) : (
          <span className="font-mono text-[11px] text-text-dim">No hotkey set</span>
        )}
      </div>
      <button
        type="button"
        onClick={() => setRecording((r) => !r)}
        className={clsx(
          "rounded border px-2.5 py-1 font-mono text-[10px] tracking-wider transition-colors",
          recording
            ? "border-pressed bg-pressed-dim text-pressed"
            : "border-accent bg-accent-dim text-accent hover:bg-[rgba(61,217,194,0.28)]",
        )}
      >
        {recording ? "■ STOP" : "● REC"}
      </button>
    </div>
  );
}
