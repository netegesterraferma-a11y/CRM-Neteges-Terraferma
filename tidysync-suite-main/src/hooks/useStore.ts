import { useSyncExternalStore } from "react";
import { getData, subscribe, type AppData } from "@/lib/store";

export function useStore(): AppData {
  return useSyncExternalStore(subscribe, getData, getData);
}
