import { Ionicons } from "@expo/vector-icons";
import type { InstaQLEntity } from "@instantdb/react-native";
import { router, type Href } from "expo-router";
import {
  Modal,
  Pressable,
  Text,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { AppSchema } from "@/instant.schema";
import { db } from "@/lib/db";
import {
  daysSinceReset,
  formatDuration,
  getGymStatus,
  getStatusColor,
  getStatusDescription,
  getStatusLabel,
} from "@/lib/gymStatus";
import {
  getDecisionLabel,
  MetricPill,
  palette,
  PrimaryButton,
  SecondaryButton,
  StatusBadge,
} from "@/components/ui";

export type GymWithCheckinCount = InstaQLEntity<AppSchema, "gyms">;

interface Props {
  gym: GymWithCheckinCount | null;
  onClose: () => void;
}

export function GymBottomSheet({ gym, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const gymId = gym?.id ?? "__closed__";
  const { data } = db.useQuery({
    checkins: {
      $: { where: { gymId } },
    },
  });

  const status = gym ? getGymStatus(gym) : "fresh";
  const color = getStatusColor(status);
  const days = gym ? daysSinceReset(gym.lastResetDate) : 0;
  const checkinCount = data?.checkins?.length ?? 0;

  const goToCheckin = () => {
    if (!gym) return;
    onClose();
    router.push(`/checkin/${encodeURIComponent(gym.id)}` as Href);
  };

  const goToDetail = () => {
    if (!gym) return;
    onClose();
    router.push(`/gym/${encodeURIComponent(gym.id)}` as Href);
  };

  return (
    <Modal
      visible={gym !== null}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View className="flex-1 justify-end bg-black/35">
          <TouchableWithoutFeedback>
            <View
              className="rounded-t-[30px] border-t px-5 pt-4"
              style={{
                backgroundColor: palette.surface,
                borderColor: palette.line,
                paddingBottom: insets.bottom + 16,
              }}
            >
              <View className="mx-auto mb-5 h-1.5 w-12 rounded-full bg-neutral-200" />

              {gym ? (
                <View className="gap-5">
                  <View className="flex-row items-start justify-between gap-4">
                    <View className="flex-1 gap-1">
                      <Text
                        className="text-2xl font-black text-neutral-950"
                        selectable
                      >
                        {gym.name}
                      </Text>
                      <Text className="text-sm font-medium text-neutral-500" selectable>
                        {gym.district}
                      </Text>
                    </View>
                    <StatusBadge status={status} />
                  </View>

                  <View
                    className="gap-3 rounded-3xl px-4 py-4"
                    style={{ backgroundColor: `${color}12` }}
                  >
                    <View className="flex-row items-center gap-3">
                      <View
                        className="h-12 w-12 items-center justify-center rounded-2xl"
                        style={{ backgroundColor: color }}
                      >
                        <Ionicons name="flash" size={24} color="#ffffff" />
                      </View>
                      <View className="flex-1 gap-0.5">
                        <Text className="text-xl font-black" style={{ color }} selectable>
                          {getDecisionLabel(status)}
                        </Text>
                        <Text className="text-sm font-bold" style={{ color }} selectable>
                          {getStatusLabel(status)} · 距上次换线 {formatDuration(days)}
                        </Text>
                      </View>
                    </View>
                    <Text className="text-sm leading-5 text-neutral-600" selectable>
                      {getStatusDescription(status)}
                    </Text>
                  </View>

                  <View className="flex-row gap-2">
                    <MetricPill label="上次换线" value={formatDuration(days)} />
                    <MetricPill label="累计打卡" value={`${checkinCount} 次`} />
                    <MetricPill label="换线情报" value="MVP 占位" />
                  </View>

                  <PrimaryButton
                    label="我来磕线了"
                    icon="footsteps-outline"
                    onPress={goToCheckin}
                  />

                  <View className="flex-row gap-3">
                    <View className="flex-1">
                      <SecondaryButton
                        label="查看详情"
                        icon="document-text-outline"
                        onPress={goToDetail}
                      />
                    </View>
                    <Pressable
                      disabled
                      className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-2xl border px-4"
                      style={{
                        backgroundColor: palette.softSurface,
                        borderColor: palette.line,
                      }}
                    >
                      <Ionicons name="newspaper-outline" size={18} color={palette.faint} />
                      <Text className="text-sm font-bold text-neutral-400">
                        情报稍后开放
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : null}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
