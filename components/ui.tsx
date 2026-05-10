import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import {
  getStatusColor,
  getStatusLabel,
  type GymStatus,
} from "@/lib/gymStatus";

export const palette = {
  page: "#f6f5f2",
  surface: "#ffffff",
  softSurface: "#eeece6",
  ink: "#17201d",
  muted: "#6f746f",
  faint: "#a7aaa4",
  line: "#e4e1d8",
  primary: "#123c35",
  primarySoft: "#dce8df",
  amberSoft: "#fff4d5",
  dangerSoft: "#fee8e6",
};

export function ScreenTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <View className="gap-1">
      <Text className="text-[32px] font-black text-neutral-950" selectable>
        {title}
      </Text>
      {subtitle ? (
        <Text className="text-sm font-medium text-neutral-500" selectable>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

export function PrimaryButton({
  label,
  icon,
  onPress,
  disabled,
  loading,
}: {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      className="h-14 flex-row items-center justify-center gap-2 rounded-2xl px-5"
      style={{ backgroundColor: disabled ? palette.faint : palette.primary }}
    >
      {loading ? (
        <ActivityIndicator color="#ffffff" />
      ) : icon ? (
        <Ionicons name={icon} size={19} color="#ffffff" />
      ) : null}
      <Text className="text-base font-black text-white">{label}</Text>
    </Pressable>
  );
}

export function SecondaryButton({
  label,
  icon,
  onPress,
  disabled,
}: {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className="h-12 flex-row items-center justify-center gap-2 rounded-2xl border px-4"
      style={{
        backgroundColor: palette.surface,
        borderColor: palette.line,
        opacity: disabled ? 0.55 : 1,
      }}
    >
      {icon ? <Ionicons name={icon} size={18} color={palette.ink} /> : null}
      <Text className="text-sm font-bold" style={{ color: palette.ink }}>
        {label}
      </Text>
    </Pressable>
  );
}

export function StatusBadge({
  status,
  compact,
}: {
  status: GymStatus;
  compact?: boolean;
}) {
  const color = getStatusColor(status);
  return (
    <View
      className="flex-row items-center gap-1.5 rounded-full border px-3 py-1"
      style={{ borderColor: `${color}33`, backgroundColor: `${color}18` }}
    >
      <View className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
      <Text className="text-xs font-black" style={{ color }}>
        {compact ? getStatusLabel(status) : `${getStatusLabel(status)} · ${getDecisionLabel(status)}`}
      </Text>
    </View>
  );
}

export function SectionTitle({
  title,
  action,
}: {
  title: string;
  action?: ReactNode;
}) {
  return (
    <View className="flex-row items-center justify-between gap-3">
      <Text className="text-lg font-black text-neutral-950" selectable>
        {title}
      </Text>
      {action}
    </View>
  );
}

export function MetricPill({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View
      className="min-h-[72px] flex-1 justify-between rounded-2xl border px-3 py-3"
      style={{ backgroundColor: palette.softSurface, borderColor: palette.line }}
    >
      <Text className="text-xs font-semibold text-neutral-500" selectable>
        {label}
      </Text>
      <Text
        className="text-base font-black text-neutral-950"
        selectable
        numberOfLines={2}
        adjustsFontSizeToFit
      >
        {value}
      </Text>
    </View>
  );
}

export function EmptyPanel({
  icon,
  text,
  loading,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
  loading?: boolean;
}) {
  return (
    <View
      className="items-center justify-center gap-2 rounded-3xl border px-5 py-12"
      style={{ backgroundColor: palette.surface, borderColor: palette.line }}
    >
      {loading ? (
        <ActivityIndicator color={palette.primary} />
      ) : (
        <Ionicons name={icon} size={26} color={palette.faint} />
      )}
      <Text className="text-center text-sm font-medium text-neutral-400" selectable>
        {text}
      </Text>
    </View>
  );
}

export function getDecisionLabel(status: GymStatus): string {
  switch (status) {
    case "fresh":
      return "值得冲";
    case "half":
      return "可观望";
    case "risk":
      return "先确认";
  }
}
