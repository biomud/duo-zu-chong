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

import { palette, PrimaryButton, SecondaryButton } from "@/components/ui";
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
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  description: string;
  color: string;
  backgroundColor: string;
}[] = [
  {
    value: "hard",
    icon: "fitness-outline",
    label: "偏硬",
    description: "今天线路比预期更吃力",
    color: "#dc2626",
    backgroundColor: "#fee2e2",
  },
  {
    value: "normal",
    icon: "checkmark-circle-outline",
    label: "正常",
    description: "线路状态和难度都稳定",
    color: palette.primary,
    backgroundColor: palette.primarySoft,
  },
  {
    value: "soft",
    icon: "sparkles-outline",
    label: "偏软",
    description: "今天线路比标级更友好",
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
  const [submitting, setSubmitting] = useState(false);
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

  const handleSubmit = async () => {
    if (!gym || !selectedFeel || submitting) return;

    setSubmitting(true);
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
            feel: selectedFeel,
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
      setSubmitting(false);
    }
  };

  return (
    <View className="flex-1" style={{ backgroundColor: palette.page }}>
      <Stack.Screen options={{ title }} />

      {isSuccess ? (
        <View
          className="flex-1 items-center justify-center gap-5 px-6"
          style={{ paddingBottom: insets.bottom + 24 }}
        >
          <View
            className="h-20 w-20 items-center justify-center rounded-3xl"
            style={{ backgroundColor: palette.primary }}
          >
            <Ionicons name="checkmark" size={42} color="#ffffff" />
          </View>
          <View className="items-center gap-2">
            <Text
              className="text-center text-2xl font-black text-neutral-950"
              selectable
            >
              打卡成功，+1 条腿
            </Text>
            <Text className="text-center text-sm font-medium text-neutral-500" selectable>
              {gym?.name ?? "岩馆"} 已记录到你的历史里
            </Text>
          </View>
          <View className="w-full max-w-[320px]">
            <PrimaryButton label="返回" icon="arrow-back-outline" onPress={() => router.back()} />
          </View>
        </View>
      ) : isLoading || locationState === "loading" ? (
        <View className="flex-1 items-center justify-center gap-3 px-6">
          <ActivityIndicator color={palette.primary} />
          <Text className="text-center font-medium text-neutral-500" selectable>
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
            padding: 20,
            paddingBottom: insets.bottom + 30,
            gap: 20,
          }}
        >
          <View className="gap-2">
            <Text className="text-[30px] font-black text-neutral-950" selectable>
              {gym.name}
            </Text>
            <Text className="text-sm leading-5 text-neutral-500" selectable>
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

          <View
            className="gap-4 rounded-3xl border p-5"
            style={{ backgroundColor: palette.surface, borderColor: palette.line }}
          >
            <View className="gap-1">
              <Text className="text-lg font-black text-neutral-950" selectable>
                今天线路体感
              </Text>
              <Text className="text-sm text-neutral-500" selectable>
                先选体感，再提交打卡
              </Text>
            </View>

            {canChooseFeel ? (
              <View className="gap-3">
                {FEEL_OPTIONS.map((option) => (
                  <FeelOption
                    key={option.value}
                    option={option}
                    selected={selectedFeel === option.value}
                    disabled={submitting}
                    onPress={() => setSelectedFeel(option.value)}
                  />
                ))}
              </View>
            ) : (
              <View
                className="rounded-2xl px-4 py-4"
                style={{ backgroundColor: palette.softSurface }}
              >
                <Text className="text-center text-sm font-semibold text-neutral-600" selectable>
                  请先确认现场位置，再选择体感完成打卡
                </Text>
              </View>
            )}

            {errorMessage ? (
              <View className="rounded-2xl bg-red-50 p-3">
                <Text className="text-sm font-semibold text-red-600" selectable>
                  {errorMessage}
                </Text>
              </View>
            ) : null}

            <PrimaryButton
              label="提交打卡"
              icon="checkmark-circle-outline"
              onPress={handleSubmit}
              disabled={!canChooseFeel || !selectedFeel}
              loading={submitting}
            />
          </View>
        </ScrollView>
      )}
    </View>
  );
}

function FeelOption({
  option,
  selected,
  disabled,
  onPress,
}: {
  option: (typeof FEEL_OPTIONS)[number];
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      className="min-h-[76px] flex-row items-center gap-3 rounded-2xl border p-4"
      style={{
        borderColor: selected ? option.color : palette.line,
        backgroundColor: selected ? option.backgroundColor : palette.surface,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      <View
        className="h-11 w-11 items-center justify-center rounded-2xl"
        style={{ backgroundColor: option.backgroundColor }}
      >
        <Ionicons name={option.icon} size={23} color={option.color} />
      </View>
      <View className="flex-1 gap-1">
        <Text className="text-base font-black" style={{ color: option.color }} selectable>
          {option.label}
        </Text>
        <Text className="text-sm text-neutral-500" selectable>
          {option.description}
        </Text>
      </View>
      <Ionicons
        name={selected ? "checkmark-circle" : "ellipse-outline"}
        size={22}
        color={selected ? option.color : palette.faint}
      />
    </Pressable>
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
      <View
        className="gap-4 rounded-3xl border p-5"
        style={{ backgroundColor: palette.primarySoft, borderColor: "#b9d0c4" }}
      >
        <View className="flex-row items-center gap-3">
          <View
            className="h-14 w-14 items-center justify-center rounded-2xl"
            style={{ backgroundColor: palette.primary }}
          >
            <Ionicons name="shield-checkmark" size={30} color="#ffffff" />
          </View>
          <View className="flex-1 gap-1">
            <Text className="text-lg font-black" style={{ color: palette.primary }} selectable>
              已确认你在现场
            </Text>
            <Text className="text-sm font-semibold" style={{ color: palette.primary }} selectable>
              {gymName} · 距离 {formatDistance(distance)}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  const denied = permissionState === "denied";

  return (
    <View
      className="gap-4 rounded-3xl border p-5"
      style={{ backgroundColor: palette.amberSoft, borderColor: "#fde68a" }}
    >
      <View className="flex-row items-center gap-3">
        <View className="h-14 w-14 items-center justify-center rounded-2xl bg-amber-500">
          <Ionicons name="alert" size={30} color="#ffffff" />
        </View>
        <View className="flex-1 gap-1">
          <Text className="text-lg font-black text-amber-900" selectable>
            无法自动验证位置
          </Text>
          <Text className="text-sm font-semibold text-amber-800" selectable>
            {distance === null ? "无法获取距离" : `距离 ${formatDistance(distance)}`}
          </Text>
        </View>
      </View>

      {denied ? (
        <SecondaryButton
          label="去设置开启定位"
          icon="settings-outline"
          onPress={() => Linking.openSettings()}
        />
      ) : null}

      <PrimaryButton
        label={manualConfirmed ? "已手动确认在现场" : "我确实在现场"}
        icon={manualConfirmed ? "checkmark-circle-outline" : "hand-left-outline"}
        onPress={onManualConfirm}
        disabled={manualConfirmed}
      />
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
      <Ionicons name={icon} size={36} color={palette.faint} />
      <Text className="text-center text-neutral-500" selectable>
        {message}
      </Text>
      <View className="w-full max-w-[260px]">
        <PrimaryButton label={actionLabel} onPress={onAction} />
      </View>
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
