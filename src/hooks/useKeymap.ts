import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { Keymap } from "../types/keymap";

export function useKeymap() {
  const [keymap, setKeymap] = useState<Keymap | null>(null);

  useEffect(() => {
    invoke<Keymap>("get_keymap").then(setKeymap);
    const unlistenPromise = listen<Keymap>("keymap-changed", (event) => {
      setKeymap(event.payload);
    });
    return () => {
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, []);

  const save = useCallback(async (next: Keymap) => {
    const saved = await invoke<Keymap>("save_keymap", { keymap: next });
    setKeymap(saved);
    return saved;
  }, []);

  return [keymap, save] as const;
}
