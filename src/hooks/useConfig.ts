import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { AppConfig } from "../types/config";

export function useConfig() {
  const [config, setConfig] = useState<AppConfig | null>(null);

  useEffect(() => {
    invoke<AppConfig>("get_config").then(setConfig);
    const unlistenPromise = listen<AppConfig>("config-changed", (event) => {
      setConfig(event.payload);
    });
    return () => {
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, []);

  const update = useCallback(async (next: AppConfig) => {
    const saved = await invoke<AppConfig>("set_config", { newConfig: next });
    setConfig(saved);
    return saved;
  }, []);

  return [config, update] as const;
}
