import { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";

export function useDeviceConnected() {
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const unlistenPromise = listen<boolean>("device-connected", (event) => {
      setConnected(event.payload);
    });
    return () => {
      unlistenPromise.then((unlisten) => unlisten());
    };
  }, []);

  return connected;
}
