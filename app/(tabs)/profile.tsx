import { Ionicons } from "@expo/vector-icons";
import type { InstaQLEntity } from "@instantdb/react-native";
import { useMemo } from "react";
import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyPanel, MetricPill, palette, SectionTitle } from "@/components/ui";
import { useDeviceId } from "@/hooks/useDeviceId";
import type { AppSchema } from "@/instant.schema";
import { db } from "@/lib/db";
import { renderBug } from "@/lib/asciiBug";
import { relativeTime } from "@/lib/gymStatus";
import {
  getLevel,
  getNextLevelThreshold,
  progressToNextLevel,
} from "@/lib/levels";

type Gym = InstaQLEntity<AppSchema, "gyms">;
type Checkin = InstaQLEntity<AppSchema, "checkins">;
type Feel = "hard" | "normal" | "soft";

const FEELS: Feel[] = ["hard", "normal", "soft"];

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const deviceId = useDeviceId();
  const gymsResult = db.useQuery({ gyms: {} });
  const checkinsResult = db.useQuery({
    checkins: {
      $: {
        where: { deviceId: deviceId ?? "__loading_device__" },
        order: { createdAt: "desc" },
      },
    },
  });

  const gyms = gymsResult.data?.gyms ?? [];
  const checkins = checkinsResult.data?.checkins ?? [];

  const gymsById = useMemo(() => {
    const map = new Map<string, Gym>();
    gyms.forEach((gym) => map.set(gym.id, gym));
    return map;
  }, [gyms]);

  const stats = useMemo(() => buildStats(checkins, gymsById), [checkins, gymsById]);
  const level = getLevel(stats.total);
  const nextThreshold = getNextLevelThreshold(stats.total);
  const progress = progressToNextLevel(stats.total);
  const isLoading = !deviceId || gymsResult.isLoading || checkinsResult.isLoading;
  const error = gymsResult.error ?? checkinsResult.error;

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
          gap: 22,
        }}
      >
        <View className="gap-1">
          <Text className="text-[32px] font-black text-neutral-950" selectable>
            多足虫
          </Text>
          <Text className="text-sm font-medium text-neutral-500" selectable>
            每次打卡，都会多长一条腿
          </Text>
        </View>

        {isLoading ? (
          <EmptyPanel icon="bug-outline" text="正在加载成长数据..." loading />
        ) : error ? (
          <EmptyPanel icon="alert-circle-outline" text={`加载失败：${error.message}`} />
        ) : (
          <>
            <View
              className="gap-5 rounded-3xl border p-5"
              style={{
                backgroundColor: palette.surface,
                borderColor: palette.line,
                boxShadow: "0 8px 24px rgba(18, 60, 53, 0.08)",
              }}
            >
              <View className="flex-row items-center justify-between gap-4">
                <View className="flex-1 gap-1">
                  <Text className="text-sm font-bold text-neutral-500" selectable>
                    当前等级
                  </Text>
                  <Text className="text-3xl font-black text-neutral-950" selectable>
                    {level}
                  </Text>
                </View>
                <View
                  className="h-14 w-14 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: palette.primary }}
                >
                  <Ionicons name="bug-outline" size={28} color="#ffffff" />
                </View>
              </View>

              <View
                className="items-center rounded-3xl px-4 py-6"
                style={{ backgroundColor: palette.softSurface }}
              >
                <Text
                  className="text-center text-lg leading-7 text-neutral-900"
                  selectable
                  style={{ fontFamily: "SpaceMono" }}
                >
                  {renderBug(stats.total)}
                </Text>
                <Text className="mt-3 text-sm font-semibold text-neutral-500" selectable>
                  {stats.total > 32
                    ? `显示前 32 条腿，共 ${stats.total} 次打卡`
                    : `${stats.total} 条腿`}
                </Text>
              </View>

              {progress && nextThreshold ? (
                <View className="gap-2">
                  <View className="h-3 overflow-hidden rounded-full bg-neutral-100">
                    <View
                      className="h-full rounded-full"
                      style={{
                        width: `${progress.percent}%`,
                        backgroundColor: palette.primary,
                      }}
                    />
                  </View>
                  <Text className="text-sm font-medium text-neutral-500" selectable>
                    到下一等级还差 {nextThreshold - stats.total} 次
                  </Text>
                </View>
              ) : (
                <Text className="text-sm font-medium text-neutral-500" selectable>
                  已达到最高等级
                </Text>
              )}
            </View>

            <View className="flex-row gap-2">
              <MetricPill label="总打卡" value={`${stats.total}`} />
              <MetricPill label="本月" value={`${stats.monthTotal}`} />
              <MetricPill
                label="最常去"
                value={stats.topGym ? stats.topGym.name : "暂无"}
              />
            </View>

            <View
              className="gap-4 rounded-3xl border p-5"
              style={{ backgroundColor: palette.surface, borderColor: palette.line }}
            >
              <SectionTitle title="体感分布" />
              <View className="h-3 overflow-hidden rounded-full bg-neutral-100">
                <View className="h-full flex-row">
                  {FEELS.map((feel) => {
                    const item = stats.feelDistribution[feel];
                    return (
                      <View
                        key={feel}
                        className="h-full"
                        style={{
                          width: `${item.percent}%`,
                          backgroundColor: getFeelMeta(feel).barColor,
                        }}
                      />
                    );
                  })}
                </View>
              </View>
              <View className="gap-2">
                {FEELS.map((feel) => {
                  const meta = getFeelMeta(feel);
                  const item = stats.feelDistribution[feel];
                  return (
                    <View key={feel} className="flex-row items-center gap-2">
                      <View
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: meta.barColor }}
                      />
                      <Text className="flex-1 text-sm font-semibold text-neutral-700" selectable>
                        {meta.label}
                      </Text>
                      <Text
                        className="text-sm font-black text-neutral-950"
                        selectable
                      >
                        {item.percent}%
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>

            <View className="gap-3">
              <SectionTitle title="最近打卡" />
              <View
                className="overflow-hidden rounded-3xl border"
                style={{ backgroundColor: palette.surface, borderColor: palette.line }}
              >
                {stats.recent.length === 0 ? (
                  <View className="items-center justify-center gap-2 px-5 py-10">
                    <Ionicons name="footsteps-outline" size={24} color={palette.faint} />
                    <Text className="text-center text-sm text-neutral-400" selectable>
                      还没有打卡记录
                    </Text>
                  </View>
                ) : (
                  stats.recent.map((checkin, index) => (
                    <RecentCheckinRow
                      key={checkin.id}
                      checkin={checkin}
                      gymName={gymsById.get(checkin.gymId)?.name ?? "未知岩馆"}
                      isLast={index === stats.recent.length - 1}
                    />
                  ))
                )}
              </View>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function buildStats(checkins: Checkin[], gymsById: Map<string, Gym>) {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  const gymCounts = new Map<string, number>();
  const feelCounts: Record<Feel, number> = {
    hard: 0,
    normal: 0,
    soft: 0,
  };

  checkins.forEach((checkin) => {
    gymCounts.set(checkin.gymId, (gymCounts.get(checkin.gymId) ?? 0) + 1);
    if (isFeel(checkin.feel)) {
      feelCounts[checkin.feel] += 1;
    }
  });

  const topGymEntry = [...gymCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const total = checkins.length;
  const feelDistribution = FEELS.reduce(
    (acc, feel) => {
      acc[feel] = {
        count: feelCounts[feel],
        percent: total === 0 ? 0 : Math.round((feelCounts[feel] / total) * 100),
      };
      return acc;
    },
    {} as Record<Feel, { count: number; percent: number }>,
  );

  return {
    total,
    monthTotal: checkins.filter(
      (checkin) =>
        checkin.createdAt >= monthStart && checkin.createdAt < nextMonthStart,
    ).length,
    topGym: topGymEntry
      ? {
          name: gymsById.get(topGymEntry[0])?.name ?? "未知岩馆",
          count: topGymEntry[1],
        }
      : null,
    feelDistribution,
    recent: [...checkins]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 5),
  };
}

function RecentCheckinRow({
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
        isLast ? "" : "border-b"
      }`}
      style={{ borderColor: palette.line }}
    >
      <View className="flex-1 gap-1">
        <Text className="text-base font-bold text-neutral-900" selectable>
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

function isFeel(feel: string): feel is Feel {
  return feel === "hard" || feel === "normal" || feel === "soft";
}

function getFeelMeta(feel: string): {
  label: Feel | string;
  backgroundColor: string;
  textColor: string;
  barColor: string;
} {
  switch (feel) {
    case "hard":
      return {
        label: "偏硬",
        backgroundColor: "#fee2e2",
        textColor: "#dc2626",
        barColor: "#ef4444",
      };
    case "normal":
      return {
        label: "正常",
        backgroundColor: palette.primarySoft,
        textColor: palette.primary,
        barColor: palette.primary,
      };
    case "soft":
      return {
        label: "偏软",
        backgroundColor: "#dbeafe",
        textColor: "#2563eb",
        barColor: "#3b82f6",
      };
    default:
      return {
        label: feel,
        backgroundColor: "#f5f5f5",
        textColor: "#737373",
        barColor: "#d4d4d4",
      };
  }
}
