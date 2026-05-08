import { Ionicons } from "@expo/vector-icons";
import type { InstaQLEntity } from "@instantdb/react-native";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GymBottomSheet } from "@/components/GymBottomSheet";
import type { AppSchema } from "@/instant.schema";
import { db } from "@/lib/db";
import {
  daysSinceReset,
  getGymStatus,
  getStatusColor,
  getStatusLabel,
  type GymStatus,
} from "@/lib/gymStatus";

type Gym = InstaQLEntity<AppSchema, "gyms">;

const ALL_STATUSES: GymStatus[] = ["fresh", "half", "risk"];

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");
  const [activeStatuses, setActiveStatuses] = useState<Set<GymStatus>>(
    new Set(ALL_STATUSES),
  );
  const [view, setView] = useState<"list" | "map">("list");
  const [selectedGym, setSelectedGym] = useState<Gym | null>(null);

  const { isLoading, error, data } = db.useQuery({ gyms: {} });

  const filtered = useMemo(() => {
    const gyms = data?.gyms ?? [];
    const q = search.trim().toLowerCase();
    return gyms
      .filter((gym) => {
        if (!activeStatuses.has(getGymStatus(gym))) return false;
        if (!q) return true;
        return (
          gym.name.toLowerCase().includes(q) ||
          gym.district.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => daysSinceReset(a.lastResetDate) - daysSinceReset(b.lastResetDate));
  }, [data?.gyms, search, activeStatuses]);

  const toggleStatus = (s: GymStatus) => {
    setActiveStatuses((prev) => {
      const next = new Set(prev);
      if (next.has(s)) next.delete(s);
      else next.add(s);
      return next;
    });
  };

  return (
    <View
      className="flex-1 bg-neutral-50"
      style={{ paddingTop: insets.top }}
    >
      <View className="px-4 pt-2 pb-3">
        <Text className="text-3xl font-bold text-neutral-950 mb-3">
          今天去哪家
        </Text>
        <View className="flex-row items-center rounded-xl bg-white px-3 h-11 border border-neutral-200">
          <Ionicons name="search" size={18} color="#737373" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="搜索岩馆"
            placeholderTextColor="#a3a3a3"
            className="flex-1 ml-2 text-base text-neutral-900"
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>
      </View>

      <View className="flex-row items-center px-4 pb-3">
        <View className="flex-row gap-2 flex-1">
          {ALL_STATUSES.map((s) => (
            <StatusChip
              key={s}
              status={s}
              active={activeStatuses.has(s)}
              onPress={() => toggleStatus(s)}
            />
          ))}
        </View>
        <Pressable
          onPress={() => setView((v) => (v === "list" ? "map" : "list"))}
          className="flex-row items-center gap-1 ml-2 h-9 px-3 rounded-full bg-white border border-neutral-200"
        >
          <Ionicons
            name={view === "list" ? "map-outline" : "list-outline"}
            size={16}
            color="#0a0a0a"
          />
          <Text className="text-sm text-neutral-900">
            {view === "list" ? "地图" : "列表"}
          </Text>
        </Pressable>
      </View>

      {view === "map" ? (
        <View className="flex-1 items-center justify-center">
          <Text className="text-neutral-400">地图占位</Text>
        </View>
      ) : isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#737373" />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-red-500 text-center" selectable>
            加载失败：{error.message}
          </Text>
        </View>
      ) : filtered.length === 0 ? (
        <View className="flex-1 items-center justify-center">
          <Text className="text-neutral-400">没有匹配的岩馆</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(g) => g.id}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingBottom: insets.bottom + 24,
            gap: 10,
          }}
          renderItem={({ item }) => (
            <GymCard gym={item} onPress={() => setSelectedGym(item)} />
          )}
        />
      )}
      <GymBottomSheet gym={selectedGym} onClose={() => setSelectedGym(null)} />
    </View>
  );
}

function StatusChip({
  status,
  active,
  onPress,
}: {
  status: GymStatus;
  active: boolean;
  onPress: () => void;
}) {
  const color = getStatusColor(status);
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-1.5 px-3 h-9 rounded-full border"
      style={{
        borderColor: active ? color : "#e5e5e5",
        backgroundColor: active ? color + "1a" : "#ffffff",
      }}
    >
      <View
        className="w-2.5 h-2.5 rounded-full"
        style={{ backgroundColor: active ? color : "#d4d4d4" }}
      />
      <Text
        className="text-sm font-medium"
        style={{ color: active ? color : "#737373" }}
      >
        {getStatusLabel(status)}
      </Text>
    </Pressable>
  );
}

function GymCard({ gym, onPress }: { gym: Gym; onPress: () => void }) {
  const status = getGymStatus(gym);
  const color = getStatusColor(status);
  const days = daysSinceReset(gym.lastResetDate);

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center bg-white rounded-2xl p-4 border border-neutral-100"
      style={{ boxShadow: "0 1px 3px rgba(0, 0, 0, 0.05)" }}
    >
      <View
        className="w-3 h-3 rounded-full mr-3"
        style={{ backgroundColor: color }}
      />
      <View className="flex-1">
        <Text
          className="text-base font-semibold text-neutral-900"
          selectable
        >
          {gym.name}
        </Text>
        <Text className="text-xs text-neutral-500 mt-1" selectable>
          {gym.district} · 距上次换线 {days} 天 · {getStatusLabel(status)}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color="#a3a3a3" />
    </Pressable>
  );
}
