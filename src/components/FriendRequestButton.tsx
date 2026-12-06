import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";

import {
    cancelFriendRequest,
    getConnections,
    getIncomingRequests,
    getOutgoingRequests,
    sendFriendRequest,
} from "../services/friendService";

type Props = {
  studentId: string;
};

type FriendState = "NONE" | "INCOMING" | "PENDING" | "CONNECTED";

export default function FriendRequestButton({ studentId }: Props) {
  const [status, setStatus] = useState<FriendState>("NONE");
  const [requestId, setRequestId] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadStatus = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [incoming, outgoing, connections] = await Promise.all([
        getIncomingRequests(),
        getOutgoingRequests(),
        getConnections(),
      ]);

      const connection = connections.find(
        (item) => item.senderId === studentId || item.receiverId === studentId,
      );

      const incomingRequest = incoming.find(
        (item) => item.senderId === studentId,
      );

      const outgoingRequest = outgoing.find(
        (item) => item.receiverId === studentId,
      );

      if (connection) {
        setStatus("CONNECTED");
        setRequestId(connection.requestId);
      } else if (incomingRequest) {
        setStatus("INCOMING");
        setRequestId(incomingRequest.requestId);
      } else if (outgoingRequest) {
        setStatus("PENDING");
        setRequestId(outgoingRequest.requestId);
      } else {
        setStatus("NONE");
        setRequestId("");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load friend status",
      );
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useFocusEffect(
    useCallback(() => {
      void loadStatus();
    }, [loadStatus]),
  );

  async function handlePress() {
    if (saving) return;

    setSaving(true);
    setError("");

    try {
      if (status === "NONE") {
        const result = await sendFriendRequest(studentId);
        setStatus("PENDING");
        setRequestId(result.id);
      } else if (status === "PENDING") {
        await cancelFriendRequest(requestId);
        setStatus("NONE");
        setRequestId("");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      await loadStatus();
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <ActivityIndicator color="#D4FF24" size="small" />;
  }

  const disabled =
    saving || status === "CONNECTED" || status === "INCOMING" || Boolean(error);

  const buttonText =
    status === "CONNECTED"
      ? "Connected"
      : status === "INCOMING"
        ? "Respond in Requests"
        : status === "PENDING"
          ? "Cancel Request"
          : "Send Friend Request";

  return (
    <View style={styles.container}>
      <Pressable
        onPress={handlePress}
        disabled={disabled}
        style={[
          styles.button,
          status === "NONE" && styles.primary,
          status === "PENDING" && styles.pending,
          disabled && styles.disabled,
        ]}
      >
        <Text style={styles.buttonText}>
          {saving ? "Please wait..." : buttonText}
        </Text>
      </Pressable>

      {error ? (
        <View>
          <Text style={styles.error}>{error}</Text>
          <Pressable onPress={() => void loadStatus()}>
            <Text style={styles.retry}>Retry</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
    gap: 8,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: "center",
    backgroundColor: "#283344",
  },
  primary: {
    backgroundColor: "#1558C9",
  },
  pending: {
    backgroundColor: "#343A45",
  },
  disabled: {
    opacity: 0.7,
  },
  buttonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },
  error: {
    color: "#FF8080",
    fontSize: 12,
  },
  retry: {
    color: "#D4FF24",
    fontWeight: "600",
  },
});
