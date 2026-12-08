import ResponsiveGrid from "@/components/ResponsiveGrid";
import StudentSafetyActions from "@/components/StudentSafetyActions";
import NetworkNavigation from "@/components/NetworkNavigation";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  AppButton,
  AppCard,
  InterestChip,
  SectionTitle,
} from "../components/AppUI";

import ResponsiveScreen from "../components/ResponsiveScreen";

import {
  DiscoveredStudent,
  discoverStudents,
} from "../services/studentService";

import {
  FriendRequestDetails,
  cancelFriendRequest,
  getConnections,
  getIncomingRequests,
  getOutgoingRequests,
  sendFriendRequest,
} from "../services/friendService";

import { colors } from "../theme/colors";

type FriendStatus = "NONE" | "PENDING" | "INCOMING" | "CONNECTED";

type StudentFriendStatus = {
  status: FriendStatus;
  requestId?: string;
};

export default function ExploreScreen() {

  const [students, setStudents] = useState<DiscoveredStudent[]>([]);
  const [incoming, setIncoming] = useState<FriendRequestDetails[]>([]);
  const [outgoing, setOutgoing] = useState<FriendRequestDetails[]>([]);
  const [connections, setConnections] = useState<FriendRequestDetails[]>([]);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [statusesReady, setStatusesReady] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setStatusesReady(false);

      const [studentData, incomingData, outgoingData, connectionData] =
        await Promise.all([
          discoverStudents(),
          getIncomingRequests(),
          getOutgoingRequests(),
          getConnections(),
        ]);

      setStudents(studentData);
      setIncoming(incomingData);
      setOutgoing(outgoingData);
      setConnections(connectionData);
      setStatusesReady(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load students");
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshFriends = useCallback(async () => {
    const [incomingData, outgoingData, connectionData] = await Promise.all([
      getIncomingRequests(),
      getOutgoingRequests(),
      getConnections(),
    ]);

    setIncoming(incomingData);
    setOutgoing(outgoingData);
    setConnections(connectionData);
    setStatusesReady(true);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData]),
  );

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return students;

    return students.filter((student) =>
      [
        student.fullName,
        student.userName,
        student.major,
        student.program,
        ...(student.sharedInterests || []),
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    );
  }, [students, search]);

  const friendStatuses = useMemo(() => {
    const statuses: Record<string, StudentFriendStatus> = {};

    // Requests sent by logged-in student
    outgoing.forEach((item) => {
      statuses[item.receiverId] = {
        status: "PENDING",
        requestId: item.requestId,
      };
    });

    // Requests received by logged-in student
    incoming.forEach((item) => {
      statuses[item.senderId] = {
        status: "INCOMING",
        requestId: item.requestId,
      };
    });

    // Accepted friends
    connections.forEach((item) => {
      const sender = students.find(
        (student) => student.userId === item.senderId,
      );

      const receiver = students.find(
        (student) => student.userId === item.receiverId,
      );

      if (sender) {
        statuses[sender.userId] = {
          status: "CONNECTED",
          requestId: item.requestId,
        };
      }

      if (receiver) {
        statuses[receiver.userId] = {
          status: "CONNECTED",
          requestId: item.requestId,
        };
      }
    });

    return statuses;
  }, [incoming, outgoing, connections, students]);

  async function handleFriendAction(studentId: string) {
    if (savingId || !statusesReady) return;

    const friend = friendStatuses[studentId];

    if (friend?.status === "CONNECTED" || friend?.status === "INCOMING") {
      return;
    }

    setSavingId(studentId);
    setActionError("");

    try {
      if (friend?.status === "PENDING") {
        if (!friend.requestId) {
          throw new Error("Friend request ID not found");
        }

        await cancelFriendRequest(friend.requestId);
      } else {
        await sendFriendRequest(studentId);
      }

      await refreshFriends();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Unable to update friend request",
      );

      try {
        await refreshFriends();
      } catch {
        setStatusesReady(false);
      }
    } finally {
      setSavingId(null);
    }
  }

  function getButtonText(studentId: string): string {
    if (savingId === studentId) {
      return "Please wait...";
    }

    if (!statusesReady) {
      return "Unavailable";
    }

    const status = friendStatuses[studentId]?.status || "NONE";

    switch (status) {
      case "PENDING":
        return "Cancel Request";

      case "INCOMING":
        return "Respond in Requests";

      case "CONNECTED":
        return "Connected";

      default:
        return "Send Friend Request";
    }
  }

  function getMatchColor(percentage: number): string {
    if (percentage >= 70) {
      return "#22C55E";
    }

    if (percentage >= 40) {
      return "#F59E0B";
    }

    return colors.textMuted;
  }

  return (
    <ResponsiveScreen>
      {/* Navigation */}
      <View style={styles.navbar}>
        <Text style={styles.logo}>
          SLU <Text style={styles.accent}>Finder.</Text>
        </Text>

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <NetworkNavigation />

          <Pressable
            onPress={() => router.replace("/student-home")}
            style={styles.backButton}
          >
            <Text style={styles.backText}>← Dashboard</Text>
          </Pressable>
        </View>
      </View>

      {/* Header */}
      <View style={styles.header}>
        <SectionTitle
          eyebrow="DISCOVER SLU"
          title="Find your people."
          subtitle="Discover students recommended based on your shared interests."
        />
      </View>

      {/* Matching Information */}
      <View style={styles.matchInfoBox}>
        <View style={styles.matchInfoIcon}>
          <Text style={styles.matchIconText}>✦</Text>
        </View>

        <View style={styles.matchInfoContent}>
          <Text style={styles.matchInfoTitle}>
            Personalized Recommendations
          </Text>

          <Text style={styles.matchInfoDescription}>
            Students are ranked using weighted interest similarity. Less common
            shared interests receive more importance.
          </Text>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name, major, or interests..."
          placeholderTextColor={colors.textMuted}
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
        />
      </View>

      {/* Friend Request Errors */}
      {actionError ? (
        <View style={styles.actionErrorBox}>
          <Text style={styles.error}>{actionError}</Text>

          <Pressable
            onPress={() => {
              setActionError("");
              void loadData();
            }}
          >
            <Text style={styles.retryText}>Refresh</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Loading */}
      {loading ? (
        <ActivityIndicator
          size="large"
          color={colors.accent}
          style={styles.loading}
        />
      ) : error ? (
        <AppCard>
          <Text style={styles.error}>{error}</Text>

          <View style={styles.retry}>
            <AppButton title="Try Again" onPress={() => void loadData()} />
          </View>
        </AppCard>
      ) : filteredStudents.length === 0 ? (
        <AppCard>
          <Text style={styles.emptyTitle}>
            {search ? "No matching students." : "No students to discover yet."}
          </Text>

          <Text style={styles.emptyDescription}>
            {search
              ? "Try searching with a different name or interest."
              : "When more SLU students create profiles, they will appear here."}
          </Text>

          {!search && (
            <View style={styles.emptyAction}>
              <AppButton
                title="Manage My Interests →"
                variant="accent"
                onPress={() => router.push("/select-interests")}
              />
            </View>
          )}
        </AppCard>
      ) : (
        <>
          <View style={styles.resultHeader}>
            <Text style={styles.resultCount}>
              {filteredStudents.length} students found
            </Text>

            <Text style={styles.sortLabel}>Best matches first</Text>
          </View>

          {/* Student Cards */}
          <ResponsiveGrid minCardWidth={390}>
            {filteredStudents.map((student) => {
              const friend = friendStatuses[student.userId];

              const status: FriendStatus = friend?.status || "NONE";

              const disabled =
                !statusesReady ||
                savingId !== null ||
                status === "CONNECTED" ||
                status === "INCOMING";

              // Validate matching percentage
              const hasMatchScore =
                typeof student.matchPercentage === "number" &&
                Number.isFinite(student.matchPercentage);

              const matchPercentage = hasMatchScore
                ? Math.min(100, Math.max(0, student.matchPercentage))
                : 0;

              const matchColor = getMatchColor(matchPercentage);

              return (
                <View
                  key={student.userId}
                  style={styles.cardWrapper}
                >
                  <AppCard>
                    {/* Avatar and Match Percentage */}
                    <View style={styles.cardTop}>
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>
                          {student.fullName?.charAt(0).toUpperCase() || "S"}
                        </Text>
                      </View>

                      <View style={styles.matchBadgeNew}>
                        <Text
                          style={[
                            styles.matchPercentage,
                            { color: matchColor },
                          ]}
                        >
                          {hasMatchScore
                            ? `${matchPercentage.toFixed(1)}%`
                            : "N/A"}
                        </Text>

                        <Text style={styles.matchLabel}>INTEREST MATCH</Text>
                      </View>
                    </View>

                    {/* Student Details */}
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                      <Text style={[styles.studentName, { flex: 1 }]}>{student.fullName}</Text>
                    <StudentSafetyActions studentId={student.userId} name={student.fullName || student.userName} disabled={savingId !== null} onBlocked={() => { setStudents(current => current.filter(item => item.userId !== student.userId)); void loadData(); }} />
                    </View>

                    <Text style={styles.username}>@{student.userName}</Text>

                    <Text style={styles.major}>
                      {student.major || student.program || "SLU Student"}
                    </Text>

                    {student.bio ? (
                      <Text style={styles.bio} numberOfLines={3}>
                        {student.bio}
                      </Text>
                    ) : null}

                    {/* Interest Matching */}
                    <View style={styles.matchSection}>
                      <View style={styles.matchHeader}>
                        <Text style={styles.matchTitle}>
                          Interest similarity
                        </Text>

                        <Text
                          style={[styles.matchValue, { color: matchColor }]}
                        >
                          {hasMatchScore
                            ? `${matchPercentage.toFixed(2)}%`
                            : "Unavailable"}
                        </Text>
                      </View>

                      {hasMatchScore && (
                        <View style={styles.matchProgressTrack}>
                          <View
                            style={[
                              styles.matchProgressFill,
                              {
                                width: `${matchPercentage}%`,
                                backgroundColor: matchColor,
                              },
                            ]}
                          />
                        </View>
                      )}

                      <Text style={styles.matchDescription}>
                        {student.sharedInterestCount} shared
                        {" · "}
                        {student.totalInterestCount ?? "—"} student interests
                      </Text>
                    </View>

                    {/* Shared Interests */}
                    <View style={styles.interestSection}>
                      <Text style={styles.interestHeading}>
                        SHARED INTERESTS
                      </Text>

                      <View style={styles.interests}>
                        {(student.sharedInterests || []).length > 0 ? (
                          student.sharedInterests.map((interest) => (
                            <InterestChip
                              key={interest}
                              label={interest}
                              selected
                            />
                          ))
                        ) : (
                          <Text style={styles.noSharedInterests}>
                            No shared interests yet.
                          </Text>
                        )}
                      </View>
                    </View>

                    {/* Friend Request Button */}
                    <View style={styles.friendSection}>
                      <Pressable
                        accessibilityRole="button"
                        disabled={disabled}
                        onPress={() => void handleFriendAction(student.userId)}
                        style={[
                          styles.friendButton,
                          status === "NONE" && styles.sendButton,
                          status === "PENDING" && styles.pendingButton,
                          status === "CONNECTED" && styles.connectedButton,
                          status === "INCOMING" && styles.incomingButton,
                          disabled && styles.disabledButton,
                        ]}
                      >
                        {savingId === student.userId ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <Text style={styles.friendButtonText}>
                            {getButtonText(student.userId)}
                          </Text>
                        )}
                      </Pressable>
                    </View>
                  </AppCard>
                </View>
              );
            })}
          </ResponsiveGrid>

          {/* Footer */}
          <Text style={styles.footer}>
            SLU FINDER / CONNECT THROUGH SHARED INTERESTS
          </Text>
        </>
      )}
    </ResponsiveScreen>
  );
}

