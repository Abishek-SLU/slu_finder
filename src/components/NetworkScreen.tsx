import ResponsiveGrid from "@/components/ResponsiveGrid";
import StudentSafetyActions from "./StudentSafetyActions";
import { router } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useProfile } from "../context/profile-context";
import {
  otherStudent,
  useFriendRequests,
  type FriendAction,
} from "../hooks/use-friend-requests";
import { colors } from "../theme/colors";
import { AppCard, SectionTitle } from "./AppUI";
import NetworkNavigation from "./NetworkNavigation";
import ResponsiveScreen from "./ResponsiveScreen";

export default function NetworkScreen({
  section,
}: {
  section: "requests" | "connections";
}) {
  const { profile } = useProfile();
  const userId = profile?.userId ?? "";
  const {
    incoming,
    outgoing,
    connections,
    loading,
    savingId,
    error,
    ready,
    loadRequests,
    handleAction,
  } = useFriendRequests(userId);

  function renderButton(
    title: string,
    requestId: string,
    action: FriendAction,
    primary = false,
  ) {
    const busy = savingId === requestId;

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        accessibilityState={{ disabled: !ready || savingId !== null, busy }}
        disabled={!ready || savingId !== null}
        onPress={() => void handleAction(requestId, action)}
        style={[
          styles.actionButton,
          primary ? styles.primaryButton : styles.secondaryButton,
          (!ready || savingId !== null) && styles.disabled,
        ]}
      >
        {busy ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Text style={styles.buttonText}>{title}</Text>
        )}
      </Pressable>
    );
  }

  return (
    <ResponsiveScreen>
      <View style={styles.navbar}>
        <Text style={styles.logo}>
          SLU <Text style={styles.accent}>Finder.</Text>
        </Text>

        <View style={styles.navActions}>
          <NetworkNavigation active={section} />
          <Pressable
            accessibilityRole="button"
            onPress={() => router.navigate("/student-home")}
            style={styles.backButton}
          >
            <Text style={styles.backText}>← Dashboard</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.header}>
        <SectionTitle
          eyebrow="MY NETWORK"
          title={
            section === "requests" ? "Friend Requests." : "My Connections."
          }
          subtitle={
            section === "requests"
              ? "Accept or reject requests from other SLU students."
              : "Stay connected with SLU students and manage your outgoing requests."
          }
        />
      </View>

      {error ? (
        <AppCard>
          <Text accessibilityRole="alert" style={styles.error}>
            {error}
          </Text>

          <Pressable
            accessibilityRole="button"
            disabled={loading || savingId !== null}
            onPress={() => void loadRequests()}
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>Try Again</Text>
          </Pressable>
        </AppCard>
      ) : null}

      {loading ? (
        <ActivityIndicator
          size="large"
          color={colors.accent}
          style={styles.loading}
        />
      ) : (
        <>
          {section === "requests" ? (
            <>
              {/* Incoming Requests */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  Incoming Requests ({incoming.length})
                </Text>

                {incoming.length === 0 ? (
                  <AppCard>
                    <Text style={styles.emptyText}>
                      You don&apos;t have any incoming requests.
                    </Text>
                  </AppCard>
                ) : (
                  <ResponsiveGrid>{incoming.map((request) => (
                    <View key={request.requestId} style={styles.cardGap}>
                      <AppCard>
                        <View style={styles.studentRow}>
                          <View style={styles.avatar}>
                            <Text style={styles.avatarText}>
                              {request.senderName?.charAt(0).toUpperCase() ||
                                "S"}
                            </Text>
                          </View>

                          <View style={styles.studentInfo}>
                            <Text style={styles.studentName}>
                              {request.senderName}
                            </Text>

                            <Text style={styles.username}>
                              @{request.senderUserName}
                            </Text>

                            <Text style={styles.statusText}>
                              Wants to connect with you
                            </Text>
                          </View>
                        <StudentSafetyActions studentId={request.senderId === userId ? request.receiverId : request.senderId} name={otherStudent(request, userId).name || "student"} disabled={!ready || savingId !== null} onBlocked={() => void loadRequests()} />
                        </View>
                        <View style={styles.actions}>
                          {renderButton(
                            "Accept",
                            request.requestId,
                            "accept",
                            true,
                          )}

                          {renderButton("Reject", request.requestId, "reject")}
                        </View>
                      </AppCard>
                    </View>
                  ))}</ResponsiveGrid>
                )}
              </View>
            </>
          ) : (
            <>
              {/* Accepted Friends */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  My Connections ({connections.length})
                </Text>

                {connections.length === 0 ? (
                  <AppCard>
                    <Text style={styles.emptyText}>
                      No connections yet. Discover students and send a request!
                    </Text>

                    <Pressable
                      onPress={() => router.push("/explore")}
                      style={styles.exploreButton}
                    >
                      <Text style={styles.exploreText}>
                        Discover Students →
                      </Text>
                    </Pressable>
                  </AppCard>
                ) : (
                  <ResponsiveGrid>{connections.map((request) => (
                    <View key={request.requestId} style={styles.cardGap}>
                      <AppCard>
                        <View style={styles.studentRow}>
                          <View style={styles.avatar}>
                            <Text style={styles.avatarText}>
                              {otherStudent(request, userId)
                                .name?.charAt(0)
                                .toUpperCase() || "S"}
                            </Text>
                          </View>

                          <View style={styles.studentInfo}>
                            <Text style={styles.studentName}>
                              {otherStudent(request, userId).name ||
                                "SLU Student"}
                            </Text>

                            <Text style={styles.username}>
                              @{otherStudent(request, userId).username}
                            </Text>
                            <Text style={styles.connectedText}>Connected</Text>
                          </View>
                        <StudentSafetyActions studentId={request.senderId === userId ? request.receiverId : request.senderId} name={otherStudent(request, userId).name || "student"} disabled={!ready || savingId !== null} onBlocked={() => void loadRequests()} />
                        </View>
                        <View style={styles.actions}>
                          <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Message connection"
                            disabled={!ready || savingId !== null}
                            style={[styles.actionButton, styles.primaryButton]}
                            onPress={() =>
                              router.push({
                                pathname: "/chat",
                                params: { friendRequestId: request.requestId },
                              })
                            }
                          >
                            <Text style={styles.buttonText}>Message</Text>
                          </Pressable>
                          {renderButton(
                            "Remove Connection",
                            request.requestId,
                            "remove",
                          )}
                        </View>
                      </AppCard>
                    </View>
                  ))}</ResponsiveGrid>
                )}
              </View>
              {/* Outgoing Requests */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>
                  Outgoing Requests ({outgoing.length})
                </Text>

                {outgoing.length === 0 ? (
                  <AppCard>
                    <Text style={styles.emptyText}>
                      You haven&apos;t sent any pending requests.
                    </Text>
                  </AppCard>
                ) : (
                  <ResponsiveGrid>{outgoing.map((request) => (
                    <View key={request.requestId} style={styles.cardGap}>
                      <AppCard>
                        <View style={styles.studentRow}>
                          <View style={styles.avatar}>
                            <Text style={styles.avatarText}>
                              {request.receiverName?.charAt(0).toUpperCase() ||
                                "S"}
                            </Text>
                          </View>

                          <View style={styles.studentInfo}>
                            <Text style={styles.studentName}>
                              {request.receiverName}
                            </Text>

                            <Text style={styles.username}>
                              @{request.receiverUserName}
                            </Text>

                            <Text style={styles.statusText}>
                              Request Pending
                            </Text>
                          </View>
                        <StudentSafetyActions studentId={request.senderId === userId ? request.receiverId : request.senderId} name={otherStudent(request, userId).name || "student"} disabled={!ready || savingId !== null} onBlocked={() => void loadRequests()} />
                        </View>
                        <View style={styles.actions}>
                          {renderButton(
                            "Cancel Request",
                            request.requestId,
                            "cancel",
                          )}
                        </View>
                      </AppCard>
                    </View>
                  ))}</ResponsiveGrid>
                )}
              </View>
            </>
          )}
        </>
      )}
    </ResponsiveScreen>
  );
}

const styles = StyleSheet.create({
  navbar: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  navActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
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
    marginBottom: 30,
  },
  loading: {
    marginTop: 60,
  },
  section: {
    marginTop: 25,
    marginBottom: 10,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 21,
    fontWeight: "800",
    marginBottom: 18,
  },
  cardGap: {
    marginBottom: 0,
  },
  studentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
  },
  avatar: {
    width: 54,
    height: 54,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    color: colors.text,
    fontSize: 23,
    fontWeight: "900",
  },
  studentInfo: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },
  studentName: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "800",
  },
  username: {
    color: colors.textMuted,
    fontSize: 13,
  },
  statusText: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  connectedText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: "700",
  },
  actions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginTop: 20,
  },
  actionButton: {
    flex: 1,
    minWidth: 110,
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryButton: {
    backgroundColor: colors.primary,
  },
  secondaryButton: {
    backgroundColor: "#343A45",
  },
  disabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  emptyText: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
  exploreButton: {
    marginTop: 20,
    alignSelf: "flex-start",
  },
  exploreText: {
    color: colors.accent,
    fontWeight: "700",
  },
  error: {
    color: colors.danger,
    fontSize: 14,
  },
  retryButton: {
    marginTop: 14,
  },
  retryText: {
    color: colors.accent,
    fontWeight: "700",
  },
});
