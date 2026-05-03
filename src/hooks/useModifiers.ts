import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

export interface Modifiers {
  shift: boolean;
  ctrl: boolean;
  alt: boolean;
  gui: boolean;
}

const EMPTY: Modifiers = { shift: false, ctrl: false, alt: false, gui: false };

export function useModifiers() {
  const [mods, setMods] = useState<Modifiers>(EMPTY);

  useEffect(() => {
    let cancelled = false;

    invoke<Modifiers>("get_modifiers")
      .then((m) => {
        if (!cancelled) setMods(m);
      })
      .catch(() => {});

    const unlistenPromise = listen<Modifiers>("modifiers-changed", (event) => {
      setMods(event.payload);
    });

    return () => {
      cancelled = true;
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, []);

  return mods;
}
