import { Ionicons } from "@expo/vector-icons";
import type { InstaQLEntity } from "@instantdb/react-native";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GymBottomSheet } from "@/components/GymBottomSheet";
import type { AppSchema } from "@/instant.schema";
import { db } from "@/lib/db";
import { getDeviceId } from "@/lib/deviceId";
import {
  getGymStatus,
  getStatusColor,
  relativeTime,
} from "@/lib/gymStatus";
import {
  distanceMeters,
  getUserLocation,
  type UserLocation,
} from "@/lib/location";

type Gym = InstaQLEntity<AppSchema, "gyms">;
type Checkin = InstaQLEntity<AppSchema, "checkins">;
type LocationState = "loading" | "ready" | "failed";
type Feel = "hard" | "normal" | "soft";

export default function CheckinScreen() {
  const insets = useSafeAreaInsets();
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [locationState, setLocationState] =
    useState<LocationState>("loading");
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [selectedGym, setSelectedGym] = useState<Gym | null>(null);

  const gymsResult = db.useQuery({ gyms: {} });
  const checkinsResult = db.useQuery({
    checkins: {
      $: {
        where: { deviceId: deviceId ?? "__loading_device__" },
        order: { createdAt: "desc" },
      },
    },
  });

  useEffect(() => {
    let active = true;

    async function loadLocation() {
      setLocationState("loading");
      const location = await getUserLocation();
      if (!active) return;
      setUserLocation(location);
      setLocationState(location ? "ready" : "failed");
    }

    loadLocation();
    return () => {
      active = false;
    };
  }, []);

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

  const gyms = gymsResult.data?.gyms ?? [];
  const nearbyGyms = useMemo(() => {
    if (!userLocation) {
      return [...gyms]
        .sort((a, b) => a.name.localeCompare(b.name, "zh-Hans"))
        .map((gym) => ({ gym, distance: null }));
    }

    return gyms
      .map((gym) => ({
        gym,
        distance: distanceMeters(userLocation, gym),
      }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 5);
  }, [gyms, userLocation]);

  const gymsById = useMemo(() => {
    const map = new Map<string, Gym>();
    gyms.forEach((gym) => map.set(gym.id, gym));
    return map;
  }, [gyms]);

  const checkins = checkinsResult.data?.checkins ?? [];

  return (
    <View
      className="flex-1 bg-neutral-50"
      style={{ paddingTop: insets.top }}
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingTop: 8,
          paddingBottom: insets.bottom + 28,
          gap: 18,
        }}
      >
        <Text className="text-3xl font-bold text-neutral-950">打卡</Text>

        <View className="gap-3">
          <SectionHeader title="附近岩馆" />
          {locationState === "failed" ? (
            <View className="flex-row items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
              <Ionicons name="alert-circle-outline" size={18} color="#b45309" />
              <Text className="flex-1 text-sm text-amber-800" selectable>
                无法获取位置，按名称排序
              </Text>
            </View>
          ) : null}

          <View className="overflow-hidden rounded-3xl border border-neutral-100 bg-white">
            {gymsResult.isLoading || locationState === "loading" ? (
              <EmptyState
                icon="navigate-circle-outline"
                text="正在获取附近岩馆..."
                loading
              />
            ) : gymsResult.error ? (
              <EmptyState
                icon="alert-circle-outline"
                text={`加载失败：${gymsResult.error.message}`}
              />
            ) : nearbyGyms.length === 0 ? (
              <EmptyState icon="business-outline" text="暂无岩馆数据" />
            ) : (
              nearbyGyms.map((item, index) => (
                <NearbyGymRow
                  key={item.gym.id}
                  gym={item.gym}
                  distance={item.distance}
                  isLast={index === nearbyGyms.length - 1}
                  onPress={() => setSelectedGym(item.gym)}
                />
              ))
            )}
          </View>
        </View>

        <View className="gap-3">
          <SectionHeader title="历史记录" />
          <View className="overflow-hidden rounded-3xl border border-neutral-100 bg-white">
            {!deviceId || checkinsResult.isLoading ? (
              <EmptyState
                icon="time-outline"
                text="正在加载打卡记录..."
                loading
              />
            ) : checkinsResult.error ? (
              <EmptyState
                icon="alert-circle-outline"
                text={`加载失败：${checkinsResult.error.message}`}
              />
            ) : checkins.length === 0 ? (
              <EmptyState icon="footsteps-outline" text="还没有打卡记录" />
            ) : (
              checkins.map((checkin, index) => (
                <HistoryRow
                  key={checkin.id}
                  checkin={checkin}
                  gymName={gymsById.get(checkin.gymId)?.name ?? "未知岩馆"}
                  isLast={index === checkins.length - 1}
                />
              ))
            )}
          </View>
        </View>
      </ScrollView>

      <GymBottomSheet gym={selectedGym} onClose={() => setSelectedGym(null)} />
    </View>
  );
}

