import { randomUUID } from "expo-crypto";
import * as SecureStore from "expo-secure-store";

let cachedId: string | null = null;

export async function getDeviceId(): Promise<string> {
  if (cachedId) return cachedId;

  let id = await SecureStore.getItemAsync("deviceId");
  if (!id) {
    id = randomUUID();
    await SecureStore.setItemAsync("deviceId", id);
  }

  cachedId = id;
  return id;
}
