import { useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { AnimatePresence, motion } from "framer-motion";
import { KeyboardRenderer } from "../components/keyboards/KeyboardRenderer";
import { LayerTabs } from "../components/overlay/LayerTabs";
import { LogoMark } from "../components/overlay/LogoMark";
import { StatusFooter } from "../components/overlay/StatusFooter";
import { useConfig } from "../hooks/useConfig";
import { useDeviceConnected } from "../hooks/useDeviceConnected";
import { useKeymap } from "../hooks/useKeymap";
import { useLayerState } from "../hooks/useLayerState";
import { useModifiers } from "../hooks/useModifiers";
import { usePressedKeys } from "../hooks/usePressedKeys";
import { useVisibility } from "../hooks/useVisibility";

export default function OverlayApp() {
  const [keymap] = useKeymap();
  const [layerIdx, setActiveLayer] = useLayerState();
  const pressed = usePressedKeys();
  const modifiers = useModifiers();
  const visible = useVisibility();
  const connected = useDeviceConnected();
  const [config] = useConfig();

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        void invoke("hide_window", { label: "overlay" });
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!keymap) return null;
  const layer = keymap.layers[layerIdx] ?? keymap.layers[0];

  return (
    <div className="flex h-screen w-screen items-end justify-end">
      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            style={{
              transformOrigin: "bottom right",
              width: "var(--overlay-w)",
              boxShadow:
                "0 0 0 1px rgba(61,217,194,0.06), 0 24px 64px rgba(0,0,0,0.7), 0 2px 8px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.07)",
            }}
            className="flex flex-col rounded-(--radius-panel) border border-border-mid bg-bg-base/90 backdrop-blur-xl"
          >
            <header className="flex items-center gap-3 border-b border-border-subtle px-3.5 py-2.5">
              <span className="text-accent">
                <LogoMark />
              </span>
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-accent">
                {keymap.name}
              </span>
              <div className="ml-auto">
                <LayerTabs layers={keymap.layers} activeIndex={layerIdx} onSelect={setActiveLayer} />
              </div>
              <div className="ml-2 flex gap-1">
                <ActionButton label="⚙" title="Configuration" onClick={() => invoke("show_window", { label: "config" })} />
                <ActionButton label="✕" title="Hide overlay" onClick={() => invoke("hide_window", { label: "overlay" })} />
              </div>
            </header>

            <div className="px-4 py-3.5">
              <KeyboardRenderer
                keyboardId={keymap.id}
                layer={layer}
                pressedKeys={pressed}
                shiftHeld={modifiers.shift}
              />
            </div>

            <StatusFooter layer={layer} connected={connected} hotkey={config?.hotkey} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ActionButton({ label, title, onClick }: { label: string; title: string; onClick: () => void }) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="flex h-[22px] w-[22px] items-center justify-center rounded border border-border-subtle bg-transparent text-xs text-text-dim transition-colors hover:border-border-mid hover:bg-bg-elevated hover:text-text-secondary"
    >
      {label}
    </button>
  );
}
