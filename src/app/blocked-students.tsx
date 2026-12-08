import ResponsiveGrid from "@/components/ResponsiveGrid";
import { useCallback, useRef, useState } from "react";
import { router } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import { AppButton, AppCard, SectionTitle } from "@/components/AppUI";
import ResponsiveScreen from "@/components/ResponsiveScreen";
import SafetyDialog from "@/components/SafetyDialog";
import { useFocusedPoll } from "@/hooks/use-focused-poll";
import { BlockedStudent, getBlockedStudents, unblockStudent } from "@/services/studentSafetyService";
import { colors } from "@/theme/colors";
export default function BlockedStudents() {
  const load = useCallback(() => getBlockedStudents(), []);
  const { data, loading, error, refresh } = useFocusedPoll(load);
  const [selected, setSelected] = useState<BlockedStudent | null>(null);
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const busy = useRef(false);
  const close = () => { if (!busy.current) { setSelected(null); setActionError(""); } };
  async function unblock() {
    if (!selected || busy.current) return;
    busy.current = true; setSaving(true); setActionError("");
    try { await unblockStudent(selected.blockedUserId); setSelected(null); setNotice("Student unblocked. Your previous friendship has not been restored."); refresh(); }
    catch (e) { setActionError(e instanceof Error ? e.message : "Unable to unblock student."); }
    finally { busy.current = false; setSaving(false); }
  }
  return <ResponsiveScreen>
    <View style={{ alignSelf: "flex-start" }}><AppButton title="← Privacy settings" variant="outline" onPress={() => router.navigate("/student-home")} /></View>
    <View style={{ marginTop: 28 }}><SectionTitle title="Blocked students" subtitle="Manage who can contact you. Unblocking does not restore friendships." /></View>
    {!!notice && <Text accessibilityRole="alert" style={{ color: colors.accent, marginBottom: 16 }}>{notice}</Text>}
    {loading && <ActivityIndicator color={colors.accent} />}
    {!!error && <View style={{ gap: 12 }}><Text accessibilityRole="alert" style={{ color: colors.danger }}>{error}</Text><AppButton title="Try Again" onPress={refresh} /></View>}
    {!loading && !error && data?.length === 0 && <Text style={{ color: colors.textSecondary }}>You have no blocked students.</Text>}
    <ResponsiveGrid>{data?.map(student => <View key={student.blockId}><AppCard>
      <Text style={{ color: colors.text, fontSize: 18, fontWeight: "700" }}>{student.fullName || student.userName}</Text>
      <Text style={{ color: colors.textSecondary, marginVertical: 12 }}>@{student.userName}</Text>
      <AppButton title="Unblock" variant="outline" onPress={() => { setActionError(""); setSelected(student); }} />
    </AppCard></View>)}</ResponsiveGrid>
    {selected && <SafetyDialog title={`Unblock ${selected.fullName || selected.userName}?`} onClose={close}>
      <Text style={{ color: colors.textSecondary }}>They may discover and contact you again according to your privacy settings. Your friendship will not be restored.</Text>
      {!!actionError && <Text accessibilityRole="alert" style={{ color: colors.danger }}>{actionError}</Text>}
      <AppButton title="Confirm unblock" loading={saving} onPress={() => void unblock()} />
      <AppButton title="Cancel" variant="outline" disabled={saving} onPress={close} />
    </SafetyDialog>}
  </ResponsiveScreen>;
}
