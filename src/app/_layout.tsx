import { ProfileProvider, useProfile } from "@/context/profile-context";
import { AppButton } from "@/components/AppUI";
import { clearToken } from "@/services/authSession";
import { DarkTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { ActivityIndicator, Text, View } from "react-native";
import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { RegistrationProvider } from "@/context/registration-context";
import { AuthProvider, useAuth } from "@/context/auth-context";
import { colors } from "@/theme/colors";

void SplashScreen.preventAutoHideAsync();

function Navigation() {
  const { token, loading } = useAuth();
  const profile = useProfile();
  if (loading || (token && profile.loading)) {
    return <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: "center" }}><ActivityIndicator color={colors.accent} accessibilityLabel="Loading session" /></View>;
  }
  if (token && profile.error) {
    return <View style={{ flex: 1, backgroundColor: colors.background, justifyContent: "center", padding: 24, gap: 20 }}>
      <AnimatedSplashOverlay />
      <Text style={{ color: colors.text }}>We couldn’t check your profile. Please try again.</Text>
      <Text style={{ color: colors.textSecondary }}>{profile.error}</Text>
      <AppButton title="Try Again" onPress={profile.retry} />
      <AppButton title="Log out" variant="outline" onPress={() => { void clearToken(); }} />
    </View>;
  }
  return (
    <>
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!token} redirectTo={profile.complete ? "/student-home" : "/edit-profile"}>
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
          <Stack.Screen name="register" />
          <Stack.Screen name="verify-otp" />
        </Stack.Protected>
        <Stack.Protected guard={!!token} redirectTo="/login">
          <Stack.Screen name="edit-profile" />
          <Stack.Protected guard={profile.complete} redirectTo="/edit-profile">
            <Stack.Screen name="student-home" />
            <Stack.Screen name="blocked-students" />
            <Stack.Screen name="explore" />
            <Stack.Screen name="friend-requests" />
            <Stack.Screen name="my-connections" />
            <Stack.Screen name="conversations" />
            <Stack.Screen name="chat" />
            <Stack.Screen name="select-interests" />
          </Stack.Protected>
        </Stack.Protected>
      </Stack>
    </>
  );
}

function SessionNavigation() {
  const { token } = useAuth();
  return <ProfileProvider key={token ?? "signed-out"} token={token}><Navigation /></ProfileProvider>;
}

export default function RootLayout() {
  return (
    <ThemeProvider value={DarkTheme}>
      <AuthProvider>
        <RegistrationProvider><SessionNavigation /></RegistrationProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
