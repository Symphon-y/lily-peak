import clsx from "clsx";
import type {
  AppConfig,
  MonitorChoice,
  PositionAnchor,
  PositionConfig,
} from "../../../types/config";

interface PositionProps {
  config: AppConfig;
  onChange: (next: AppConfig) => void;
}

const ANCHORS: { value: PositionAnchor; icon: string; name: string }[] = [
  { value: "top-left", icon: "↖", name: "Top left" },
  { value: "top-center", icon: "↑", name: "Top center" },
  { value: "top-right", icon: "↗", name: "Top right" },
  { value: "mid-left", icon: "←", name: "Middle left" },
  { value: "center", icon: "·", name: "Center" },
  { value: "mid-right", icon: "→", name: "Middle right" },
  { value: "bottom-left", icon: "↙", name: "Bottom left" },
  { value: "bottom-center", icon: "↓", name: "Bottom center" },
  { value: "bottom-right", icon: "↘", name: "Bottom right" },
];

export function Position({ config, onChange }: PositionProps) {
  const setPos = (next: Partial<PositionConfig>) =>
    onChange({ ...config, position: { ...config.position, ...next } });

  return (
    <div>
      <SectionHeading>Overlay Position</SectionHeading>
      <p className="mb-5 text-[13px] leading-relaxed text-text-secondary">
        Choose where the overlay appears on screen. Fine-tune with pixel offsets.
      </p>

      <div className="flex items-start gap-8">
        <div>
          <label className="mb-2.5 block font-mono text-[10px] uppercase tracking-[0.1em] text-text-dim">
            Position Anchor
          </label>
          <div className="grid h-[180px] w-[180px] grid-cols-3 grid-rows-3 gap-2">
            {ANCHORS.map((a) => (
              <button
                key={a.value}
                type="button"
                title={a.name}
                onClick={() => setPos({ anchor: a.value })}
                className={clsx(
                  "flex items-center justify-center rounded-md border bg-bg-elevated text-base transition-colors",
                  config.position.anchor === a.value
                    ? "border-accent bg-accent-dim text-accent"
                    : "border-border-subtle text-text-dim hover:border-border-mid hover:text-text-secondary",
                )}
              >
                {a.icon}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1">
          <div className="grid grid-cols-2 gap-3">
            <FormGroup label="Horizontal Offset (px)">
              <NumberInput
                value={config.position.offsetX}
                onChange={(offsetX) => setPos({ offsetX })}
              />
            </FormGroup>
            <FormGroup label="Vertical Offset (px)">
              <NumberInput
                value={config.position.offsetY}
                onChange={(offsetY) => setPos({ offsetY })}
              />
            </FormGroup>
          </div>

          <FormGroup label="Display Monitor">
            <Select
              value={config.position.monitor}
              onChange={(v) => setPos({ monitor: v as MonitorChoice })}
              options={[
                { value: "primary", label: "Primary monitor" },
                { value: "secondary", label: "Secondary monitor" },
                { value: "active-window", label: "Follow active window (coming soon)" },
              ]}
            />
          </FormGroup>

          <FormGroup label={`Overlay Scale — ${config.position.scale}%`}>
            <input
              type="range"
              min={60}
              max={150}
              value={config.position.scale}
              onChange={(e) => setPos({ scale: Number(e.target.value) })}
              className="w-full accent-accent"
            />
          </FormGroup>
        </div>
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

function FormGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-col gap-1.5">
      <label className="font-mono text-[10px] uppercase tracking-[0.1em] text-text-dim">
        {label}
      </label>
      {children}
    </div>
  );
}

function Select({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="appearance-none rounded-md border border-border-mid bg-bg-elevated px-2.5 py-2 font-mono text-xs text-text-primary outline-none transition-colors focus:border-accent focus:shadow-[0_0_0_2px_var(--color-accent-dim)]"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function NumberInput({
  value,
  onChange,
}: {
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <input
      type="number"
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="appearance-none rounded-md border border-border-mid bg-bg-elevated px-2.5 py-2 font-mono text-xs text-text-primary outline-none transition-colors focus:border-accent focus:shadow-[0_0_0_2px_var(--color-accent-dim)]"
    />
  );
}
