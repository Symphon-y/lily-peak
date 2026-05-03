export type DismissMode = "toggle" | "timeout" | "pinned";
export type StartupMode = "hidden" | "visible" | "restore";
export type PositionAnchor =
  | "top-left"
  | "top-center"
  | "top-right"
  | "mid-left"
  | "center"
  | "mid-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";
export type MonitorChoice = "primary" | "secondary" | "active-window";

export interface PositionConfig {
  anchor: PositionAnchor;
  offsetX: number;
  offsetY: number;
  monitor: MonitorChoice;
  scale: number;
}

export interface AppConfig {
  hotkey: string;
  dismiss: DismissMode;
  dismissTimeoutMs: number;
  startup: StartupMode;
  position: PositionConfig;
  keyboard: string;
  clickThrough: boolean;
  theme: string;
  autostart: boolean;
}
