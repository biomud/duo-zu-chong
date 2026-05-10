import { Ionicons } from "@expo/vector-icons";
import type { InstaQLEntity } from "@instantdb/react-native";
import { router, type Href } from "expo-router";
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
import {
  EmptyPanel,
  getDecisionLabel,
  palette,
  PrimaryButton,
  SectionTitle,
  StatusBadge,
} from "@/components/ui";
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
  const nearestGym = nearbyGyms[0];

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: palette.page, paddingTop: insets.top }}
    >
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: insets.bottom + 30,
          gap: 24,
        }}
      >
        <View className="gap-1">
          <Text className="text-[32px] font-black text-neutral-950" selectable>
            现场打卡
          </Text>
          <Text className="text-sm font-medium text-neutral-500" selectable>
            先确认位置，再记录今天线路体感
          </Text>
        </View>

        {gymsResult.isLoading || locationState === "loading" ? (
          <EmptyPanel icon="navigate-circle-outline" text="正在定位附近岩馆..." loading />
        ) : gymsResult.error ? (
          <EmptyPanel
            icon="alert-circle-outline"
            text={`加载失败：${gymsResult.error.message}`}
          />
        ) : nearestGym ? (
          <NearestGymCard
            gym={nearestGym.gym}
            distance={nearestGym.distance}
            locationFailed={locationState === "failed"}
            onCheckin={() =>
              router.push(`/checkin/${encodeURIComponent(nearestGym.gym.id)}` as Href)
            }
            onOpen={() => setSelectedGym(nearestGym.gym)}
          />
        ) : (
          <EmptyPanel icon="business-outline" text="暂无岩馆数据" />
        )}

        <View className="gap-3">
          <SectionTitle title="附近其他岩馆" />
          <View
            className="overflow-hidden rounded-3xl border"
            style={{ backgroundColor: palette.surface, borderColor: palette.line }}
          >
            {nearbyGyms.slice(1).length === 0 ? (
              <View className="px-5 py-8">
                <Text className="text-center text-sm text-neutral-400" selectable>
                  暂无更多附近岩馆
                </Text>
              </View>
            ) : (
              nearbyGyms.slice(1).map((item, index, list) => (
                <NearbyGymRow
                  key={item.gym.id}
                  gym={item.gym}
                  distance={item.distance}
                  isLast={index === list.length - 1}
                  onPress={() => setSelectedGym(item.gym)}
                />
              ))
            )}
          </View>
        </View>

        <View className="gap-3">
          <SectionTitle title="最近打卡" />
          <View
            className="overflow-hidden rounded-3xl border"
            style={{ backgroundColor: palette.surface, borderColor: palette.line }}
          >
            {!deviceId || checkinsResult.isLoading ? (
              <InlineEmpty icon="time-outline" text="正在加载打卡记录..." loading />
            ) : checkinsResult.error ? (
              <InlineEmpty
                icon="alert-circle-outline"
                text={`加载失败：${checkinsResult.error.message}`}
              />
            ) : checkins.length === 0 ? (
              <InlineEmpty icon="footsteps-outline" text="还没有打卡记录" />
            ) : (
              checkins.slice(0, 6).map((checkin, index, list) => (
                <HistoryRow
                  key={checkin.id}
                  checkin={checkin}
                  gymName={gymsById.get(checkin.gymId)?.name ?? "未知岩馆"}
                  isLast={index === list.length - 1}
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

function NearestGymCard({
  gym,
  distance,
  locationFailed,
  onCheckin,
  onOpen,
}: {
  gym: Gym;
  distance: number | null;
  locationFailed: boolean;
  onCheckin: () => void;
  onOpen: () => void;
}) {
  const status = getGymStatus(gym);
  const color = getStatusColor(status);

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
            {locationFailed ? "手动选择岩馆" : "离你最近"}
          </Text>
          <Text className="text-2xl font-black text-neutral-950" selectable>
            {gym.name}
          </Text>
          <Text className="text-sm leading-5 text-neutral-600" selectable>
            {gym.district} · {formatDistance(distance)}
          </Text>
        </View>
        <StatusBadge status={status} />
      </View>

      {locationFailed ? (
        <View
          className="flex-row items-center gap-2 rounded-2xl px-4 py-3"
          style={{ backgroundColor: palette.amberSoft }}
        >
          <Ionicons name="alert-circle-outline" size={18} color="#a16207" />
          <Text className="flex-1 text-sm font-semibold text-amber-800" selectable>
            无法获取位置，已按名称排序。你仍然可以手动选择岩馆。
          </Text>
        </View>
      ) : (
        <Text className="text-sm font-semibold" style={{ color }} selectable>
          {getDecisionLabel(status)} · 点击后进入现场确认
        </Text>
      )}

      <View className="flex-row gap-3">
        <View className="flex-[1.4]">
          <PrimaryButton label="在这里打卡" icon="location-outline" onPress={onCheckin} />
        </View>
        <Pressable
          onPress={onOpen}
          className="h-14 flex-1 items-center justify-center rounded-2xl border"
          style={{ borderColor: palette.line, backgroundColor: palette.surface }}
        >
          <Text className="text-sm font-bold" style={{ color: palette.ink }}>
            换一家
          </Text>
        </Pressable>
      </View>
    </View>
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
      className={`min-h-[72px] flex-row items-center gap-3 px-4 py-4 ${
        isLast ? "" : "border-b"
      }`}
      style={{ borderColor: palette.line }}
    >
      <View className="h-10 w-1.5 rounded-full" style={{ backgroundColor: color }} />
      <View className="flex-1 gap-1">
        <Text className="text-base font-black text-neutral-950" selectable>
          {gym.name}
        </Text>
        <Text className="text-sm text-neutral-500" selectable>
          {gym.district} · {getDecisionLabel(status)}
        </Text>
      </View>
      <Text className="text-sm font-bold text-neutral-500" selectable>
        {formatDistance(distance)}
      </Text>
      <Ionicons name="chevron-forward" size={18} color={palette.faint} />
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
      className={`min-h-[68px] flex-row items-center gap-3 px-4 py-3 ${
        isLast ? "" : "border-b"
      }`}
      style={{ borderColor: palette.line }}
    >
      <View className="flex-1 gap-1">
        <Text className="text-base font-bold text-neutral-900" selectable numberOfLines={1}>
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
          className="text-xs font-black"
          style={{ color: feel.textColor }}
          selectable
        >
          {feel.label}
        </Text>
      </View>
      <Ionicons
        name={checkin.gpsVerified ? "shield-checkmark" : "shield-outline"}
        size={18}
        color={checkin.gpsVerified ? "#15803d" : palette.faint}
      />
    </View>
  );
}

function InlineEmpty({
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
        <ActivityIndicator color={palette.primary} />
      ) : (
        <Ionicons name={icon} size={24} color={palette.faint} />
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
        label: "偏硬",
        backgroundColor: "#fee2e2",
        textColor: "#dc2626",
      };
    case "normal":
      return {
        label: "正常",
        backgroundColor: "#dce8df",
        textColor: palette.primary,
      };
    case "soft":
      return {
        label: "偏软",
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
