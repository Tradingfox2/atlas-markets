import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { signIn, signUp, supabaseConfigured } from "@/lib/supabase";

type Mode = "signin" | "signup";

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { refreshSession } = useAuth();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit() {
    if (!email || !password) { setError("Enter your email and password."); return; }
    if (!supabaseConfigured) { setError("Auth not configured — add EXPO_PUBLIC_SUPABASE_* variables."); return; }
    setError(null);
    setNotice(null);
    setBusy(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      if (mode === "signup") {
        const { data, error: err } = await signUp(email, password);
        if (err) throw err;
        if (data.session) {
          await refreshSession();
          router.replace("/");
        } else {
          setNotice("Check your email to confirm your account, then sign in.");
          setMode("signin");
        }
      } else {
        const { error: err } = await signIn(email, password);
        if (err) throw err;
        await refreshSession();
        router.replace("/");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  const s = StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.background,
      paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0),
      paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0),
    },
    inner: { flex: 1, justifyContent: "center", paddingHorizontal: 28 },
    logo: {
      width: 48, height: 48, borderRadius: 12,
      backgroundColor: colors.primary, alignItems: "center", justifyContent: "center",
      marginBottom: 24,
    },
    heading: { fontSize: 26, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold", marginBottom: 6 },
    sub: { fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginBottom: 32 },
    label: { fontSize: 12, fontWeight: "600" as const, color: colors.mutedForeground, fontFamily: "Inter_600SemiBold", marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.5 },
    input: {
      backgroundColor: colors.panel,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: colors.radius,
      padding: 14,
      fontSize: 15,
      color: colors.foreground,
      fontFamily: "Inter_400Regular",
      marginBottom: 16,
    },
    inputFocused: { borderColor: colors.primary },
    error: { fontSize: 13, color: colors.red, fontFamily: "Inter_400Regular", marginBottom: 12 },
    notice: { fontSize: 13, color: colors.teal, fontFamily: "Inter_400Regular", marginBottom: 12 },
    btn: {
      backgroundColor: colors.primary,
      borderRadius: colors.radius,
      padding: 16,
      alignItems: "center",
      marginTop: 4,
    },
    btnDisabled: { backgroundColor: colors.panel2 },
    btnText: { fontSize: 15, fontWeight: "700" as const, color: colors.primaryForeground, fontFamily: "Inter_700Bold" },
    toggle: { marginTop: 20, alignItems: "center" },
    toggleText: { fontSize: 14, color: colors.blue, fontFamily: "Inter_400Regular" },
    disclaimer: { marginTop: 28, fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 17 },
  });

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === "ios" ? "padding" : "height"}>
      <View style={s.inner}>
        <View style={s.logo}>
          <Feather name="trending-up" size={24} color={colors.primaryForeground} />
        </View>
        <Text style={s.heading}>Atlas Markets</Text>
        <Text style={s.sub}>{mode === "signin" ? "Sign in to your account" : "Create your account"}</Text>

        <Text style={s.label}>Email</Text>
        <TextInput
          style={s.input}
          placeholder="you@example.com"
          placeholderTextColor={colors.mutedForeground}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          testID="email-input"
        />

        <Text style={s.label}>Password</Text>
        <TextInput
          style={s.input}
          placeholder="Password"
          placeholderTextColor={colors.mutedForeground}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          testID="password-input"
        />

        {error ? <Text style={s.error}>{error}</Text> : null}
        {notice ? <Text style={s.notice}>{notice}</Text> : null}

        <Pressable
          style={[s.btn, busy && s.btnDisabled]}
          onPress={submit}
          disabled={busy}
          testID="submit-btn"
        >
          {busy ? <ActivityIndicator color={colors.mutedForeground} size="small" /> : (
            <Text style={s.btnText}>{mode === "signin" ? "Sign in" : "Sign up"}</Text>
          )}
        </Pressable>

        <Pressable style={s.toggle} onPress={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(null); setNotice(null); }}>
          <Text style={s.toggleText}>
            {mode === "signin" ? "Need an account? Sign up" : "Have an account? Sign in"}
          </Text>
        </Pressable>

        <Text style={s.disclaimer}>Educational platform. For informational purposes only — not investment advice.</Text>
      </View>
    </KeyboardAvoidingView>
  );
}
