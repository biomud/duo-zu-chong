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
    <View className="flex-1 bg-neutral-50">
      <Stack.Screen options={screenOptions} />

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#737373" />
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
              padding: 16,
              paddingBottom: insets.bottom + 116,
              gap: 14,
            }}
          >
            <View className="gap-2">
              <Text
                className="text-3xl font-bold text-neutral-950"
                selectable
              >
                {gym.name}
              </Text>
              <Text className="text-base text-neutral-500" selectable>
                {gym.district}
              </Text>
            </View>

            <View className="flex-row items-center gap-4 rounded-3xl border border-neutral-100 bg-white p-4">
              <View
                className="h-[72px] w-[72px] items-center justify-center rounded-full"
                style={{ backgroundColor: color }}
              >
                <Ionicons name="flash" size={30} color="#ffffff" />
              </View>
              <View className="flex-1 gap-1">
                <Text
                  className="text-xl font-semibold"
                  style={{ color }}
                  selectable
                >
                  {getStatusLabel(status)}
                </Text>
                <Text className="text-sm leading-5 text-neutral-500" selectable>
                  {getStatusDescription(status)}
                </Text>
              </View>
            </View>

            <View className="overflow-hidden rounded-3xl border border-neutral-100 bg-white">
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
                label="上次换线"
                value={`${gym.lastResetDate} · ${days} 天前 · ${formatDuration(days)}`}
                isLast
              />
            </View>

            <View className="gap-3 rounded-3xl border border-neutral-100 bg-white p-4">
              <Text className="text-lg font-semibold text-neutral-950">
                最近社区反馈
              </Text>
              {recentFeedbacks.length > 0 ? (
                <View className="gap-2">
                  {recentFeedbacks.map((feedback) => {
                    const isChanging = feedback.type === "changing";
                    return (
                      <View
                        key={feedback.id}
                        className="flex-row items-center gap-3 rounded-2xl bg-neutral-50 px-3 py-3"
                      >
                        <Text className="text-2xl">
                          {isChanging ? "🔧" : "✅"}
                        </Text>
                        <View className="flex-1">
                          <Text className="font-semibold text-neutral-900">
                            {isChanging ? "正在换线" : "已换好"}
                          </Text>
                          <Text className="text-sm text-neutral-500">
                            {relativeTime(feedback.createdAt)}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              ) : (
                <View className="items-center justify-center rounded-2xl bg-neutral-50 py-8">
                  <Text className="text-neutral-400">暂无反馈</Text>
                </View>
              )}
            </View>
          </ScrollView>

          <View
            className="absolute bottom-0 left-0 right-0 flex-row gap-3 border-t border-neutral-200 bg-white px-4 pt-3"
            style={{ paddingBottom: insets.bottom + 12 }}
          >
            <Pressable
              onPress={() => setIsFeedbackOpen(true)}
              className="h-12 flex-1 items-center justify-center rounded-2xl border border-neutral-200 bg-white"
            >
              <Text className="text-base font-semibold text-neutral-950">
                提交换线反馈
              </Text>
            </Pressable>
            <Pressable
              onPress={goToCheckin}
              className="h-12 flex-1 items-center justify-center rounded-2xl bg-neutral-950"
            >
              <Text className="text-base font-semibold text-white">
                我来磕线了
              </Text>
            </Pressable>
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
      className={`flex-row items-center gap-3 px-4 py-3 ${
        isLast ? "" : "border-b border-neutral-100"
      }`}
    >
      <Ionicons name={icon} size={20} color="#737373" />
      <View className="flex-1 gap-0.5">
        <Text className="text-xs text-neutral-400">{label}</Text>
        <Text className="text-sm font-medium text-neutral-800" selectable>
          {value}
        </Text>
      </View>
      {onPress ? (
        <Ionicons name="chevron-forward" size={18} color="#a3a3a3" />
      ) : null}
    </View>
  );

  if (!onPress) return content;

  return <Pressable onPress={onPress}>{content}</Pressable>;
}
