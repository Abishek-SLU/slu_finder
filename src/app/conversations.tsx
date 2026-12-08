import ResponsiveGrid from "@/components/ResponsiveGrid";
import { AppButton, AppCard, SectionTitle } from "@/components/AppUI";
import MessagingHeader from "@/components/MessagingHeader";
import ResponsiveScreen from "@/components/ResponsiveScreen";
import { useProfile } from "@/context/profile-context";
import { useFocusedPoll } from "@/hooks/use-focused-poll";
import { otherStudent } from "@/hooks/use-friend-requests";
import { getConnections } from "@/services/friendService";
import { getConversations } from "@/services/messageService";
import { colors } from "@/theme/colors";
import { router } from "expo-router";
import { useCallback } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

export default function ConversationsScreen() {
  const { profile } = useProfile();
  const userId = profile?.userId ?? "";
  const load = useCallback(async () => {
    const [conversations, connections] = await Promise.all([
      getConversations(),
      getConnections(),
    ]);
    return connections
      .filter(
        (c) =>
          c.status === "ACCEPTED" &&
          (c.senderId === userId || c.receiverId === userId),
      )
      .map((connection) => ({
        connection,
        student: otherStudent(connection, userId),
        conversation: conversations.find(
          (c) => c.friendRequestId === connection.requestId,
        ),
      }))
      .sort(
        (a, b) =>
          (Date.parse(b.conversation?.lastMessageOn ?? "") || 0) -
          (Date.parse(a.conversation?.lastMessageOn ?? "") || 0),
      );
  }, [userId]);
  const { data, loading, error, refresh } = useFocusedPoll(load);
  return (
    <ResponsiveScreen stagger={false}>
      <MessagingHeader />
      <View style={{ marginTop: 28 }}>
        <SectionTitle
          eyebrow="MY NETWORK"
          title="Messages."
          subtitle="A conversation starts with a connection."
        />
      </View>
      {loading && (
        <ActivityIndicator
          color={colors.accent}
          accessibilityLabel="Loading conversations"
        />
      )}
      {!!error && (
        <AppCard>
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>
          <AppButton title="Try Again" onPress={refresh} />
        </AppCard>
      )}
      {!loading && !error && data?.length === 0 && (
        <AppCard>
          <Text style={styles.preview}>
            No connections yet. Connect with a student to start messaging.
          </Text>
          <AppButton
            title="Explore Students"
            onPress={() => router.navigate("/explore")}
          />
        </AppCard>
      )}
      <ResponsiveGrid>
      {data?.map(({ connection, student, conversation }) => (
        <Pressable
          key={connection.requestId}
          accessibilityRole="button"
          accessibilityLabel={`Message ${student.name || student.username}`}
          onPress={() =>
            router.push({
              pathname: "/chat",
              params: { friendRequestId: connection.requestId },
            })
          }
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
        >
          <View style={styles.avatar}>
            <Text style={styles.name}>
              {(student.name || "S").charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.name}>{student.name || student.username}</Text>
            <Text numberOfLines={1} style={styles.preview}>
              {conversation?.lastMessage || "No messages yet. Say hello!"}
            </Text>
            {!!conversation?.lastMessageOn && (
              <Text style={styles.time}>
                {new Date(conversation.lastMessageOn).toLocaleString()}
              </Text>
            )}
          </View>
          <Text style={{ color: colors.accent }}>→</Text>
        </Pressable>
      ))}
      </ResponsiveGrid>
    </ResponsiveScreen>
  );
}
const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 20,
    minHeight: 112,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginBottom: 0,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  name: { color: colors.text, fontSize: 17, fontWeight: "700" },
  preview: { color: colors.textSecondary, marginVertical: 4 },
  time: { color: colors.textMuted, fontSize: 12 },
  error: { color: colors.danger, marginBottom: 12 },
});
