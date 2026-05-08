import { id } from "@instantdb/react-native";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  Text,
  ToastAndroid,
  TouchableWithoutFeedback,
  View,
} from "react-native";

import {
  checkAndApplyAggregation,
  FEEDBACK_WINDOW_MS,
  type FeedbackType,
} from "@/lib/feedbackAggregation";
import { db } from "@/lib/db";
import { getDeviceId } from "@/lib/deviceId";

type RecentFeedback = {
  deviceId: string;
  type: string;
};

type Props = {
  visible: boolean;
  gymId: string;
  gymName: string;
  onClose: () => void;
};

const feedbackOptions: {
  type: FeedbackType;
  icon: string;
  label: string;
  description: string;
}[] = [
  {
    type: "changing",
    icon: "🔧",
    label: "正在换线",
    description: "社区确认岩馆正在拆线或装线",
  },
  {
    type: "completed",
    icon: "✅",
    label: "已换好",
    description: "新线已经开放，可以去磕",
  },
];

function showToast(message: string) {
  if (Platform.OS === "android") {
    ToastAndroid.show(message, ToastAndroid.SHORT);
    return;
  }

  Alert.alert("提示", message);
}

export function FeedbackModal({ visible, gymId, gymName, onClose }: Props) {
  const [submittingType, setSubmittingType] = useState<FeedbackType | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (type: FeedbackType) => {
    if (submittingType) return;

    setErrorMessage(null);
    setSubmittingType(type);

    try {
      const deviceId = await getDeviceId();
      const cutoff = Date.now() - FEEDBACK_WINDOW_MS;
      const existingResult = await db.queryOnce({
        feedbacks: {
          $: {
            where: {
              gymId,
              createdAt: { $gte: cutoff },
            },
          },
        },
      });
      const recentFeedbacks =
        (existingResult.data.feedbacks ?? []) as RecentFeedback[];
      const alreadySubmitted = recentFeedbacks.some(
        (feedback) =>
          feedback.deviceId === deviceId && feedback.type === type,
      );

      if (alreadySubmitted) {
        const message = "72 小时内已反馈过此状态";
        setErrorMessage(message);
        showToast(message);
        return;
      }

      await db.transact(
        db.tx.feedbacks[id()]
          .update({
            gymId,
            deviceId,
            type,
            createdAt: Date.now(),
          })
          .link({ gym: gymId }),
      );

      await checkAndApplyAggregation(gymId);
      showToast("反馈成功，感谢！");
      onClose();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "提交失败，请稍后再试";
      setErrorMessage(message);
      Alert.alert("提交失败", message);
    } finally {
      setSubmittingType(null);
    }
  };

  const handleClose = () => {
    if (submittingType) return;
    setErrorMessage(null);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <TouchableWithoutFeedback onPress={handleClose}>
        <View className="flex-1 items-center justify-center bg-black/40 px-6">
          <TouchableWithoutFeedback>
            <View className="w-full max-w-[420px] gap-4 rounded-3xl bg-white p-5">
              <View className="gap-2">
                <Text
                  className="text-center text-xl font-bold text-neutral-950"
                  selectable
                >
                  反馈 {gymName} 的换线状态
                </Text>
                <Text className="text-center text-sm text-neutral-500">
                  同一设备同一状态 72 小时内只能反馈一次
                </Text>
              </View>

              <View className="gap-3">
                {feedbackOptions.map((option) => {
                  const isSubmitting = submittingType === option.type;
                  const isDisabled = submittingType !== null;

                  return (
                    <Pressable
                      key={option.type}
                      disabled={isDisabled}
                      onPress={() => handleSubmit(option.type)}
                      className={`flex-row items-center gap-3 rounded-2xl border p-4 ${
                        isDisabled
                          ? "border-neutral-100 bg-neutral-50"
                          : "border-neutral-200 bg-white"
                      }`}
                    >
                      <Text className="text-3xl">{option.icon}</Text>
                      <View className="flex-1 gap-1">
                        <Text className="text-base font-semibold text-neutral-950">
                          {option.label}
                        </Text>
                        <Text className="text-sm text-neutral-500">
                          {option.description}
                        </Text>
                      </View>
                      {isSubmitting ? (
                        <ActivityIndicator color="#737373" />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>

              {errorMessage ? (
                <Text className="text-center text-sm text-red-500" selectable>
                  {errorMessage}
                </Text>
              ) : null}

              <Pressable
                disabled={submittingType !== null}
                onPress={handleClose}
                className="h-11 items-center justify-center rounded-2xl bg-neutral-100"
              >
                <Text className="text-base font-semibold text-neutral-700">
                  取消
                </Text>
              </Pressable>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
