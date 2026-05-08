import { Ionicons } from "@expo/vector-icons";
import { id } from "@instantdb/react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  ToastAndroid,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { db } from "@/lib/db";
import { getDeviceId } from "@/lib/deviceId";
import {
  distanceMeters as measureDistanceMeters,
  getLocationPermissionState,
  getUserLocation,
  type LocationPermissionState,
  type UserLocation,
} from "@/lib/location";

type Feel = "hard" | "normal" | "soft";
type LocationLoadState = "loading" | "done";

const GPS_THRESHOLD_METERS = 150;

const FEEL_OPTIONS: {
  value: Feel;
  icon: string;
  label: string;
  description: string;
  color: string;
  backgroundColor: string;
}[] = [
  {
    value: "hard",
    icon: "💪",
    label: "hard",
    description: "今天线路偏硬",
    color: "#dc2626",
    backgroundColor: "#fee2e2",
  },
  {
    value: "normal",
    icon: "👍",
    label: "normal",
    description: "体感正常",
    color: "#16a34a",
    backgroundColor: "#dcfce7",
  },
  {
    value: "soft",
    icon: "😅",
    label: "soft",
    description: "今天线路偏软",
    color: "#2563eb",
    backgroundColor: "#dbeafe",
  },
];

export default function CheckinFlowScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ gymId?: string | string[] }>();
  const gymId = Array.isArray(params.gymId) ? params.gymId[0] : params.gymId;
  const queryGymId = gymId ?? "__missing_gym__";
  const [locationState, setLocationState] =
    useState<LocationLoadState>("loading");
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [permissionState, setPermissionState] =
    useState<LocationPermissionState>("unknown");
  const [manualConfirmed, setManualConfirmed] = useState(false);
  const [submittingFeel, setSubmittingFeel] = useState<Feel | null>(null);
  const [selectedFeel, setSelectedFeel] = useState<Feel | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);

  const { isLoading, error, data } = db.useQuery({ gyms: {} });
  const gym = data?.gyms?.find((item) => item.id === queryGymId);
  const distance = useMemo(() => {
    if (!gym || !userLocation) return null;
    return measureDistanceMeters(userLocation, gym);
  }, [gym, userLocation]);
  const gpsVerified = distance !== null && distance < GPS_THRESHOLD_METERS;
  const canChooseFeel = gpsVerified || manualConfirmed;
  const distanceForWrite = distance === null ? -1 : Math.round(distance);
  const title = gym?.name ? `打卡 ${gym.name}` : "打卡";

  useEffect(() => {
    let active = true;

    async function loadLocation() {
      setLocationState("loading");
      const location = await getUserLocation();
      if (!active) return;

      setUserLocation(location);
      if (!location) {
        const state = await getLocationPermissionState();
        if (!active) return;
        setPermissionState(state);
      } else {
        setPermissionState("granted");
      }
      setLocationState("done");
    }

    loadLocation();
    return () => {
      active = false;
    };
  }, []);

  const handleSelectFeel = async (feel: Feel) => {
    if (!gym || submittingFeel) return;

    setSelectedFeel(feel);
    setSubmittingFeel(feel);
    setErrorMessage(null);

    try {
      const deviceId = await getDeviceId();
      await db.transact(
        db.tx.checkins[id()]
          .update({
            gymId: gym.id,
            deviceId,
            createdAt: Date.now(),
            gpsVerified,
            distanceMeters: distanceForWrite,
            feel,
          })
          .link({ gym: gym.id }),
      );

      setIsSuccess(true);
    } catch (submitError) {
      const message =
        submitError instanceof Error
          ? submitError.message
          : "打卡失败，请稍后重试";
      setErrorMessage(message);
      showToast(message);
    } finally {
      setSubmittingFeel(null);
    }
  };

  const retrySubmit = () => {
    if (selectedFeel) handleSelectFeel(selectedFeel);
  };

  return (
    <View className="flex-1 bg-neutral-50">
      <Stack.Screen options={{ title }} />

      {isSuccess ? (
        <View
          className="flex-1 items-center justify-center gap-5 px-6"
          style={{ paddingBottom: insets.bottom + 24 }}
        >
          <View className="h-20 w-20 items-center justify-center rounded-full bg-emerald-500">
            <Ionicons name="checkmark" size={42} color="#ffffff" />
          </View>
          <View className="items-center gap-2">
            <Text
              className="text-center text-2xl font-bold text-neutral-950"
              selectable
            >
              打卡成功！+1 条腿
            </Text>
            <Text className="text-center text-sm text-neutral-500" selectable>
              {gym?.name ?? "岩馆"} 已记录到你的历史里
            </Text>
          </View>
          <Pressable
            onPress={() => router.back()}
            className="h-12 items-center justify-center rounded-2xl bg-neutral-950 px-10"
          >
            <Text className="text-base font-semibold text-white">返回</Text>
          </Pressable>
        </View>
      ) : isLoading || locationState === "loading" ? (
        <View className="flex-1 items-center justify-center gap-3 px-6">
          <ActivityIndicator color="#737373" />
          <Text className="text-center text-neutral-500" selectable>
            正在获取定位...
          </Text>
        </View>
      ) : error ? (
        <CenteredMessage
          icon="alert-circle-outline"
          message={`加载失败：${error.message}`}
          actionLabel="返回"
          onAction={() => router.back()}
        />
      ) : !gym ? (
        <CenteredMessage
          icon="business-outline"
          message="未找到这个岩馆"
          actionLabel="返回"
          onAction={() => router.back()}
        />
      ) : (
        <ScrollView
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{
            padding: 16,
            paddingBottom: insets.bottom + 28,
            gap: 14,
          }}
        >
          <View className="gap-1">
            <Text className="text-3xl font-bold text-neutral-950" selectable>
              {gym.name}
            </Text>
            <Text className="text-sm text-neutral-500" selectable>
              {gym.address}
            </Text>
          </View>

          <VerificationCard
            gymName={gym.name}
            gpsVerified={gpsVerified}
            distance={distance}
            permissionState={permissionState}
            manualConfirmed={manualConfirmed}
            onManualConfirm={() => setManualConfirmed(true)}
          />

          {canChooseFeel ? (
            <View className="gap-3 rounded-3xl border border-neutral-100 bg-white p-4">
              <Text className="text-lg font-semibold text-neutral-950">
                今天线路体感
              </Text>
              <View className="gap-3">
                {FEEL_OPTIONS.map((option) => {
                  const isSubmitting = submittingFeel === option.value;
                  const isDisabled = submittingFeel !== null;

                  return (
                    <Pressable
                      key={option.value}
                      disabled={isDisabled}
                      onPress={() => handleSelectFeel(option.value)}
                      className={`flex-row items-center gap-3 rounded-2xl border p-4 ${
                        isDisabled
                          ? "border-neutral-100 bg-neutral-50"
                          : "border-neutral-200 bg-white"
                      }`}
                    >
                      <View
                        className="h-12 w-12 items-center justify-center rounded-2xl"
                        style={{ backgroundColor: option.backgroundColor }}
                      >
                        <Text className="text-2xl">{option.icon}</Text>
                      </View>
                      <View className="flex-1 gap-1">
                        <Text
                          className="text-lg font-bold"
                          style={{ color: option.color }}
                          selectable
                        >
                          {option.label}
                        </Text>
                        <Text className="text-sm text-neutral-500" selectable>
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
                <View className="gap-3 rounded-2xl bg-red-50 p-3">
                  <Text className="text-sm text-red-600" selectable>
                    {errorMessage}
                  </Text>
                  <Pressable
                    disabled={!selectedFeel || submittingFeel !== null}
                    onPress={retrySubmit}
                    className="h-10 items-center justify-center rounded-xl bg-red-600"
                  >
                    <Text className="font-semibold text-white">重试提交</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          ) : (
            <View className="rounded-3xl border border-neutral-100 bg-white p-4">
              <Text className="text-center text-sm text-neutral-500" selectable>
                请先确认现场位置，再选择体感完成打卡
              </Text>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

function VerificationCard({
  gymName,
  gpsVerified,
  distance,
  permissionState,
  manualConfirmed,
  onManualConfirm,
}: {
  gymName: string;
  gpsVerified: boolean;
  distance: number | null;
  permissionState: LocationPermissionState;
  manualConfirmed: boolean;
  onManualConfirm: () => void;
}) {
  if (gpsVerified) {
    return (
      <View className="items-center gap-3 rounded-3xl border border-emerald-100 bg-emerald-50 p-5">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-emerald-500">
          <Ionicons name="checkmark" size={34} color="#ffffff" />
        </View>
        <View className="items-center gap-1">
          <Text
            className="text-center text-xl font-bold text-emerald-700"
            selectable
          >
            已确认你在 {gymName}
          </Text>
          <Text className="text-center text-sm text-emerald-700" selectable>
            距离 {formatDistance(distance)}
          </Text>
        </View>
      </View>
    );
  }

  const denied = permissionState === "denied";

  return (
    <View className="gap-4 rounded-3xl border border-amber-100 bg-amber-50 p-5">
      <View className="items-center gap-3">
        <View className="h-16 w-16 items-center justify-center rounded-full bg-amber-500">
          <Ionicons name="alert" size={32} color="#ffffff" />
        </View>
        <View className="items-center gap-1">
          <Text
            className="text-center text-xl font-bold text-amber-800"
            selectable
          >
            无法验证位置
          </Text>
          <Text className="text-center text-sm text-amber-800" selectable>
            {distance === null
              ? "无法获取距离"
              : `距离 ${formatDistance(distance)}`}
          </Text>
        </View>
      </View>

      {denied ? (
        <Pressable
          onPress={() => Linking.openSettings()}
          className="h-11 items-center justify-center rounded-2xl border border-amber-300 bg-white"
        >
          <Text className="font-semibold text-amber-800">
            需要定位权限才能打卡，去设置开启
          </Text>
        </Pressable>
      ) : null}

      <Pressable
        onPress={onManualConfirm}
        disabled={manualConfirmed}
        className={`h-12 items-center justify-center rounded-2xl ${
          manualConfirmed ? "bg-emerald-600" : "bg-neutral-950"
        }`}
      >
        <Text className="font-semibold text-white">
          {manualConfirmed ? "已手动确认在现场" : "我确实在现场"}
        </Text>
      </Pressable>
    </View>
  );
}

function CenteredMessage({
  icon,
  message,
  actionLabel,
  onAction,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  message: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <View className="flex-1 items-center justify-center gap-4 px-6">
      <Ionicons name={icon} size={36} color="#a3a3a3" />
      <Text className="text-center text-neutral-500" selectable>
        {message}
      </Text>
      <Pressable
        onPress={onAction}
        className="h-11 items-center justify-center rounded-2xl bg-neutral-950 px-8"
      >
        <Text className="font-semibold text-white">{actionLabel}</Text>
      </Pressable>
    </View>
  );
}

function formatDistance(distance: number | null): string {
  if (distance === null) return "未知距离";
  if (distance < 1000) return `${Math.round(distance)} m`;
  return `${(distance / 1000).toFixed(1)} km`;
}

function showToast(message: string) {
  if (Platform.OS === "android") {
    ToastAndroid.show(message, ToastAndroid.SHORT);
    return;
  }

  Alert.alert("提示", message);
}
