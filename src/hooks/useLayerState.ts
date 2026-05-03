import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

export function useLayerState() {
  const [layer, setLayer] = useState(0);

  useEffect(() => {
    invoke<number>("get_active_layer").then(setLayer);
    const unlistenPromise = listen<number>("layer-changed", (event) => {
      setLayer(event.payload);
    });
    return () => {
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, []);

  const setActiveLayer = useCallback((idx: number) => {
    void invoke("set_active_layer", { layer: idx });
  }, []);

  return [layer, setActiveLayer] as const;
}
