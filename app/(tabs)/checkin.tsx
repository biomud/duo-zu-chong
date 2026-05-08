import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function CheckinScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-1 bg-white px-4"
      style={{ paddingTop: insets.top + 12 }}
    >
      <Text className="text-2xl font-semibold text-neutral-950">打卡</Text>
      <View className="flex-1 items-center justify-center">
        <Text className="text-neutral-400">打卡功能即将上线</Text>
      </View>
    </View>
  );
}
