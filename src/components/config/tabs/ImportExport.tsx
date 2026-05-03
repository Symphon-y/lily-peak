import { useState } from "react";
import { open, save } from "@tauri-apps/plugin-dialog";
import { readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";
import { useKeymap } from "../../../hooks/useKeymap";
import type { Keymap } from "../../../types/keymap";

type Format = "native-json" | "qmk-c" | "via-json" | "zmk";

const FORMATS: { value: Format; label: string; available: boolean }[] = [
  { value: "native-json", label: "Native JSON (Lilly Peak)", available: true },
  { value: "qmk-c", label: "QMK keymap.c (coming soon)", available: false },
  { value: "via-json", label: "VIA JSON (coming soon)", available: false },
  { value: "zmk", label: "ZMK keymap (coming soon)", available: false },
];

export function ImportExport() {
  const [keymap, saveKeymap] = useKeymap();
  const [format, setFormat] = useState<Format>("native-json");
  const [status, setStatus] = useState<string | null>(null);

  if (!keymap) return null;

  const handleImport = async () => {
    if (format !== "native-json") {
      setStatus("Only native JSON import is supported in this build.");
      return;
    }
    try {
      const path = await open({
        multiple: false,
        filters: [{ name: "Lilly Peak keymap", extensions: ["json"] }],
      });
      if (!path || typeof path !== "string") return;
      const contents = await readTextFile(path);
      const parsed = JSON.parse(contents) as Keymap;
      if (!parsed?.id || !Array.isArray(parsed.layers)) {
        setStatus("Invalid keymap file (missing id or layers).");
        return;
      }
      await saveKeymap(parsed);
      setStatus(`Imported ${parsed.layers.length} layers from ${path}`);
    } catch (err) {
      setStatus(`Import failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  const handleExport = async () => {
    try {
      const path = await save({
        defaultPath: `${keymap.id}.json`,
        filters: [{ name: "Lilly Peak keymap", extensions: ["json"] }],
      });
      if (!path) return;
      const json = JSON.stringify(keymap, null, 2);
      await writeTextFile(path, json);
      setStatus(`Exported to ${path}`);
    } catch (err) {
      setStatus(`Export failed: ${err instanceof Error ? err.message : String(err)}`);
    }
  };

  return (
    <div>
      <SectionHeading>Import / Export Keymap</SectionHeading>

      <div className="mb-4 inline-flex items-center gap-1.5 rounded-md border border-accent/20 bg-accent-dim px-2.5 py-1.5 font-mono text-[11px] text-accent">
        ◈ Native JSON ships in this build. QMK / VIA / ZMK importers coming.
      </div>

      <div className="mb-4 flex flex-col gap-1.5">
        <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-text-dim">
          Format
        </label>
        <select
          value={format}
          onChange={(e) => setFormat(e.target.value as Format)}
          className="max-w-[260px] appearance-none rounded-md border border-border-mid bg-bg-elevated px-2.5 py-2 font-mono text-xs text-text-primary outline-none focus:border-accent focus:shadow-[0_0_0_2px_var(--color-accent-dim)]"
        >
          {FORMATS.map((f) => (
            <option key={f.value} value={f.value} disabled={!f.available}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      <div className="mb-3 flex flex-col gap-1.5">
        <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-text-dim">
          Current keymap preview
        </label>
        <pre className="max-h-[260px] overflow-auto rounded-md border border-border-subtle bg-bg-base p-3 font-mono text-[11px] leading-relaxed text-text-secondary">
          {JSON.stringify(keymap, null, 2)}
        </pre>
      </div>

      <div className="mb-3 flex gap-2">
        <button
          type="button"
          onClick={handleImport}
          className="rounded-md border border-border-mid bg-transparent px-3.5 py-1.5 font-mono text-[11px] tracking-[0.06em] text-text-secondary transition-colors hover:border-border-mid hover:bg-bg-elevated hover:text-text-primary"
        >
          ↓ Import
        </button>
        <button
          type="button"
          onClick={handleExport}
          className="rounded-md border border-accent bg-accent-dim px-3.5 py-1.5 font-mono text-[11px] tracking-[0.06em] text-accent transition-colors hover:bg-[rgba(61,217,194,0.28)]"
        >
          ↑ Export
        </button>
      </div>

      {status && (
        <p className="mt-2 font-mono text-[11px] text-text-secondary">{status}</p>
      )}
    </div>
  );
}

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-4 border-b border-border-subtle pb-2 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
      {children}
    </h2>
  );
}
