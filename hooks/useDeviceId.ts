import { useEffect, useState } from "react";

import { getDeviceId } from "@/lib/deviceId";

export function useDeviceId(): string | null {
  const [deviceId, setDeviceId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadDeviceId() {
      const currentDeviceId = await getDeviceId();
      if (active) setDeviceId(currentDeviceId);
    }

    loadDeviceId();
    return () => {
      active = false;
    };
  }, []);

  return deviceId;
}
