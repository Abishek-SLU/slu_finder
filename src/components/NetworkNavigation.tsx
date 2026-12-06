import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { colors } from "../theme/colors";

type Props = { active?: "requests" | "connections" | "messages" };

export default function NetworkNavigation({ active }: Props) {
  const { width } = useWindowDimensions();
  const compact = width < 600;
  return (
    <View style={styles.nav}>
      {(
        [
          {
            key: "messages",
            label: "Messages",
            route: "/conversations",
            icon: { ios: "message", android: "chat", web: "chat" },
          },
          {
            key: "requests",
            label: "Friend Requests",
            route: "/friend-requests",
            icon: {
              ios: "bell",
              android: "notifications",
              web: "notifications",
            },
          },
          {
            key: "connections",
            label: "My Connections",
            route: "/my-connections",
            icon: { ios: "person.2", android: "group", web: "group" },
          },
        ] as const
      ).map((item) => (
        <Pressable
          key={item.key}
          accessibilityRole="button"
          accessibilityLabel={item.label}
          accessibilityState={{ selected: active === item.key }}
          onPress={() => {
            if (active !== item.key) router.navigate(item.route);
          }}
          style={({ pressed }) => [
            styles.button,
            active === item.key && styles.selected,
            pressed && styles.pressed,
          ]}
        >
          <SymbolView name={item.icon} size={22} tintColor={colors.accent} />
          {!compact && <Text style={styles.label}>{item.label}</Text>}
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  button: {
    minHeight: 46,
    minWidth: 46,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  selected: { borderColor: colors.accent },
  pressed: { opacity: 0.7 },
  label: { color: colors.text, fontSize: 13, fontWeight: "700" },
});
