import { Ionicons } from "@expo/vector-icons";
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

import { palette, SecondaryButton } from "@/components/ui";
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
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  description: string;
  color: string;
  backgroundColor: string;
}[] = [
  {
    type: "changing",
    icon: "construct-outline",
    label: "正在换线",
    description: "社区确认岩馆正在拆线或装线",
    color: "#dc2626",
    backgroundColor: palette.dangerSoft,
  },
  {
    type: "completed",
    icon: "checkmark-circle-outline",
    label: "已换好",
    description: "新线已经开放，可以去磕",
    color: palette.primary,
    backgroundColor: palette.primarySoft,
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
            <View
              className="w-full max-w-[420px] gap-5 rounded-3xl border p-5"
              style={{ backgroundColor: palette.surface, borderColor: palette.line }}
            >
              <View className="gap-2">
                <Text
                  className="text-center text-xl font-black text-neutral-950"
                  selectable
                >
                  反馈 {gymName} 的换线状态
                </Text>
                <Text className="text-center text-sm font-medium text-neutral-500">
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
                      className="min-h-[78px] flex-row items-center gap-3 rounded-2xl border p-4"
                      style={{
                        borderColor: palette.line,
                        backgroundColor: isDisabled
                          ? palette.softSurface
                          : palette.surface,
                        opacity: isDisabled ? 0.65 : 1,
                      }}
                    >
                      <View
                        className="h-11 w-11 items-center justify-center rounded-2xl"
                        style={{ backgroundColor: option.backgroundColor }}
                      >
                        <Ionicons name={option.icon} size={23} color={option.color} />
                      </View>
                      <View className="flex-1 gap-1">
                        <Text className="text-base font-black text-neutral-950">
                          {option.label}
                        </Text>
                        <Text className="text-sm font-medium text-neutral-500">
                          {option.description}
                        </Text>
                      </View>
                      {isSubmitting ? (
                        <ActivityIndicator color={palette.primary} />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>

              {errorMessage ? (
                <Text className="text-center text-sm font-semibold text-red-500" selectable>
                  {errorMessage}
                </Text>
              ) : null}

              <SecondaryButton
                label="取消"
                onPress={handleClose}
                disabled={submittingType !== null}
              />
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}
