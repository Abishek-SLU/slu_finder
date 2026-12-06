import { colors } from "@/theme/colors";
import { router } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { AppButton } from "./AppUI";
import NetworkNavigation from "./NetworkNavigation";
export default function MessagingHeader({ chat = false }: { chat?: boolean }) {
  return (
    <View style={[styles.header, chat && styles.chatHeader]}>
      <Text style={styles.brand}>
        SLU <Text style={{ color: colors.accent }}>Finder.</Text>
      </Text>
      <View style={styles.actions}>
        <NetworkNavigation active="messages" />
        <AppButton
          title={chat ? "← Conversations" : "← Dashboard"}
          variant="outline"
          onPress={() =>
            router.navigate(chat ? "/conversations" : "/student-home")
          }
        />
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  chatHeader: { paddingBottom: 8, gap: 8 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  brand: { color: colors.text, fontWeight: "900", fontSize: 24 },
});
