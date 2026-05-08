import { router, Stack, useLocalSearchParams } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function CheckinPlaceholderScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ gymId?: string | string[] }>();
  const gymId = Array.isArray(params.gymId) ? params.gymId[0] : params.gymId;

  return (
    <View
      className="flex-1 bg-white px-5"
      style={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }}
    >
      <Stack.Screen options={{ title: "打卡" }} />
      <View className="flex-1 items-center justify-center gap-5">
        <Text className="text-center text-xl font-semibold text-neutral-950" selectable>
          打卡占位 - gymId: {gymId ?? "unknown"}
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="h-12 items-center justify-center rounded-2xl bg-neutral-950 px-8"
        >
          <Text className="text-base font-semibold text-white">返回</Text>
        </Pressable>
      </View>
    </View>
  );
}
