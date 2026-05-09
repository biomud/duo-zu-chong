import type { InstaQLEntity } from "@instantdb/react-native";
import { useMemo } from "react";

import type { AppSchema } from "@/instant.schema";
import { daysSinceReset, getGymStatus, type GymStatus } from "@/lib/gymStatus";

export type Gym = InstaQLEntity<AppSchema, "gyms">;

export function useFilteredGyms(
  gyms: Gym[],
  searchQuery: string,
  activeFilters: GymStatus[],
): Gym[] {
  return useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const active = new Set(activeFilters);

    return gyms
      .filter((gym) => {
        if (!active.has(getGymStatus(gym))) return false;
        if (!q) return true;
        return (
          gym.name.toLowerCase().includes(q) ||
          gym.district.toLowerCase().includes(q)
        );
      })
      .sort(
        (a, b) =>
          daysSinceReset(a.lastResetDate) - daysSinceReset(b.lastResetDate),
      );
  }, [gyms, searchQuery, activeFilters]);
}
