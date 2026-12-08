import { pageGutter } from "@/theme/layout";
import StudentSafetyActions from "@/components/StudentSafetyActions";
import { AppButton } from "@/components/AppUI";
import ConversationSidebar from "@/components/ConversationSidebar";
import MessagingHeader from "@/components/MessagingHeader";
import WatermarkBackground from "@/components/WatermarkBackground";
import { useProfile } from "@/context/profile-context";
import { useFocusedPoll } from "@/hooks/use-focused-poll";
import {
  getConversations,
  getMessages,
  sendIntendedMessage,
  getPendingMessage,
  startConversation,
  type Message,
  type Conversation,
} from "@/services/messageService";
import { colors } from "@/theme/colors";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  type TextStyle,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function ChatScreen() {
  const params = useLocalSearchParams<{
    friendRequestId?: string;
    conversationId?: string;
  }>();
  const friendId =
    typeof params.friendRequestId === "string" ? params.friendRequestId : "";
  const conversationId =
    typeof params.conversationId === "string" ? params.conversationId : "";
  return (
    <Chat
      key={`${friendId}:${conversationId}`}
      friendId={friendId}
      conversationId={conversationId}
    />
  );
}
function Chat({
  friendId,
  conversationId,
}: {
  friendId: string;
  conversationId: string;
}) {
  const { profile } = useProfile();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const desktop = width >= 900;
  const [draft, setDraft] = useState("");
  const draftRef = useRef("");
  const [inputHeight, setInputHeight] = useState(44);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const busy = useRef(false);
  const focus = useRef(0);
  const active = useRef(false);
  const resolvedId = useRef(conversationId);
  const metadata = useRef<{ value: Conversation; conversations: Conversation[]; fetchedAt: number } | null>(null);
  const starting = useRef<Promise<string> | null>(null);
  useFocusEffect(
    useCallback(() => {
      active.current = true;
      focus.current++;
      return () => {
        active.current = false;
        focus.current++;
      };
    }, []),
  );
  const load = useCallback(async () => {
    if (!resolvedId.current) {
      if (!friendId)
        throw new Error("Choose a connection from Messages to open a chat.");
      // A focus change must not issue a second start while the first is pending.
      starting.current ??= startConversation(friendId)
        .then((c) => c.id)
        .finally(() => {
          starting.current = null;
        });
      resolvedId.current = await starting.current;
    }
    const id = resolvedId.current;
    // Message reads still verify access on every poll; names need less frequent refreshes.
    const messages = await getMessages(id);
    if (!metadata.current || Date.now() - metadata.current.fetchedAt >= 60000) {
      const conversations = await getConversations();
      const conversation = conversations.find((c) => c.conversationId === id);
      if (!conversation) throw new Error("This conversation is no longer available.");
      metadata.current = { value: conversation, conversations, fetchedAt: Date.now() };
    }
    return { messages, conversation: metadata.current.value, conversations: metadata.current.conversations.map((conversation) => {
      const latest = messages[messages.length - 1];
      return conversation.conversationId === id && latest
        ? { ...conversation, lastMessage: latest.messageText, lastMessageOn: latest.createdOn }
        : conversation;
    }) };
  }, [friendId]);
  const { data, loading, error, refresh } = useFocusedPoll(load);
  const pendingMessage = getPendingMessage(data?.conversation.conversationId ?? conversationId);
  const composerText = pendingMessage?.messageText ?? draft;
  async function send() {
    const intendedText = getPendingMessage(resolvedId.current)?.messageText ?? draftRef.current;
    if (busy.current || !data || error || !intendedText.trim()) return;
    busy.current = true;
    setSending(true);
    setSendError("");
    const revision = focus.current;
    const text = intendedText;
    try {
      await sendIntendedMessage(data.conversation.conversationId, text);
      // Clear a successfully submitted draft even if the screen blurred meanwhile.
      if (draftRef.current.trim() === text.trim()) { draftRef.current = ""; setDraft(""); }
      if (active.current && revision === focus.current) refresh();
    } catch (e) {
      setSendError(
        e instanceof Error ? e.message : "Unable to send. Your draft is saved.",
      );
      if (active.current && revision === focus.current) refresh();
    } finally {
      busy.current = false;
      setSending(false);
    }
  }
  const list = useRef<FlatList<Message>>(null);
  const nearBottom = useRef(true);
  const [showLatest, setShowLatest] = useState(false);
  const name = data?.conversation.otherStudentName ||
    data?.conversation.otherStudentUserName || "Conversation";
  const scrollToLatest = () => {
    nearBottom.current = true;
    setShowLatest(false);
    list.current?.scrollToEnd({ animated: false });
  };
  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <WatermarkBackground />
      <View
        style={[
          styles.content,
          {
            paddingHorizontal: pageGutter(width),
            paddingTop: Math.max(insets.top, 8),
            paddingBottom: Math.max(insets.bottom, 8),
          },
        ]}
      >
        <MessagingHeader chat />
        <View style={styles.workspace}>
          {desktop && <ConversationSidebar
            conversations={data?.conversations ?? []}
            selectedId={data?.conversation.conversationId ?? conversationId}
            loading={loading}
          />}
          <View style={[styles.chatPane, desktop && styles.desktopPane]}>
        <View style={styles.chatHeader}>
          <View style={styles.avatar} accessibilityElementsHidden>
            <Text style={styles.initial}>{name.charAt(0).toUpperCase()}</Text>
          </View>
          <View style={styles.heading}>
            <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>{name}</Text>
            <Text style={styles.subtitle}>SLU Finder connection</Text>
          </View>
        {data && <StudentSafetyActions studentId={data.conversation.otherStudentId} name={name} disabled={sending} onBlocked={() => { metadata.current = null; router.replace("/conversations"); }} />}
        </View>
        {loading && (
          <ActivityIndicator
            color={colors.accent}
            accessibilityLabel="Loading messages"
          />
        )}
        {!!error && (
          <View>
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
            <AppButton title="Try Again" onPress={refresh} />
          </View>
        )}
        <View style={styles.history}>
        <FlatList
          ref={list}
          style={styles.list}
          contentContainerStyle={styles.messages}
          extraData={profile?.userId}
          onLayout={() => { if (nearBottom.current) scrollToLatest(); }}
          data={data?.messages ?? []}
          keyExtractor={(item) => item.messageId}
          keyboardShouldPersistTaps="handled"
          onScroll={(event) => {
            const { contentOffset, contentSize, layoutMeasurement } =
              event.nativeEvent;
            nearBottom.current =
              contentSize.height - contentOffset.y - layoutMeasurement.height <
              80;
            setShowLatest(!nearBottom.current);
          }}
          scrollEventThrottle={100}
          onContentSizeChange={() => {
            if (nearBottom.current)
              list.current?.scrollToEnd({ animated: false });
          }}
          ListEmptyComponent={
            !loading && !error ? (
              <Text style={styles.muted}>
                No messages yet. Send a hello to start the conversation.
              </Text>
            ) : undefined
          }
          renderItem={({ item, index }) => {
            const previous = data?.messages[index - 1];
            const date = new Date(item.createdOn);
            const newDay = !previous || new Date(previous.createdOn).toDateString() !== date.toDateString();
            const grouped = !newDay && previous?.senderId === item.senderId &&
              date.getTime() - new Date(previous.createdOn).getTime() < 5 * 60 * 1000;
            const own = item.senderId === profile?.userId;
            return (
              <View style={[styles.messageRow, { marginTop: grouped ? 3 : 7 }]}>
                {newDay && <Text style={styles.date}>{date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}</Text>}
                <View style={[styles.bubble, desktop && { maxWidth: 760 }, own ? styles.sent : styles.received]}>
                {!grouped && <Text style={[styles.sender, own && styles.ownSender]}>
                  {own ? "You" : item.senderName || item.senderUserName}
                </Text>}
                <Text selectable style={styles.message}>
                  {item.messageText}
                </Text>
                <Text style={styles.time}>
                  {date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
                </Text>
                </View>
              </View>
            );
          }}
        />
        {showLatest && <Pressable accessibilityRole="button" accessibilityLabel="Jump to latest message" onPress={scrollToLatest} style={styles.latest}>
          <Text style={styles.latestText}>Latest messages ↓</Text>
        </Pressable>}
        </View>
        {!!sendError && (
          <Text accessibilityRole="alert" style={styles.error}>
            {sendError} Retry uses the same message ID to prevent duplicates.
          </Text>
        )}
        {!!pendingMessage && !sending && <Text accessibilityRole="alert" style={styles.error}>Message not confirmed. Press Retry to safely resend the original message.</Text>}
        <View style={styles.composerArea}>
        <View style={styles.composer}>
          <TextInput
            accessibilityLabel="Message"
            placeholder="Write a message…"
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={1}
            onContentSizeChange={(event) => {
              if (Platform.OS !== "web") setInputHeight(Math.max(44, Math.min(120, event.nativeEvent.contentSize.height)));
            }}
            maxLength={2000}
            value={composerText}
            onChangeText={value => { draftRef.current = value; setDraft(value); }}
            editable={!sending && !pendingMessage && !!data && !error}
            style={[styles.input, Platform.OS === "web"
              ? ({ fieldSizing: "content" } as TextStyle)
              : { height: composerText ? inputHeight : 44 }]}

          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={pendingMessage ? "Retry message" : "Send message"}
            accessibilityState={{ disabled: sending || !data || !!error || !composerText.trim(), busy: sending }}
            disabled={sending || !data || !!error || !composerText.trim()}
            onPress={() => void send()}
            style={({ pressed }) => [styles.send, (sending || !data || !!error || !composerText.trim()) && styles.sendDisabled, pressed && { opacity: 0.8 }]}
          >
            {sending ? <ActivityIndicator color={colors.background} /> : <Text style={[styles.sendText, pendingMessage && { fontSize: 12 }]}>{pendingMessage ? "Retry" : "↑"}</Text>}
          </Pressable>
        </View>
        {composerText.length > 0 && <Text style={styles.counter}>{composerText.length}/2000</Text>}
        </View>
      </View>
      </View>
      </View>
    </KeyboardAvoidingView>
  );
}
const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 0, backgroundColor: colors.background },
  content: { flex: 1, minHeight: 0, width: "100%" },
  workspace: { flex: 1, minHeight: 0, flexDirection: "row" },
  chatPane: { flex: 1, minWidth: 0, minHeight: 0 },
  desktopPane: { paddingLeft: 20 },
  chatHeader: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 12, flexShrink: 0, borderBottomWidth: 1, borderColor: colors.border },
  avatar: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  initial: { color: colors.text, fontSize: 21, fontWeight: "800" },
  heading: { flex: 1, minWidth: 0 },
  title: { color: colors.text, fontSize: 18, fontWeight: "800" },
  subtitle: { color: colors.textSecondary, fontSize: 12, marginTop: 3 },
  badge: { borderRadius: 8, backgroundColor: colors.surfaceAlt, paddingHorizontal: 9, paddingVertical: 6 },
  badgeText: { color: colors.accent, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  history: { flex: 1, minHeight: 0 },
  list: { flex: 1, minHeight: 0 },
  messages: { flexGrow: 1, justifyContent: "flex-end", paddingTop: 14, paddingBottom: 12, paddingHorizontal: 2 },
  messageRow: { flexGrow: 0, flexShrink: 0, width: "100%" },
  date: { color: colors.textSecondary, fontSize: 11, textAlign: "center", marginTop: 2, marginBottom: 8 },
  muted: { color: colors.textSecondary, textAlign: "center", paddingVertical: 24 },
  bubble: { maxWidth: "85%", paddingHorizontal: 13, paddingVertical: 7, borderRadius: 16, gap: 3 },
  sent: { alignSelf: "flex-end", backgroundColor: colors.primary, borderBottomRightRadius: 5 },
  received: { alignSelf: "flex-start", backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, borderBottomLeftRadius: 5 },
  sender: { color: colors.accent, fontSize: 11, fontWeight: "700" },
  ownSender: { color: colors.text },
  message: { color: colors.text, fontSize: 15, lineHeight: 21 },
  time: { color: colors.text, opacity: 0.8, fontSize: 10, alignSelf: "flex-end", marginTop: 2 },
  latest: { position: "absolute", bottom: 8, alignSelf: "center", backgroundColor: colors.surfaceAlt, borderColor: colors.border, borderWidth: 1, borderRadius: 22, paddingHorizontal: 18, minHeight: 44, justifyContent: "center", marginBottom: 8 },
  latestText: { color: colors.accent, fontSize: 12, fontWeight: "700" },
  composerArea: { flexShrink: 0, borderTopWidth: 1, borderColor: colors.border, paddingTop: 6, backgroundColor: colors.background },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 6, padding: 4, borderRadius: 24, backgroundColor: colors.input, borderWidth: 1, borderColor: colors.border },
  input: { flex: 1, minWidth: 0, minHeight: 44, maxHeight: 120, color: colors.text, paddingHorizontal: 12, paddingVertical: 11, fontSize: 15, lineHeight: 22 },
  send: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: colors.accent },
  sendDisabled: { opacity: 0.45 },
  sendText: { color: colors.background, fontSize: 26, fontWeight: "700" },
  counter: { color: colors.textSecondary, fontSize: 10, textAlign: "right", marginTop: 5, marginRight: 12 },
  error: { color: colors.danger, marginVertical: 10 },
});
