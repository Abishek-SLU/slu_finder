import { useRef, useState } from "react";
import { Switch, Text, View } from "react-native";
import { AppButton, AppInput } from "./AppUI";
import SafetyDialog from "./SafetyDialog";
import { deleteAccount } from "@/services/studentSafetyService";
import { colors } from "@/theme/colors";
export default function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const busy = useRef(false);
  const close = () => { if (!busy.current) { setOpen(false); setPassword(""); setConfirmed(false); setError(""); } };
  async function remove() {
    if (busy.current || !confirmed || !password) return;
    busy.current = true; setLoading(true); setError("");
    try {
      await deleteAccount(password, confirmed);
      setPassword(""); setOpen(false);
      // Clearing the session activates the protected stack's /login redirect.
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to delete account."); }
    finally { busy.current = false; setLoading(false); }
  }
  return <>
    <AppButton title="Delete account" variant="outline" onPress={() => setOpen(true)} />
    {open && <SafetyDialog title="Permanently delete account?" onClose={close}>
      <Text style={{ color: colors.textSecondary }}>Your profile, interests, friendships and related conversations will be removed. An inactive account record remains to prevent username reuse. This cannot be undone.</Text>
      <AppInput label="Current password" accessibilityLabel="Current password" secureTextEntry autoCapitalize="none" autoCorrect={false} value={password} onChangeText={setPassword} editable={!loading} />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}><Switch accessibilityLabel="I understand account deletion is permanent" value={confirmed} onValueChange={setConfirmed} disabled={loading} /><Text style={{ color: colors.text, flex: 1 }}>I understand this is permanent.</Text></View>
      {!!error && <Text accessibilityRole="alert" style={{ color: colors.danger }}>{error}</Text>}
      <AppButton title="Permanently delete my account" disabled={!password || !confirmed} loading={loading} onPress={() => void remove()} />
      <AppButton title="Cancel" variant="outline" disabled={loading} onPress={close} />
    </SafetyDialog>}
  </>;
}
