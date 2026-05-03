import type { AppConfig, DismissMode, StartupMode } from "../../../types/config";
import { HotkeyRecorder } from "../HotkeyRecorder";

interface TriggerKeyProps {
  config: AppConfig;
  onChange: (next: AppConfig) => void;
}

export function TriggerKey({ config, onChange }: TriggerKeyProps) {
  return (
    <div>
      <SectionHeading>Trigger Key Binding</SectionHeading>
      <p className="mb-4 text-[13px] leading-relaxed text-text-secondary">
        Set the global hotkey that shows or hides the overlay. Works system-wide,
        even when other apps are in focus.
      </p>

      <FormGroup label="Current Binding">
        <HotkeyRecorder
          value={config.hotkey}
          onChange={(hotkey) => onChange({ ...config, hotkey })}
        />
        <p className="mt-1.5 font-mono text-[11px] text-text-dim">
          Click REC then press your desired key combination
        </p>
      </FormGroup>

      <FormGroup label="Dismiss Behavior">
        <Select
          value={config.dismiss}
          onChange={(v) => onChange({ ...config, dismiss: v as DismissMode })}
          options={[
            { value: "toggle", label: "Toggle on hotkey press" },
            { value: "timeout", label: "Auto-dismiss after timeout" },
            { value: "pinned", label: "Always visible (pinned)" },
          ]}
        />
      </FormGroup>

      <div className="grid grid-cols-2 gap-3">
        <FormGroup label="Auto-dismiss delay (if enabled)">
          <NumberInput
            value={config.dismissTimeoutMs}
            min={500}
            max={30000}
            step={100}
            onChange={(v) => onChange({ ...config, dismissTimeoutMs: v })}
          />
        </FormGroup>
        <FormGroup label="Startup behavior">
          <Select
            value={config.startup}
            onChange={(v) => onChange({ ...config, startup: v as StartupMode })}
            options={[
              { value: "hidden", label: "Hidden" },
              { value: "visible", label: "Visible" },
              { value: "restore", label: "Restore last state" },
            ]}
          />
        </FormGroup>
      </div>

      <FormGroup label="System">
        <label className="flex cursor-pointer items-center gap-2.5 rounded-md border border-border-mid bg-bg-elevated px-3 py-2.5">
          <input
            type="checkbox"
            checked={config.autostart}
            onChange={(e) => onChange({ ...config, autostart: e.target.checked })}
            className="h-4 w-4 accent-accent"
          />
          <span className="font-mono text-[12px] text-text-primary">
            Launch Lilly Peak at system startup
          </span>
        </label>
      </FormGroup>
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
  min,
  max,
  step,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <input
      type="number"
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(e) => onChange(Number(e.target.value))}
      className="appearance-none rounded-md border border-border-mid bg-bg-elevated px-2.5 py-2 font-mono text-xs text-text-primary outline-none transition-colors focus:border-accent focus:shadow-[0_0_0_2px_var(--color-accent-dim)]"
    />
  );
}
