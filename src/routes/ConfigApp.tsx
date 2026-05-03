import { invoke } from "@tauri-apps/api/core";
import { ConfigShell } from "../components/config/ConfigShell";
import { useConfig } from "../hooks/useConfig";

export default function ConfigApp() {
  const [config, update] = useConfig();

  if (!config) return null;

  return (
    <ConfigShell
      config={config}
      onChange={update}
      onClose={() => invoke("hide_window", { label: "config" })}
    />
  );
}