function SectionHeader({ title }: { title: string }) {
  return (
    <Text className="text-lg font-semibold text-neutral-950" selectable>
      {title}
    </Text>
  );
}

function NearbyGymRow({
  gym,
  distance,
  isLast,
  onPress,
}: {
  gym: Gym;
  distance: number | null;
  isLast: boolean;
  onPress: () => void;
}) {
  const status = getGymStatus(gym);
  const color = getStatusColor(status);

  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center gap-3 px-4 py-4 ${
        isLast ? "" : "border-b border-neutral-100"
      }`}
    >
      <View className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
      <View className="flex-1 gap-1">
        <Text className="text-base font-semibold text-neutral-900" selectable>
          {gym.name}
        </Text>
        <Text className="text-xs text-neutral-500" selectable>
          {gym.district}
        </Text>
      </View>
      <Text className="text-sm font-medium text-neutral-500" selectable>
        {formatDistance(distance)}
      </Text>
      <Ionicons name="chevron-forward" size={18} color="#a3a3a3" />
    </Pressable>
  );
}

function HistoryRow({
  checkin,
  gymName,
  isLast,
}: {
  checkin: Checkin;
  gymName: string;
  isLast: boolean;
}) {
  const feel = getFeelMeta(checkin.feel);

  return (
    <View
      className={`flex-row items-center gap-3 px-4 py-4 ${
        isLast ? "" : "border-b border-neutral-100"
      }`}
    >
      <View className="flex-1 gap-1">
        <Text className="text-base font-semibold text-neutral-900" selectable>
          {gymName}
        </Text>
        <Text className="text-xs text-neutral-500" selectable>
          {relativeTime(checkin.createdAt)}
        </Text>
      </View>
      <View
        className="rounded-full px-3 py-1"
        style={{ backgroundColor: feel.backgroundColor }}
      >
        <Text
          className="text-xs font-semibold"
          style={{ color: feel.textColor }}
          selectable
        >
          {feel.label}
        </Text>
      </View>
      <Text
        className={`text-base font-bold ${
          checkin.gpsVerified ? "text-emerald-600" : "text-neutral-300"
        }`}
        selectable
      >
        ✓
      </Text>
    </View>
  );
}

function EmptyState({
  icon,
  text,
  loading,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
  loading?: boolean;
}) {
  return (
    <View className="items-center justify-center gap-2 px-5 py-10">
      {loading ? (
        <ActivityIndicator color="#737373" />
      ) : (
        <Ionicons name={icon} size={24} color="#a3a3a3" />
      )}
      <Text className="text-center text-sm text-neutral-400" selectable>
        {text}
      </Text>
    </View>
  );
}

function formatDistance(distance: number | null): string {
  if (distance === null) return "未知距离";
  if (distance < 1000) return `${Math.round(distance)} m`;
  return `${(distance / 1000).toFixed(1)} km`;
}

function getFeelMeta(feel: string): {
  label: Feel | string;
  backgroundColor: string;
  textColor: string;
} {
  switch (feel) {
    case "hard":
      return {
        label: "hard",
        backgroundColor: "#fee2e2",
        textColor: "#dc2626",
      };
    case "normal":
      return {
        label: "normal",
        backgroundColor: "#dcfce7",
        textColor: "#16a34a",
      };
    case "soft":
      return {
        label: "soft",
        backgroundColor: "#dbeafe",
        textColor: "#2563eb",
      };
    default:
      return {
        label: feel,
        backgroundColor: "#f5f5f5",
        textColor: "#737373",
      };
  }
}