const styles = StyleSheet.create({
  navbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  logo: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "900",
  },

  accent: {
    color: colors.accent,
  },

  backButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },

  backText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },

  header: {
    marginTop: 45,
  },

  matchInfoBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.input,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    padding: 18,
    gap: 15,
    marginBottom: 24,
  },

  matchInfoIcon: {
    height: 46,
    width: 46,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },

  matchIconText: {
    fontSize: 23,
    color: colors.accent,
  },

  matchInfoContent: {
    flex: 1,
  },

  matchInfoTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: colors.text,
  },

  matchInfoDescription: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 5,
  },

  searchContainer: {
    marginBottom: 30,
  },

  searchInput: {
    backgroundColor: colors.input,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    minHeight: 56,
    paddingHorizontal: 18,
    fontSize: 15,
  },

  loading: {
    marginTop: 60,
  },

  error: {
    color: colors.danger,
    fontSize: 14,
  },

  retry: {
    maxWidth: 180,
    marginTop: 20,
  },

  retryText: {
    color: colors.accent,
    fontWeight: "700",
    marginTop: 8,
  },

  actionErrorBox: {
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
  },

  emptyTitle: {
    color: colors.text,
    fontSize: 23,
    fontWeight: "800",
  },

  emptyDescription: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 23,
    marginTop: 12,
  },

  emptyAction: {
    maxWidth: 270,
    marginTop: 25,
  },

  resultHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 20,
  },

  resultCount: {
    color: colors.textSecondary,
    fontSize: 14,
  },

  sortLabel: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "700",
  },

  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 18,
  },

  cardWrapper: {
    minWidth: 0,
  },

  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },

  avatar: {
    width: 65,
    height: 65,
    borderRadius: 17,
    backgroundColor: colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },

  avatarText: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "900",
  },

  matchBadgeNew: {
    alignItems: "flex-end",
    justifyContent: "center",
  },

  matchPercentage: {
    fontSize: 29,
    fontWeight: "900",
  },

  matchLabel: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.2,
    marginTop: 3,
  },

  studentName: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "800",
  },

  username: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 5,
  },

  major: {
    color: colors.accent,
    fontSize: 14,
    fontWeight: "600",
    marginTop: 14,
  },

  bio: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
    marginTop: 15,
  },

  matchSection: {
    marginTop: 22,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.input,
  },

  matchHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },

  matchTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "600",
  },

  matchValue: {
    fontSize: 14,
    fontWeight: "800",
  },

  matchProgressTrack: {
    height: 7,
    backgroundColor: colors.border,
    borderRadius: 10,
    overflow: "hidden",
    marginTop: 12,
  },

  matchProgressFill: {
    height: "100%",
    borderRadius: 10,
  },

  matchDescription: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 10,
  },

  interestSection: {
    marginTop: 22,
  },

  interestHeading: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.3,
  },

  interests: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 12,
  },

  noSharedInterests: {
    color: colors.textMuted,
    fontSize: 13,
  },

  friendSection: {
    marginTop: 25,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 20,
  },

  friendButton: {
    minHeight: 45,
    borderRadius: 10,
    paddingHorizontal: 15,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colors.primary,
  },

  sendButton: {
    backgroundColor: "#1558C9",
  },

  pendingButton: {
    backgroundColor: "#343A45",
  },

  connectedButton: {
    backgroundColor: "#246044",
  },

  incomingButton: {
    backgroundColor: "#343A45",
  },

  disabledButton: {
    opacity: 0.7,
  },

  friendButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },

  footer: {
    textAlign: "center",
    color: colors.textMuted,
    fontSize: 10,
    letterSpacing: 1.5,
    marginTop: 55,
    marginBottom: 20,
  },
});
