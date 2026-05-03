import { useState } from "react";
import clsx from "clsx";
import type { AppConfig } from "../../types/config";
import { TriggerKey } from "./tabs/TriggerKey";
import { Position } from "./tabs/Position";
import { KeymapEditor } from "./tabs/KeymapEditor";
import { ImportExport } from "./tabs/ImportExport";

interface ConfigShellProps {
  config: AppConfig;
  onChange: (next: AppConfig) => void;
  onClose: () => void;
}

type TabId = "keymap" | "trigger" | "position" | "import";

const TABS: { id: TabId; icon: string; label: string }[] = [
  { id: "keymap", icon: "⌨", label: "Keymap Editor" },
  { id: "trigger", icon: "⚡", label: "Trigger Key" },
  { id: "position", icon: "◫", label: "Overlay Position" },
  { id: "import", icon: "⇅", label: "Import / Export" },
];

export function ConfigShell({ config, onChange, onClose }: ConfigShellProps) {
  const [tab, setTab] = useState<TabId>("trigger");

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-bg-surface">
      <header className="flex items-center gap-2.5 border-b border-border-subtle px-5 py-4">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path
            d="M8 1L9.5 6H14.5L10.5 9L12 14L8 11L4 14L5.5 9L1.5 6H6.5L8 1Z"
            stroke="#3dd9c2"
            strokeWidth="1.2"
            fill="none"
          />
        </svg>
        <h1 className="font-mono text-[13px] font-semibold tracking-[0.05em] text-text-primary">
          Configuration
        </h1>
        <span className="ml-1 text-xs text-text-dim">— Lilly Peak</span>
        <button
          type="button"
          onClick={onClose}
          className="ml-auto flex h-7 w-7 items-center justify-center rounded-md border border-border-subtle text-sm text-text-dim transition-colors hover:border-border-mid hover:bg-bg-elevated hover:text-text-primary"
          aria-label="Close"
        >
          ✕
        </button>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <nav className="flex w-[188px] flex-shrink-0 flex-col gap-0.5 border-r border-border-subtle p-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={clsx(
                "flex items-center gap-2.5 rounded-md border px-2.5 py-2 text-left text-[13px] transition-colors",
                tab === t.id
                  ? "border-accent/20 bg-accent-dim text-accent"
                  : "border-transparent text-text-secondary hover:bg-bg-elevated hover:text-text-primary",
              )}
            >
              <span className="w-4 text-center text-sm">{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </nav>

        <main className="flex-1 overflow-y-auto px-6 py-5">
          {tab === "keymap" && <KeymapEditor />}
          {tab === "trigger" && <TriggerKey config={config} onChange={onChange} />}
          {tab === "position" && <Position config={config} onChange={onChange} />}
          {tab === "import" && <ImportExport />}
        </main>
      </div>
    </div>
  );
}
