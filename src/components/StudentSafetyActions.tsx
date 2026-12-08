import { useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { AppButton, AppInput, InterestChip } from "./AppUI";
import SafetyDialog from "./SafetyDialog";
import { blockStudent, reportStudent, reportCategories, ReportCategory } from "@/services/studentSafetyService";
import { colors } from "@/theme/colors";
export default function StudentSafetyActions({ studentId, name, onBlocked, disabled = false }: { studentId: string; name: string; onBlocked: () => void; disabled?: boolean }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [action, setAction] = useState<"block" | "report" | null>(null);
  const [category, setCategory] = useState<ReportCategory>("HARASSMENT");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const close = () => { if (!busy.current) { setMenuOpen(false); setNotice(""); setAction(null); setDescription(""); setError(""); } };
  async function submit() {
    if (busy.current || !action) return;
    busy.current = true; setLoading(true); setError("");
    try {
      if (action === "block") await blockStudent(studentId);
      else await reportStudent(studentId, category, description);
      setAction(null); setDescription("");
      if (action === "block") { setMenuOpen(false); onBlocked(); }
      else setNotice("Report submitted. Thank you for helping keep SLU Finder safe.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to complete this action."); }
    finally { busy.current = false; setLoading(false); }
  }
  return <View style={styles.root}>
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`More options for ${name}`}
      accessibilityHint="Open block and report options"
      accessibilityState={{ disabled: disabled || !studentId, expanded: menuOpen }}
      disabled={disabled || !studentId}
      onPress={() => { setNotice(""); setMenuOpen(true); }}
      style={({ pressed }) => [styles.trigger, pressed && styles.triggerPressed, (disabled || !studentId) && styles.disabled]}
    >
      <Text style={styles.dots}>⋯</Text>
    </Pressable>
    {menuOpen && <SafetyDialog title={notice ? "Report received" : action ? `${action === "block" ? "Block" : "Report"} ${name}?` : name} onClose={close}>
      {notice ? <>
        <Text accessibilityRole="alert" style={styles.description}>{notice}</Text>
        <AppButton title="Done" onPress={close} />
      </> : !action ? <>
        <Text style={styles.eyebrow}>PRIVACY & SAFETY</Text>
        <View style={styles.menu}>
          <Pressable accessibilityRole="button" onPress={() => setAction("report")} style={({ pressed }) => [styles.menuRow, pressed && styles.triggerPressed]}>
            <View style={styles.icon}><Text style={styles.iconText}>⚑</Text></View>
            <View style={styles.menuCopy}><Text style={styles.menuTitle}>Report student</Text><Text style={styles.description}>Let us know about a concern</Text></View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
          <View style={styles.divider} />
          <Pressable accessibilityRole="button" onPress={() => setAction("block")} style={({ pressed }) => [styles.menuRow, pressed && styles.triggerPressed]}>
            <View style={styles.icon}><Text style={[styles.iconText, styles.danger]}>⊘</Text></View>
            <View style={styles.menuCopy}><Text style={[styles.menuTitle, styles.danger]}>Block student</Text><Text style={styles.description}>End your connection and contact</Text></View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        </View>
        <AppButton title="Close" variant="outline" onPress={close} />
      </> : <>
      <Text style={{ color: colors.textSecondary }}>{action === "block" ? "Blocking closes your friendship and prevents further contact. Unblocking will not restore the friendship." : "Choose a category and describe what happened. Reporting does not automatically block this student."}</Text>
      {action === "report" && <>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>{reportCategories.map(value => <InterestChip key={value} label={value.replace(/_/g, " ")} selected={category === value} onPress={loading ? undefined : () => setCategory(value)} />)}</View>
        <AppInput label="Description" accessibilityLabel="Report description" multiline value={description} onChangeText={setDescription} editable={!loading} />
      </>}
      {!!error && <Text accessibilityRole="alert" style={{ color: colors.danger }}>{error}</Text>}
      <AppButton title={action === "block" ? "Confirm block" : "Submit report"} loading={loading} disabled={action === "report" && !description.trim()} onPress={() => void submit()} />
      <AppButton title="Cancel" variant="outline" disabled={loading} onPress={close} />
      </>}
    </SafetyDialog>}
  </View>;
}

const styles = StyleSheet.create({
  root: { flexShrink: 0 },
  trigger: { width: 44, height: 44, borderRadius: 14, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  triggerPressed: { backgroundColor: colors.surfaceAlt },
  disabled: { opacity: 0.4 },
  dots: { color: colors.textSecondary, fontSize: 27, lineHeight: 30, fontWeight: "700" },
  eyebrow: { color: colors.accent, fontSize: 11, letterSpacing: 1.8, fontWeight: "800" },
  menu: { borderWidth: 1, borderColor: colors.border, borderRadius: 16, overflow: "hidden" },
  menuRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, minHeight: 84 },
  menuCopy: { flex: 1, gap: 5 },
  menuTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
  description: { color: colors.textSecondary, fontSize: 13, lineHeight: 20 },
  icon: { width: 38, height: 38, borderRadius: 12, backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center" },
  iconText: { color: colors.text, fontSize: 24 },
  danger: { color: colors.danger },
  chevron: { color: colors.textMuted, fontSize: 24 },
  divider: { height: 1, backgroundColor: colors.border, marginHorizontal: 16 },
});
