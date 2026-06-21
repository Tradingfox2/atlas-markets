import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useTier } from "@/context/TierContext";
import { useColors } from "@/hooks/useColors";
import { signOut } from "@/lib/supabase";

type FeatherIconName = React.ComponentProps<typeof Feather>["name"];

interface NavItem { icon: FeatherIconName; label: string; route: string; accent?: string; }

const MORE_ITEMS: NavItem[] = [
  { icon: "globe", label: "Macro Intel", route: "/macro" },
  { icon: "activity", label: "Quant Research", route: "/research" },
  { icon: "zap", label: "Insights", route: "/insights" },
  { icon: "calendar", label: "Earnings Calendar", route: "/calendar" },
  { icon: "trending-up", label: "IPO Center", route: "/ipo" },
  { icon: "eye", label: "Daily Review", route: "/reviews" },
  { icon: "star", label: "Pricing & Upgrade", route: "/pricing", accent: "#a78bfa" },
];

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { session, refreshSession } = useAuth();
  const { tier } = useTier();
  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const botPad = insets.bottom + (Platform.OS === "web" ? 34 : 0);

  const tierLabel = tier === 3 ? "Pro" : tier === 2 ? "Inform" : "Free";
  const tierColor = tier === 3 ? colors.purple : tier === 2 ? colors.blue : colors.mutedForeground;

  async function handleSignOut() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await signOut();
    await refreshSession();
  }

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: { paddingHorizontal: 20, paddingTop: topPad + 8, paddingBottom: 20 },
    title: { fontSize: 26, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" },
    card: { marginHorizontal: 16, marginBottom: 12, backgroundColor: colors.card, borderRadius: colors.radius, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
    row: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
    rowLabel: { flex: 1, fontSize: 15, color: colors.foreground, fontFamily: "Inter_500Medium" },
    rowValue: { fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
    divider: { height: 1, backgroundColor: colors.border, marginLeft: 16 },
    sectionLabel: { fontSize: 11, fontWeight: "700" as const, color: colors.mutedForeground, fontFamily: "Inter_700Bold", textTransform: "uppercase", letterSpacing: 0.5, marginHorizontal: 20, marginBottom: 8, marginTop: 4 },
    signInBtn: { backgroundColor: colors.primary, borderRadius: colors.radius, margin: 16, padding: 16, alignItems: "center" },
    signInBtnText: { fontSize: 15, fontWeight: "700" as const, color: colors.primaryForeground, fontFamily: "Inter_700Bold" },
  });

  return (
    <ScrollView style={s.root} contentContainerStyle={{ paddingBottom: botPad + 20 }}>
      <View style={s.header}>
        <Text style={s.title}>Profile</Text>
      </View>

      {session && (
        <>
          <Text style={s.sectionLabel}>Account</Text>
          <View style={s.card}>
            <View style={s.row}>
              <Feather name="mail" size={18} color={colors.mutedForeground} />
              <Text style={s.rowLabel}>Email</Text>
              <Text style={s.rowValue} numberOfLines={1}>{session.user.email}</Text>
            </View>
            <View style={s.divider} />
            <View style={s.row}>
              <Feather name="star" size={18} color={tierColor} />
              <Text style={s.rowLabel}>Tier</Text>
              <View style={{ backgroundColor: `${tierColor}22`, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 }}>
                <Text style={{ fontSize: 13, fontWeight: "700" as const, color: tierColor, fontFamily: "Inter_700Bold" }}>{tierLabel}</Text>
              </View>
            </View>
            <View style={s.divider} />
            <Pressable
              style={({ pressed }) => [s.row, { backgroundColor: pressed ? colors.panel2 : "transparent" }]}
              onPress={handleSignOut}
              testID="sign-out-btn"
            >
              <Feather name="log-out" size={18} color={colors.red} />
              <Text style={[s.rowLabel, { color: colors.red }]}>Sign out</Text>
            </Pressable>
          </View>
        </>
      )}

      {!session && (
        <Pressable style={s.signInBtn} onPress={() => router.push("/login")} testID="sign-in-btn">
          <Text style={s.signInBtnText}>Sign In / Sign Up</Text>
        </Pressable>
      )}

      <Text style={s.sectionLabel}>More</Text>
      <View style={s.card}>
        {MORE_ITEMS.map((item, i) => (
          <React.Fragment key={item.route}>
            <Pressable
              style={({ pressed }) => [s.row, { backgroundColor: pressed ? colors.panel2 : "transparent" }]}
              onPress={() => router.push(item.route as never)}
              testID={`nav-${item.label.toLowerCase().replace(/ /g, "-")}`}
            >
              <Feather name={item.icon} size={18} color={item.accent ?? colors.mutedForeground} />
              <Text style={[s.rowLabel, item.accent ? { color: item.accent } : {}]}>{item.label}</Text>
              <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
            </Pressable>
            {i < MORE_ITEMS.length - 1 && <View style={s.divider} />}
          </React.Fragment>
        ))}
      </View>

      {!session && (
        <View style={{ marginHorizontal: 16, marginBottom: 16, backgroundColor: colors.card, borderRadius: colors.radius, borderWidth: 1, borderColor: colors.border, padding: 16 }}>
          {[
            { icon: "check-circle" as FeatherIconName, label: "Dashboard & Screener", enabled: true },
            { icon: "lock" as FeatherIconName, label: "AI Analysis (Inform+)", enabled: false },
            { icon: "lock" as FeatherIconName, label: "Pro Signals (Pro)", enabled: false },
          ].map((item, i, arr) => (
            <React.Fragment key={item.label}>
              <View style={s.row}>
                <Feather name={item.icon} size={18} color={item.enabled ? colors.teal : colors.mutedForeground} />
                <Text style={[s.rowLabel, !item.enabled && { color: colors.mutedForeground }]}>{item.label}</Text>
              </View>
              {i < arr.length - 1 && <View style={s.divider} />}
            </React.Fragment>
          ))}
        </View>
      )}

      <Text style={{ marginTop: 8, fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 17, paddingHorizontal: 32 }}>
        Educational platform. For informational purposes only — not investment advice.
      </Text>
    </ScrollView>
  );
}
