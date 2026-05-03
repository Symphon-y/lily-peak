import clsx from "clsx";
import type { CSSProperties } from "react";
import type { KeyDef, KeyType } from "../../types/keymap";

interface KeyProps {
  def?: KeyDef;
  pressed?: boolean;
  selected?: boolean;
  onSelect?: () => void;
  style?: CSSProperties;
}

const TYPE_BG: Record<KeyType, string> = {
  alpha: "bg-bg-key",
  num: "bg-bg-key",
  sym: "bg-bg-key",
  mod: "bg-[#17202e]",
  fn: "bg-[#1a1a2e]",
  thumb: "bg-[#16202c]",
};

const TYPE_BORDER: Record<KeyType, string> = {
  alpha: "border-border-key",
  num: "border-border-key",
  sym: "border-border-key",
  mod: "border-accent/15",
  fn: "border-border-key",
  thumb: "border-accent/20",
};

const LABEL_TONE: Record<KeyType, string> = {
  alpha: "text-text-key text-[10px]",
  num: "text-text-key text-[10px]",
  sym: "text-text-key text-[10px]",
  mod: "text-accent text-[8px] tracking-[0.06em]",
  fn: "text-fn text-[8px]",
  thumb: "text-text-key text-[10px]",
};

export function Key({ def, pressed, selected, onSelect, style }: KeyProps) {
  if (!def) {
    return (
      <div
        aria-hidden
        className="rounded-(--radius-key)"
        style={{ width: "var(--key-u)", height: "var(--key-u)", opacity: 0, ...style }}
      />
    );
  }

  const type = def.type ?? "alpha";
  const isClickable = !!onSelect;

  return (
    <div
      data-tip={def.tip}
      title={def.tip}
      onClick={onSelect}
      role={isClickable ? "button" : undefined}
      tabIndex={isClickable ? 0 : undefined}
      className={clsx(
        "group relative flex flex-shrink-0 select-none flex-col items-center justify-center rounded-(--radius-key) border transition-all duration-75",
        pressed ? "bg-pressed-dim border-pressed translate-y-px" : [TYPE_BG[type], TYPE_BORDER[type]],
        isClickable && "cursor-pointer",
        selected && "outline outline-2 outline-accent outline-offset-1",
      )}
      style={{
        width: "var(--key-u)",
        height: "var(--key-u)",
        boxShadow: pressed
          ? "0 1px 0 rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.05), 0 0 10px rgba(255,107,107,0.25)"
          : "0 2px 0 rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06), inset 0 -1px 0 rgba(0,0,0,0.3)",
        ...style,
      }}
    >
      <span
        className={clsx(
          "pointer-events-none text-center font-mono font-medium leading-none",
          pressed ? "text-pressed text-[10px]" : LABEL_TONE[type],
        )}
      >
        {def.label}
      </span>
      {def.sub && (
        <span
          className={clsx(
            "pointer-events-none mt-0.5 text-center font-mono text-[7.5px] font-normal leading-none",
            pressed ? "text-pressed/70" : "text-text-dim",
          )}
        >
          {def.sub}
        </span>
      )}
    </div>
  );
}
