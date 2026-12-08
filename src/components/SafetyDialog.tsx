import { ReactNode } from "react";
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";
export default function SafetyDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return <Modal transparent animationType="fade" onRequestClose={onClose}>
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.backdrop}>
      <View accessibilityViewIsModal style={styles.card}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  </Modal>;
}
const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "center", alignItems: "center", padding: 24 },
  card: { width: "100%", maxWidth: 520, maxHeight: "90%", backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1, borderColor: colors.border },
  content: { padding: 24, gap: 16 },
  title: { color: colors.text, fontSize: 23, fontWeight: "800" },
});
