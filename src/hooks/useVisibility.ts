import { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";

export function useVisibility() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    void getCurrentWindow().isVisible().then(setVisible);

    const unlistenPromise = listen<boolean>("visibility-changed", (event) => {
      setVisible(event.payload);
    });

    return () => {
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, []);

  return visible;
}
