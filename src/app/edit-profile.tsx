import { useProfile } from "@/context/profile-context";
import { clearToken } from "@/services/authSession";
import { isProfileComplete } from "@/services/profileCompletion";
import React, { useEffect, useState } from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { router } from "expo-router";

import ResponsiveScreen from "../components/ResponsiveScreen";
import {
  AppButton,
  AppCard,
  AppInput,
  SectionTitle,
} from "../components/AppUI";

import {
  updateStudentProfile,
} from "../services/studentService";

import { colors } from "../theme/colors";

export default function EditProfileScreen() {
  const { width } = useWindowDimensions();
  const desktop = width >= 900;
  const { profile, complete, acceptSavedProfile } = useProfile();
  const onboarding = !complete;
  const [bio, setBio] = useState(profile?.bio || "");
  const [program, setProgram] = useState(profile?.program || "");
  const [major, setMajor] = useState(profile?.major || "");
  const [academicYear, setAcademicYear] = useState(profile?.academicYear || "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  // Wait for the new completion guard to commit before navigating.
  useEffect(() => {
    if (saved && complete) router.dismissTo("/student-home");
  }, [saved, complete]);

  async function handleSave() {
    if (saving) return;
    if (!program.trim() || !major.trim() || !academicYear.trim()) {
      setError("Please enter your program, major, and academic year to continue.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const updated = await updateStudentProfile({
        bio: bio.trim(),
        program: program.trim(),
        major: major.trim(),
        academicYear: academicYear.trim(),
        profileImageUrl: profile?.profileImageUrl || null,
      });

      if (!isProfileComplete(updated)) throw new Error("Your profile was not saved completely. Please try again.");
      acceptSavedProfile(updated);
      setSaved(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save profile."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <ResponsiveScreen>
      <Pressable
        style={styles.back}
        onPress={() => { if (onboarding) void clearToken(); else router.dismissTo("/student-home"); }}
        disabled={saving}
      >
        <Text style={styles.backText}>
          {onboarding ? "Log out" : "← Back to Dashboard"}
        </Text>
      </Pressable>

      <SectionTitle
        eyebrow={onboarding ? "WELCOME TO SLU FINDER" : "YOUR ACCOUNT"}
        title={onboarding ? "Complete your profile." : "Edit profile."}
        subtitle={onboarding ? "Add your basic details to join discovery and connect with other students." : "Tell other students a little more about yourself."}
      />

      {!profile ? (
        <AppCard>
          <Text style={styles.error}>
            {error || "Unable to load your profile."}
          </Text>
        </AppCard>
      ) : (
        <AppCard>
          <View style={{ flexDirection: desktop ? "row" : "column", gap: desktop ? 40 : 24 }}>
          <View style={{ flex: desktop ? 1 : undefined, minWidth: 0 }}>
          <Text style={styles.cardTitle}>
            Personal information
          </Text>

          <Text style={styles.cardDescription}>
            Your name and email are connected to your SLU account.
          </Text>

          <View style={styles.readOnly}>
            <Text style={styles.fieldLabel}>FULL NAME</Text>
            <Text style={styles.readOnlyValue}>
              {profile.fullName}
            </Text>
          </View>

          <View style={styles.readOnly}>
            <Text style={styles.fieldLabel}>EMAIL</Text>
            <Text style={styles.readOnlyValue}>
              {profile.email}
            </Text>
          </View>

          </View>
          <View style={{ flex: desktop ? 2 : undefined, minWidth: 0 }}>

          <AppInput
            label="Program *"
            value={program}
            editable={!saving}
            onChangeText={setProgram}
            placeholder="Example: Master's"
          />

          <AppInput
            label="Major *"
            value={major}
            editable={!saving}
            onChangeText={setMajor}
            placeholder="Example: Computer Science"
          />

          <AppInput
            label="Academic Year *"
            value={academicYear}
            editable={!saving}
            onChangeText={setAcademicYear}
            placeholder="Example: Graduate Student"
          />

          <AppInput
            label="About Me (optional)"
            value={bio}
            editable={!saving}
            onChangeText={setBio}
            placeholder="Write something about yourself..."
            multiline
            maxLength={500}
          />

          <Text style={styles.counter}>
            {bio.length}/500 characters
          </Text>

          {error ? (
            <Text style={styles.error}>{error}</Text>
          ) : null}

          <View style={[styles.actions, { flexDirection: desktop ? "row" : "column" }]}>
            <AppButton
              title={onboarding ? "Save & Continue →" : "Save Changes →"}
              variant="accent"
              onPress={handleSave}
              loading={saving}
            />

            {!onboarding && <AppButton
              title="Cancel"
              variant="outline"
              onPress={() => router.dismissTo("/student-home")}
              disabled={saving}
            />}
          </View>
          </View>
          </View>
        </AppCard>
      )}
    </ResponsiveScreen>
  );
}

const styles = StyleSheet.create({
  back: {
    alignSelf: "flex-start",
    marginBottom: 42,
  },
  backText: {
    color: colors.textSecondary,
    fontWeight: "600",
    fontSize: 14,
  },
  loading: {
    marginTop: 50,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "800",
  },
  cardDescription: {
    color: colors.textSecondary,
    lineHeight: 22,
    fontSize: 14,
    marginTop: 10,
    marginBottom: 28,
  },
  readOnly: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  fieldLabel: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    marginBottom: 9,
  },
  readOnlyValue: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "600",
  },
  divider: {
    height: 24,
  },
  counter: {
    color: colors.textMuted,
    fontSize: 12,
    textAlign: "right",
    marginTop: -8,
    marginBottom: 20,
  },
  error: {
    color: colors.danger,
    fontSize: 14,
    marginBottom: 15,
  },
  actions: {
    marginTop: 10,
    gap: 12,
  },
});