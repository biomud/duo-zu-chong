import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";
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
import { GymMap } from "@/components/GymMap";
import {
  EmptyPanel,
  getDecisionLabel,
  palette,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
} from "@/components/ui";
import { useFilteredGyms, type Gym } from "@/hooks/useFilteredGyms";
import { db } from "@/lib/db";
import {
  daysSinceReset,
  formatDuration,
  getGymStatus,
  getStatusColor,
  getStatusDescription,
  getStatusLabel,
  type GymStatus,
} from "@/lib/gymStatus";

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
  const gyms = data?.gyms ?? [];

  const activeStatusList = useMemo(
    () => ALL_STATUSES.filter((status) => activeStatuses.has(status)),
    [activeStatuses],
  );
  const filtered = useFilteredGyms(gyms, search, activeStatusList);
  const recommendedGym = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const statusRank =
        statusPriority(getGymStatus(a)) - statusPriority(getGymStatus(b));
      if (statusRank !== 0) return statusRank;
      return daysSinceReset(a.lastResetDate) - daysSinceReset(b.lastResetDate);
    })[0];
  }, [filtered]);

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
      className="flex-1"
      style={{ backgroundColor: palette.page, paddingTop: insets.top }}
    >
      <View className="gap-4 px-5 pb-4 pt-3">
        <View className="gap-1">
          <Text className="text-[32px] font-black text-neutral-950" selectable>
            今天去哪磕？
          </Text>
          <Text className="text-sm font-medium text-neutral-500" selectable>
            按换线新鲜度判断 · 上海岩馆
          </Text>
        </View>

        <View
          className="h-12 flex-row items-center rounded-2xl border px-4"
          style={{ backgroundColor: palette.surface, borderColor: palette.line }}
        >
          <Ionicons name="search" size={18} color={palette.muted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="搜索岩馆、区域"
            placeholderTextColor={palette.faint}
            className="ml-2 flex-1 text-base text-neutral-900"
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>

        <View className="flex-row items-center gap-2">
          <View className="flex-row flex-1 gap-2">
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
            className="h-10 flex-row items-center gap-1.5 rounded-full border px-3"
            style={{ backgroundColor: palette.surface, borderColor: palette.line }}
          >
            <Ionicons
              name={view === "list" ? "map-outline" : "list-outline"}
              size={16}
              color={palette.ink}
            />
            <Text className="text-sm font-bold" style={{ color: palette.ink }}>
              {view === "list" ? "地图" : "列表"}
            </Text>
          </Pressable>
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={palette.primary} />
        </View>
      ) : error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-center text-red-500" selectable>
            加载失败：{error.message}
          </Text>
        </View>
      ) : filtered.length === 0 ? (
        <View className="flex-1 px-5 pt-4">
          <EmptyPanel icon="search-outline" text="没有匹配的岩馆" />
        </View>
      ) : view === "map" ? (
        <View className="flex-1 overflow-hidden rounded-t-[28px]">
          <GymMap
            gyms={gyms}
            filter={activeStatusList}
            searchQuery={search}
            onSelectGym={setSelectedGym}
          />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(g) => g.id}
          contentContainerStyle={{
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 28,
            gap: 12,
          }}
          ListHeaderComponent={
            recommendedGym ? (
              <FeaturedGymCard
                gym={recommendedGym}
                onCheckin={() =>
                  router.push(
                    `/checkin/${encodeURIComponent(recommendedGym.id)}` as Href,
                  )
                }
                onDetail={() => setSelectedGym(recommendedGym)}
              />
            ) : null
          }
          ListHeaderComponentStyle={{ marginBottom: 8 }}
          renderItem={({ item }) => (
            <GymCard gym={item} onPress={() => setSelectedGym(item)} />
          )}
        />
      )}
      <GymBottomSheet gym={selectedGym} onClose={() => setSelectedGym(null)} />
    </View>
  );
}

function FeaturedGymCard({
  gym,
  onCheckin,
  onDetail,
}: {
  gym: Gym;
  onCheckin: () => void;
  onDetail: () => void;
}) {
  const status = getGymStatus(gym);
  const color = getStatusColor(status);
  const days = daysSinceReset(gym.lastResetDate);

  return (
    <View
      className="gap-4 rounded-3xl border p-5"
      style={{
        backgroundColor: palette.surface,
        borderColor: palette.line,
        boxShadow: "0 8px 24px rgba(18, 60, 53, 0.08)",
      }}
    >
      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1 gap-2">
          <Text className="text-xs font-black tracking-widest text-neutral-500" selectable>
            今日推荐
          </Text>
          <Text className="text-2xl font-black text-neutral-950" selectable>
            {gym.name}
          </Text>
          <Text className="text-sm leading-5 text-neutral-600" selectable>
            {gym.district} · 距上次换线 {formatDuration(days)}
          </Text>
        </View>
        <StatusBadge status={status} />
      </View>

      <View
        className="rounded-2xl px-4 py-3"
        style={{ backgroundColor: `${color}14` }}
      >
        <Text className="text-base font-black" style={{ color }} selectable>
          {getDecisionLabel(status)}
        </Text>
        <Text className="mt-1 text-sm leading-5 text-neutral-600" selectable>
          {getStatusDescription(status)}
        </Text>
      </View>

      <View className="flex-row gap-3">
        <View className="flex-[1.45]">
          <PrimaryButton
            label="我来磕线了"
            icon="footsteps-outline"
            onPress={onCheckin}
          />
        </View>
        <View className="flex-1">
          <SecondaryButton
            label="先看详情"
            icon="chevron-forward"
            onPress={onDetail}
          />
        </View>
      </View>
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
      className="h-10 flex-row items-center gap-1.5 rounded-full border px-3"
      style={{
        borderColor: active ? `${color}66` : palette.line,
        backgroundColor: active ? `${color}18` : palette.surface,
      }}
    >
      <View
        className="h-2.5 w-2.5 rounded-full"
        style={{ backgroundColor: active ? color : palette.faint }}
      />
      <Text
        className="text-sm font-bold"
        style={{ color: active ? color : palette.muted }}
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
      className="min-h-[86px] flex-row items-center overflow-hidden rounded-2xl border"
      style={{
        backgroundColor: palette.surface,
        borderColor: palette.line,
        boxShadow: "0 1px 3px rgba(18, 60, 53, 0.05)",
      }}
    >
      <View className="self-stretch" style={{ width: 6, backgroundColor: color }} />
      <View className="flex-1 gap-1.5 px-4 py-4">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 gap-1">
            <Text
              className="text-base font-black text-neutral-950"
              selectable
              numberOfLines={1}
            >
              {gym.name}
            </Text>
            <Text className="text-sm text-neutral-500" selectable numberOfLines={1}>
              {gym.district} · {days} 天前换线
            </Text>
          </View>
          <StatusBadge status={status} compact />
        </View>
        <Text className="text-sm font-semibold text-neutral-600" selectable>
          {getDecisionLabel(status)} · {formatDuration(days)}
        </Text>
      </View>
      <View
        className="mr-4 h-8 w-8 items-center justify-center rounded-full"
        style={{ backgroundColor: `${color}12` }}
      >
        <Ionicons name="chevron-forward" size={17} color={color} />
      </View>
    </Pressable>
  );
}

function statusPriority(status: GymStatus): number {
  switch (status) {
    case "fresh":
      return 0;
    case "half":
      return 1;
    case "risk":
      return 2;
  }
}
