import DeleteAccount from "@/components/DeleteAccount";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import {
  AppButton,
  AppCard,
  InterestChip,
  SectionTitle,
} from "../components/AppUI";

import NetworkNavigation from "../components/NetworkNavigation";
import ResponsiveScreen from "../components/ResponsiveScreen";

import {
  getMyInterests,
  getStudentProfile,
  Interest,
  StudentProfile,
  updateProfileVisibility,
} from "../services/studentService";

import { clearToken } from "../services/authSession";
import { colors } from "../theme/colors";

export default function StudentHome() {
  const { width } = useWindowDimensions();
  const desktop = width >= 900;

  const [profile, setProfile] = useState<StudentProfile | null>(null);

  const [interests, setInterests] = useState<Interest[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Privacy settings
  const [updatingVisibility, setUpdatingVisibility] = useState(false);

  const [privacyError, setPrivacyError] = useState("");
  const [privacySuccess, setPrivacySuccess] = useState("");

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      setPrivacyError("");
      setPrivacySuccess("");

      const [profileData, interestData] = await Promise.all([
        getStudentProfile(),
        getMyInterests(),
      ]);

      setProfile(profileData);
      setInterests(interestData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load student details.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData]),
  );

  async function logout() {
    await clearToken();
  }

  // Update profile visibility
  async function handleVisibilityChange(visible: boolean) {
    if (
      !profile ||
      updatingVisibility ||
      typeof profile.profileVisible !== "boolean"
    ) {
      return;
    }

    setUpdatingVisibility(true);
    setPrivacyError("");
    setPrivacySuccess("");

    try {
      const updatedProfile = await updateProfileVisibility(visible);

      setProfile(updatedProfile);

      setPrivacySuccess(
        updatedProfile.profileVisible
          ? "Your profile is now visible."
          : "Your profile is now hidden.",
      );
    } catch (err) {
      setPrivacyError(
        err instanceof Error
          ? err.message
          : "Unable to update profile visibility.",
      );

      // Reload actual server state after a failed request
      try {
        const currentProfile = await getStudentProfile();

        setProfile(currentProfile);
      } catch {
        setPrivacyError("Unable to confirm visibility. Refresh the dashboard.");
      }
    } finally {
      setUpdatingVisibility(false);
    }
  }

  const visibilityAvailable = typeof profile?.profileVisible === "boolean";

  const profileVisible = profile?.profileVisible === true;

  return (
    <ResponsiveScreen>
      {/* Navigation */}

      <View style={styles.topBar}>
        <View>
          <Text style={styles.logo}>SLU Finder</Text>

          <Text style={styles.topSubtitle}>STUDENT DASHBOARD</Text>
        </View>

        <View style={styles.navActions}>
          <NetworkNavigation />

          <Pressable
            accessibilityRole="button"
            onPress={logout}
            style={styles.logout}
          >
            <Text style={styles.logoutText}>Log out →</Text>
          </Pressable>
        </View>
      </View>

      {/* Welcome */}

      <View style={styles.pageHeading}>
        <SectionTitle
          eyebrow="WELCOME BACK"
          title={
            profile?.fullName
              ? `Hey, ${profile.fullName.split(" ")[0]} 👋`
              : "Your Campus Dashboard"
          }
          subtitle="Everything about your SLU community, in one place."
        />
      </View>

      {loading ? (
        <ActivityIndicator
          color={colors.accent}
          size="large"
          style={styles.loading}
        />
      ) : error ? (
        <AppCard>
          <Text style={styles.error}>{error}</Text>

          <View style={styles.retry}>
            <AppButton title="Try Again" onPress={() => void loadData()} />
          </View>
        </AppCard>
      ) : (
        <>
          <View
            style={[
              styles.mainGrid,
              {
                flexDirection: desktop ? "row" : "column",
              },
            ]}
          >
            {/* Main Column */}

            <View style={styles.mainColumn}>
              {/* Profile Card */}

              <AppCard>
                <View style={styles.cardHeader}>
                  <Text style={styles.cardEyebrow}>YOUR PROFILE</Text>

                  <Text style={styles.cardTitle}>About you</Text>
                </View>

                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {profile?.fullName?.charAt(0).toUpperCase() || "S"}
                  </Text>
                </View>

                <Text style={styles.profileName}>
                  {profile?.fullName || "SLU Student"}
                </Text>

                <Text style={styles.profileEmail}>{profile?.email || ""}</Text>

                {visibilityAvailable && (
                  <View
                    style={[
                      styles.visibilityBadge,
                      {
                        borderColor: profileVisible ? "#22C55E" : "#F59E0B",
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.statusDot,
                        {
                          backgroundColor: profileVisible
                            ? "#22C55E"
                            : "#F59E0B",
                        },
                      ]}
                    />

                    <Text
                      style={[
                        styles.visibilityBadgeText,
                        {
                          color: profileVisible ? "#22C55E" : "#F59E0B",
                        },
                      ]}
                    >
                      {profileVisible ? "Visible Profile" : "Hidden Profile"}
                    </Text>
                  </View>
                )}

                <View style={styles.profileDivider} />

                <InfoRow label="Program" value={profile?.program} />

                <InfoRow label="Major" value={profile?.major} />

                <InfoRow label="Academic Year" value={profile?.academicYear} />

                <View style={styles.bioSection}>
                  <Text style={styles.infoLabel}>BIO</Text>

                  <Text style={styles.bioText}>
                    {profile?.bio || "Add a short bio about yourself."}
                  </Text>
                </View>

                <View style={styles.cardAction}>
                  <AppButton
                    title="Edit Profile →"
                    onPress={() => router.push("/edit-profile")}
                  />
                </View>
              </AppCard>

              <View style={styles.sideSpace} />

              {/* Privacy Settings */}

              <AppCard>
                <Text style={styles.cardEyebrow}>ACCOUNT SETTINGS</Text>

                <Text style={styles.cardTitle}>Privacy Settings</Text>

                <Text style={styles.cardDescription}>
                  Control how other students discover your profile.
                </Text>

                <View style={styles.privacyDivider} />

                <View style={styles.privacyRow}>
                  <View style={styles.privacyContent}>
                    <Text style={styles.privacyTitle}>Profile visibility</Text>

                    <Text style={styles.privacyDescription}>
                      Allow other students to discover your profile.
                    </Text>
                  </View>

                  {updatingVisibility ? (
                    <ActivityIndicator size="small" color={colors.accent} />
                  ) : (
                    <Switch
                      accessibilityLabel="Profile visibility"
                      value={profileVisible}
                      disabled={updatingVisibility || !visibilityAvailable}
                      onValueChange={(value) =>
                        void handleVisibilityChange(value)
                      }
                      trackColor={{
                        false: "#475569",
                        true: "#22C55E",
                      }}
                      thumbColor="#FFFFFF"
                      ios_backgroundColor="#475569"
                    />
                  )}
                </View>

                <View
                  style={[
                    styles.privacyStatusBox,
                    {
                      borderColor: !visibilityAvailable
                        ? colors.border
                        : profileVisible
                          ? "#22C55E"
                          : "#F59E0B",
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.privacyStatusTitle,
                      {
                        color: !visibilityAvailable
                          ? colors.textMuted
                          : profileVisible
                            ? "#22C55E"
                            : "#F59E0B",
                      },
                    ]}
                  >
                    {!visibilityAvailable
                      ? "Visibility unavailable"
                      : profileVisible
                        ? "Your profile is visible"
                        : "Your profile is hidden"}
                  </Text>

                  <Text style={styles.privacyStatusText}>
                    {!visibilityAvailable
                      ? "Refresh the dashboard to load your privacy settings."
                      : profileVisible
                        ? "Other students can find your profile in their recommendations."
                        : "Your profile will not appear in student discovery or matching recommendations."}
                  </Text>
                </View>

                {privacySuccess ? (
                  <Text style={styles.successMessage}>✓ {privacySuccess}</Text>
                ) : null}

                {privacyError ? (
                  <Text style={styles.privacyError}>{privacyError}</Text>
                ) : null}

                <View style={styles.privacyDivider} />

                <View style={{ gap: 12, marginBottom: 20 }}>
                  <AppButton title="Manage blocked students" variant="outline" onPress={() => router.push("/blocked-students")} />
                  <DeleteAccount />
                </View>
                <Text style={styles.privacyNote}>
                  Changing profile visibility does not remove your existing
                  friends or conversations.
                </Text>
              </AppCard>
            </View>

            {/* Side Column */}

            <View style={styles.sideColumn}>
              {/* Interests Card */}

              <AppCard>
                <Text style={styles.cardEyebrow}>PERSONALIZE</Text>

                <Text style={styles.cardTitle}>Your interests</Text>

                <Text style={styles.cardDescription}>
                  Let others know what you enjoy.
                </Text>

                <View style={styles.interestWrap}>
                  {interests.length > 0 ? (
                    interests.map((interest) => (
                      <InterestChip
                        key={interest.id}
                        label={interest.name}
                        selected
                      />
                    ))
                  ) : (
                    <Text style={styles.emptyText}>
                      No interests selected yet.
                    </Text>
                  )}
                </View>

                <View style={styles.cardAction}>
                  <AppButton
                    title="Manage Interests →"
                    variant="accent"
                    onPress={() => router.push("/select-interests")}
                  />
                </View>
              </AppCard>

              <View style={styles.sideSpace} />

              {/* Discover Card */}

              <View style={styles.discoverCard}>
                <Text style={styles.discoverIcon}>✦</Text>

                <Text style={styles.discoverTitle}>Discover your people.</Text>

                <Text style={styles.discoverDescription}>
                  Meet students, explore shared interests, and build your campus
                  network.
                </Text>

                <View style={{ marginTop: 20 }}>
                  <AppButton
                    title="Explore SLU →"
                    onPress={() => router.push("/explore")}
                  />
                </View>
              </View>
            </View>
          </View>

          <Text style={styles.footer}>
            SLU FINDER / BUILT FOR THE SLU COMMUNITY
          </Text>
        </>
      )}
    </ResponsiveScreen>
  );
}

function InfoRow({ label, value }: { label: string; value?: string | null }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label.toUpperCase()}</Text>

      <Text style={styles.infoValue}>{value || "Not added"}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  navActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },

  topBar: {
    flexWrap: "wrap",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  logo: {
    color: colors.text,
    fontSize: 23,
    fontWeight: "900",
  },

  topSubtitle: {
    color: colors.textMuted,
    fontSize: 10,
    letterSpacing: 2,
    marginTop: 5,
  },

  logout: {
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 10,
  },

  logoutText: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },

  pageHeading: {
    marginTop: 32,
  },

  mainGrid: {
    width: "100%",
    gap: 24,
    alignItems: "flex-start",
  },

  mainColumn: {
    flex: 1.5,
    width: "100%",
    minWidth: 0,
  },

  sideColumn: {
    flex: 1,
    width: "100%",
    minWidth: 0,
  },

  sideSpace: {
    height: 24,
  },

  cardHeader: {
    marginBottom: 20,
  },

  cardEyebrow: {
    color: colors.accent,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
    marginBottom: 10,
  },

  cardTitle: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "800",
  },

  avatar: {
    width: 76,
    height: 76,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },

  avatarText: {
    color: colors.text,
    fontSize: 34,
    fontWeight: "900",
  },

  profileName: {
    color: colors.text,
    fontSize: 23,
    fontWeight: "800",
  },

  profileEmail: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: 6,
  },

  visibilityBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderWidth: 1,
    borderRadius: 20,
    paddingVertical: 7,
    paddingHorizontal: 12,
    marginTop: 14,
  },

  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 10,
  },

  visibilityBadgeText: {
    fontSize: 11,
    fontWeight: "700",
  },

  profileDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 25,
  },

  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },

  infoLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },

  infoValue: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },

  bioSection: {
    marginTop: 24,
  },

  bioText: {
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 23,
    marginTop: 10,
  },

  cardAction: {
    marginTop: 28,
  },

  cardDescription: {
    color: colors.textSecondary,
    fontSize: 14,
    marginTop: 10,
    lineHeight: 22,
  },

  interestWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 24,
  },

  emptyText: {
    color: colors.textMuted,
    fontSize: 14,
  },

  discoverCard: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: 28,
  },

  discoverIcon: {
    color: colors.accent,
    fontSize: 32,
    marginBottom: 24,
  },

  discoverTitle: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "900",
    lineHeight: 36,
  },

  discoverDescription: {
    color: "#E3EBFF",
    fontSize: 14,
    lineHeight: 23,
    marginTop: 14,
  },

  // Privacy settings

  privacyDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 22,
  },

  privacyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 15,
  },

  privacyContent: {
    flex: 1,
  },

  privacyTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },

  privacyDescription: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 7,
  },

  privacyStatusBox: {
    backgroundColor: colors.input,
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    marginTop: 22,
  },

  privacyStatusTitle: {
    fontSize: 14,
    fontWeight: "800",
  },

  privacyStatusText: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 21,
    marginTop: 8,
  },

  privacyNote: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 20,
  },

  successMessage: {
    color: "#22C55E",
    fontSize: 12,
    fontWeight: "600",
    marginTop: 12,
  },

  privacyError: {
    color: colors.danger,
    fontSize: 13,
    marginTop: 12,
  },

  loading: {
    marginTop: 80,
  },

  error: {
    color: colors.danger,
    fontSize: 15,
  },

  retry: {
    maxWidth: 180,
    marginTop: 18,
  },

  footer: {
    color: colors.textMuted,
    fontSize: 10,
    letterSpacing: 2,
    textAlign: "center",
    marginTop: 65,
    marginBottom: 20,
  },
});
