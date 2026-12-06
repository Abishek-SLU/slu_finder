import { type Conversation } from "@/services/messageService";
import { colors } from "@/theme/colors";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

// Uses the chat's existing metadata read; no separate polling loop.
export default function ConversationSidebar({ conversations, selectedId, loading }: {
  conversations: Conversation[]; selectedId: string; loading: boolean;
}) {
  const [query, setQuery] = useState("");
  const items = conversations.filter(c =>
    `${c.otherStudentName} ${c.otherStudentUserName}`.toLowerCase().includes(query.trim().toLowerCase())
  ).sort((a, b) => (Date.parse(b.lastMessageOn ?? "") || 0) - (Date.parse(a.lastMessageOn ?? "") || 0));
  return <View style={styles.sidebar}>
    <Text accessibilityRole="header" style={styles.title}>Messages</Text>
    <TextInput accessibilityLabel="Search conversations" placeholder="Search conversations…" placeholderTextColor={colors.textSecondary} value={query} onChangeText={setQuery} style={styles.search} />
    {loading && <ActivityIndicator color={colors.accent} accessibilityLabel="Loading conversations" />}
    <FlatList data={items} keyExtractor={item => item.conversationId} style={styles.list}
      ListEmptyComponent={!loading ? <Text style={styles.empty}>{query ? "No matching conversations." : "No conversations yet."}</Text> : undefined}
      renderItem={({ item }) => {
        const name = item.otherStudentName || item.otherStudentUserName;
        const selected = item.conversationId === selectedId;
        return <Pressable accessibilityRole="button" accessibilityLabel={`Open conversation with ${name}`} accessibilityState={{ selected }}
          onPress={() => { if (!selected) router.replace({ pathname: "/chat", params: { conversationId: item.conversationId } }); }}
          style={({ pressed }) => [styles.row, selected && styles.selected, pressed && { opacity: 0.75 }]}>
          <View style={styles.avatar}><Text style={styles.initial}>{name.charAt(0).toUpperCase()}</Text></View>
          <View style={styles.details}>
            <Text numberOfLines={1} style={styles.name}>{name}</Text>
            <Text numberOfLines={1} style={styles.preview}>{item.lastMessage || "Say hello!"}</Text>
          </View>
        </Pressable>;
      }} />
    <Pressable accessibilityRole="button" onPress={() => router.navigate("/conversations")} style={styles.all}>
      <Text style={styles.link}>All connections →</Text>
    </Pressable>
  </View>;
}
const styles = StyleSheet.create({
  sidebar: { width: 280, flexShrink: 0, borderRightWidth: 1, borderColor: colors.border, paddingRight: 16, paddingTop: 16 },
  title: { color: colors.text, fontSize: 19, fontWeight: "800", marginBottom: 12 },
  search: { minHeight: 44, borderRadius: 10, backgroundColor: colors.input, color: colors.text, paddingHorizontal: 12, fontSize: 13, marginBottom: 12 },
  list: { flex: 1, minHeight: 0 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: "transparent", marginBottom: 4 },
  selected: { backgroundColor: colors.surfaceAlt, borderColor: colors.primary },
  avatar: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  initial: { color: colors.text, fontWeight: "800", fontSize: 16 },
  details: { flex: 1, minWidth: 0 },
  name: { color: colors.text, fontSize: 14, fontWeight: "700" },
  preview: { color: colors.textSecondary, fontSize: 12, marginTop: 4 },
  empty: { color: colors.textSecondary, fontSize: 13, paddingVertical: 16 },
  all: { minHeight: 44, justifyContent: "center", borderTopWidth: 1, borderColor: colors.border },
  link: { color: colors.accent, fontSize: 13, fontWeight: "700" },
});
