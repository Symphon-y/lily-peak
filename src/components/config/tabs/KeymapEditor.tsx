import { useState } from "react";
import clsx from "clsx";
import { KeyboardRenderer } from "../../keyboards/KeyboardRenderer";
import { useKeymap } from "../../../hooks/useKeymap";
import type { KeyDef, KeyType, Keymap } from "../../../types/keymap";

const TYPE_OPTIONS: { value: KeyType; label: string }[] = [
  { value: "alpha", label: "Alpha" },
  { value: "mod", label: "Modifier" },
  { value: "fn", label: "Function" },
  { value: "thumb", label: "Thumb / Special" },
  { value: "sym", label: "Symbol" },
  { value: "num", label: "Number" },
];

export function KeymapEditor() {
  const [keymap, saveKeymap] = useKeymap();
  const [layerIdx, setLayerIdx] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);

  if (!keymap) {
    return (
      <SectionHeading>Keymap Editor</SectionHeading>
    );
  }

  const layer = keymap.layers[layerIdx] ?? keymap.layers[0];
  const selectedDef = selected ? layer.keys[selected] : undefined;

  const updateKey = (pos: string, next: KeyDef) => {
    const nextKeymap: Keymap = {
      ...keymap,
      layers: keymap.layers.map((l, i) =>
        i === layerIdx ? { ...l, keys: { ...l.keys, [pos]: next } } : l,
      ),
    };
    void saveKeymap(nextKeymap);
  };

  const renameLayer = (name: string) => {
    const nextKeymap: Keymap = {
      ...keymap,
      layers: keymap.layers.map((l, i) => (i === layerIdx ? { ...l, name } : l)),
    };
    void saveKeymap(nextKeymap);
  };

  return (
    <div>
      <SectionHeading>Keymap Editor</SectionHeading>
      <InfoBadge>
        ◈ Click any key on the keyboard to edit its label, type, and description
      </InfoBadge>

      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {keymap.layers.map((l, i) => (
          <button
            key={l.index}
            type="button"
            onClick={() => {
              setLayerIdx(i);
              setSelected(null);
            }}
            className={clsx(
              "rounded-md border px-3 py-1 font-mono text-[11px] tracking-[0.06em] transition-colors",
              i === layerIdx
                ? "border-accent bg-accent-dim text-accent"
                : "border-border-subtle text-text-secondary hover:border-border-mid hover:text-text-primary",
            )}
          >
            {i} — {l.name}
          </button>
        ))}
      </div>

      <div className="mb-4 flex items-center gap-3">
        <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-text-dim">
          Layer name
        </label>
        <input
          value={layer.name}
          onChange={(e) => renameLayer(e.target.value)}
          className="w-48 rounded-md border border-border-mid bg-bg-elevated px-2.5 py-1.5 font-mono text-xs text-text-primary outline-none focus:border-accent focus:shadow-[0_0_0_2px_var(--color-accent-dim)]"
        />
      </div>

      <div className="mb-3 origin-top-left scale-[0.78]">
        <KeyboardRenderer
          keyboardId={keymap.id}
          layer={layer}
          selectedPosition={selected ?? undefined}
          onSelect={setSelected}
        />
      </div>

      <KeyDetail
        position={selected}
        def={selectedDef}
        onChange={(next) => selected && updateKey(selected, next)}
      />
    </div>
  );
}

interface KeyDetailProps {
  position: string | null;
  def: KeyDef | undefined;
  onChange: (next: KeyDef) => void;
}

function KeyDetail({ position, def, onChange }: KeyDetailProps) {
  const safeDef: KeyDef = def ?? { label: "" };
  const disabled = !position;

  return (
    <div className="-mt-12 rounded-md border border-border-mid bg-bg-elevated p-4">
      <h3 className="mb-3 font-mono text-[11px] uppercase tracking-[0.1em] text-text-dim">
        {position ? `Editing — ${position}` : "Select a key to edit"}
      </h3>
      <div className="grid grid-cols-2 gap-3">
        <FormGroup label="Label">
          <Input
            value={safeDef.label}
            disabled={disabled}
            onChange={(label) => onChange({ ...safeDef, label })}
            placeholder="e.g. Q, Shift, Spc"
          />
        </FormGroup>
        <FormGroup label="Sub-label (optional)">
          <Input
            value={safeDef.sub ?? ""}
            disabled={disabled}
            onChange={(v) => onChange({ ...safeDef, sub: v || undefined })}
            placeholder="e.g. ESC under `"
          />
        </FormGroup>
        <FormGroup label="Type">
          <Select
            value={safeDef.type ?? "alpha"}
            disabled={disabled}
            onChange={(v) => onChange({ ...safeDef, type: v as KeyType })}
            options={TYPE_OPTIONS}
          />
        </FormGroup>
        <FormGroup label="Tooltip">
          <Input
            value={safeDef.tip ?? ""}
            disabled={disabled}
            onChange={(v) => onChange({ ...safeDef, tip: v || undefined })}
            placeholder="Shown on hover"
          />
        </FormGroup>
      </div>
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

function InfoBadge({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-4 inline-flex items-center gap-1.5 rounded-md border border-fn/25 bg-fn/10 px-2.5 py-1.5 font-mono text-[11px] text-fn">
      {children}
    </div>
  );
}

function FormGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-text-dim">
        {label}
      </label>
      {children}
    </div>
  );
}

function Input({
  value,
  onChange,
  disabled,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  return (
    <input
      value={value}
      disabled={disabled}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      className="appearance-none rounded-md border border-border-mid bg-bg-base px-2.5 py-2 font-mono text-xs text-text-primary outline-none transition-colors focus:border-accent focus:shadow-[0_0_0_2px_var(--color-accent-dim)] disabled:opacity-40"
    />
  );
}

function Select({
  value,
  onChange,
  options,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  disabled?: boolean;
}) {
  return (
    <select
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className="appearance-none rounded-md border border-border-mid bg-bg-base px-2.5 py-2 font-mono text-xs text-text-primary outline-none transition-colors focus:border-accent focus:shadow-[0_0_0_2px_var(--color-accent-dim)] disabled:opacity-40"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}
