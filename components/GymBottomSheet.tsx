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
        <View className="flex-1 justify-end bg-black/40">
          <TouchableWithoutFeedback>
            <View
              className="rounded-t-[28px] bg-white px-5 pt-4"
              style={{ paddingBottom: insets.bottom + 14 }}
            >
              <View className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-neutral-200" />

              {gym ? (
                <View className="gap-4">
                  <View className="items-center gap-3">
                    <Text
                      className="text-center text-2xl font-bold text-neutral-950"
                      selectable
                    >
                      {gym.name}
                    </Text>
                    <View
                      className="h-20 w-20 items-center justify-center rounded-full"
                      style={{ backgroundColor: color }}
                    >
                      <Ionicons name="flash" size={34} color="#ffffff" />
                    </View>
                    <View className="items-center gap-1">
                      <Text
                        className="text-xl font-semibold"
                        style={{ color }}
                        selectable
                      >
                        {getStatusLabel(status)}
                      </Text>
                      <Text
                        className="text-center text-sm leading-5 text-neutral-500"
                        selectable
                      >
                        {getStatusDescription(status)}
                      </Text>
                      <Text
                        className="text-center text-sm font-medium text-neutral-800"
                        selectable
                      >
                        距上次换线 {formatDuration(days)}
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    disabled
                    className="h-11 items-center justify-center rounded-full border border-dashed border-neutral-200 bg-neutral-100"
                  >
                    <Text className="text-sm font-medium text-neutral-400">
                      换线情报
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={goToCheckin}
                    className="h-[52px] items-center justify-center rounded-2xl bg-neutral-950"
                  >
                    <Text className="text-base font-semibold text-white">
                      我来磕线了
                    </Text>
                  </Pressable>

                  <View className="rounded-2xl border border-neutral-100 bg-neutral-50 px-4 py-3">
                    <Text
                      className="text-sm font-medium text-neutral-700"
                      selectable
                    >
                      打卡记录：{checkinCount} 次
                    </Text>
                  </View>

                  <Pressable
                    onPress={goToDetail}
                    className="h-12 flex-row items-center justify-center gap-1 rounded-2xl border border-neutral-200 bg-white"
                  >
                    <Text className="text-base font-semibold text-neutral-950">
                      查看详情
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color="#0a0a0a"
                    />
                  </Pressable>
                </View>
              ) : null}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
