import { Ionicons } from "@expo/vector-icons";
import { router, Stack, type Href, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FeedbackModal } from "@/components/FeedbackModal";
import {
  getDecisionLabel,
  MetricPill,
  palette,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
} from "@/components/ui";
import { db } from "@/lib/db";
import {
  daysSinceReset,
  formatDuration,
  getGymStatus,
  getStatusColor,
  getStatusDescription,
  getStatusLabel,
  relativeTime,
} from "@/lib/gymStatus";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export default function GymDetailScreen() {
  const insets = useSafeAreaInsets();
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [feedbackCutoff] = useState(() => Date.now() - SEVEN_DAYS_MS);
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const gymId = id ?? "__missing__";
  const { isLoading, error, data } = db.useQuery({ gyms: {} });
  const { data: feedbackData } = db.useQuery({
    feedbacks: {
      $: {
        where: {
          gymId,
          createdAt: { $gte: feedbackCutoff },
        },
        order: { createdAt: "desc" },
        limit: 10,
      },
    },
  });
  const gym = data?.gyms?.find((item) => item.id === id);
  const recentFeedbacks = feedbackData?.feedbacks ?? [];

  const openTel = () => {
    if (!gym?.phone) return;
    Linking.openURL(`tel:${gym.phone}`);
  };

  const openOfficialLink = () => {
    if (!gym?.officialLink) return;
    Linking.openURL(gym.officialLink);
  };

  const goToCheckin = () => {
    if (!gym) return;
    router.push(`/checkin/${encodeURIComponent(gym.id)}` as Href);
  };

  const status = gym ? getGymStatus(gym) : "fresh";
  const color = getStatusColor(status);
  const days = gym ? daysSinceReset(gym.lastResetDate) : 0;
  const screenOptions = useMemo(
    () => ({ title: gym?.name ?? "岩馆详情" }),
    [gym?.name],
  );

  return (
    <View className="flex-1" style={{ backgroundColor: palette.page }}>
      <Stack.Screen options={screenOptions} />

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
      ) : !gym ? (
        <View className="flex-1 items-center justify-center px-6">
          <Text className="text-center text-neutral-500" selectable>
            未找到这个岩馆
          </Text>
        </View>
      ) : (
        <>
          <ScrollView
            contentInsetAdjustmentBehavior="automatic"
            contentContainerStyle={{
              padding: 20,
              paddingBottom: insets.bottom + 124,
              gap: 20,
            }}
          >
            <View className="gap-2">
              <View className="flex-row items-start justify-between gap-4">
                <View className="flex-1 gap-1">
                  <Text
                    className="text-[30px] font-black text-neutral-950"
                    selectable
                  >
                    {gym.name}
                  </Text>
                  <Text className="text-base font-medium text-neutral-500" selectable>
                    {gym.district}
                  </Text>
                </View>
                <StatusBadge status={status} />
              </View>
            </View>

            <View
              className="gap-4 rounded-3xl border p-5"
              style={{
                backgroundColor: palette.surface,
                borderColor: palette.line,
                boxShadow: "0 8px 24px rgba(18, 60, 53, 0.07)",
              }}
            >
              <View
                className="h-14 w-14 items-center justify-center rounded-2xl"
                style={{ backgroundColor: color }}
              >
                <Ionicons name="flash" size={28} color="#ffffff" />
              </View>
              <View className="gap-1">
                <Text className="text-2xl font-black" style={{ color }} selectable>
                  {getDecisionLabel(status)}
                </Text>
                <Text className="text-base font-bold" style={{ color }} selectable>
                  {getStatusLabel(status)} · 距上次换线 {formatDuration(days)}
                </Text>
                <Text className="text-sm leading-5 text-neutral-600" selectable>
                  {getStatusDescription(status)}
                </Text>
              </View>
              <View className="flex-row gap-2">
                <MetricPill label="上次换线" value={gym.lastResetDate} />
                <MetricPill label="已过去" value={`${days} 天`} />
                <MetricPill label="近期反馈" value={`${recentFeedbacks.length} 条`} />
              </View>
            </View>

            <View
              className="overflow-hidden rounded-3xl border"
              style={{ backgroundColor: palette.surface, borderColor: palette.line }}
            >
              <InfoRow icon="location-outline" label="地址" value={gym.address} />
              <InfoRow
                icon="call-outline"
                label="电话"
                value={gym.phone ?? "暂无电话"}
                onPress={gym.phone ? openTel : undefined}
              />
              <InfoRow
                icon="link-outline"
                label="官方链接"
                value={gym.officialLink}
                onPress={openOfficialLink}
              />
              <InfoRow
                icon="calendar-outline"
                label="换线记录"
                value={`${gym.lastResetDate} · ${formatDuration(days)}`}
                isLast
              />
            </View>

            <View
              className="gap-4 rounded-3xl border p-5"
              style={{ backgroundColor: palette.surface, borderColor: palette.line }}
            >
              <View className="flex-row items-center justify-between gap-3">
                <Text className="text-lg font-black text-neutral-950" selectable>
                  最近社区反馈
                </Text>
                <Pressable onPress={() => setIsFeedbackOpen(true)}>
                  <Text className="text-sm font-black" style={{ color: palette.primary }}>
                    去反馈
                  </Text>
                </Pressable>
              </View>
              {recentFeedbacks.length > 0 ? (
                <View className="gap-3">
                  {recentFeedbacks.map((feedback) => {
                    const isChanging = feedback.type === "changing";
                    return (
                      <View key={feedback.id} className="flex-row gap-3">
                        <View
                          className="mt-1 h-8 w-8 items-center justify-center rounded-full"
                          style={{
                            backgroundColor: isChanging
                              ? palette.dangerSoft
                              : palette.primarySoft,
                          }}
                        >
                          <Ionicons
                            name={isChanging ? "construct-outline" : "checkmark-outline"}
                            size={17}
                            color={isChanging ? "#dc2626" : palette.primary}
                          />
                        </View>
                        <View className="flex-1 border-b pb-3" style={{ borderColor: palette.line }}>
                          <Text className="font-black text-neutral-900" selectable>
                            {isChanging ? "正在换线" : "已换好"}
                          </Text>
                          <Text className="text-sm text-neutral-500" selectable>
                            {relativeTime(feedback.createdAt)}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View
                  className="items-center justify-center rounded-2xl py-8"
                  style={{ backgroundColor: palette.softSurface }}
                >
                  <Text className="text-sm font-medium text-neutral-400" selectable>
                    暂无反馈
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>

          <View
            className="absolute bottom-0 left-0 right-0 gap-3 border-t px-5 pt-3"
            style={{
              backgroundColor: palette.surface,
              borderColor: palette.line,
              paddingBottom: insets.bottom + 12,
            }}
          >
            <PrimaryButton
              label="我来磕线了"
              icon="footsteps-outline"
              onPress={goToCheckin}
            />
            <SecondaryButton
              label="提交换线反馈"
              icon="megaphone-outline"
              onPress={() => setIsFeedbackOpen(true)}
            />
          </View>

          <FeedbackModal
            visible={isFeedbackOpen}
            gymId={gym.id}
            gymName={gym.name}
            onClose={() => setIsFeedbackOpen(false)}
          />
        </>
      )}
    </View>
  );
}

function InfoRow({
  icon,
  label,
  value,
  onPress,
  isLast,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  onPress?: () => void;
  isLast?: boolean;
}) {
  const content = (
    <View
      className={`min-h-[66px] flex-row items-center gap-3 px-4 py-3 ${
        isLast ? "" : "border-b"
      }`}
      style={{ borderColor: palette.line }}
    >
      <View
        className="h-10 w-10 items-center justify-center rounded-2xl"
        style={{ backgroundColor: palette.softSurface }}
      >
        <Ionicons name={icon} size={20} color={palette.muted} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="text-xs font-bold text-neutral-400">{label}</Text>
        <Text className="text-sm font-semibold text-neutral-800" selectable>
          {value}
        </Text>
      </View>
      {onPress ? (
        <Ionicons name="chevron-forward" size={18} color={palette.faint} />
      ) : null}
    </View>
  );

  if (!onPress) return content;

  return <Pressable onPress={onPress}>{content}</Pressable>;
}
