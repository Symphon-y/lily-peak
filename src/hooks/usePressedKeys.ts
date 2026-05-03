import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

export function usePressedKeys() {
  const [pressed, setPressed] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let cancelled = false;

    // Seed from backend so the panel is correct even if the rdev listener
    // fired events before this hook subscribed (i.e. on cold start).
    invoke<string[]>("get_pressed_keys")
      .then((positions) => {
        if (!cancelled) setPressed(new Set(positions));
      })
      .catch(() => {
        // Backend may not be ready on the very first tick; the listener below
        // will catch the next event regardless.
      });

    const unlistenPromise = listen<string[]>("keys-changed", (event) => {
      setPressed(new Set(event.payload));
    });

    return () => {
      cancelled = true;
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, []);

  return pressed;
}
