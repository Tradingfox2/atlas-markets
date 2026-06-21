import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as WebBrowser from "expo-web-browser";
import { router } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAuth } from "@/context/AuthContext";
import { useTier } from "@/context/TierContext";
import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/apiClient";

interface PlanFeature { text: string; included: boolean; }
interface Plan { name: string; tier: 1 | 2 | 3; price: string; description: string; features: PlanFeature[]; accent: string; }

export default function PricingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const { tier } = useTier();
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const plans: Plan[] = [
    {
      name: "Free", tier: 1, price: "$0", description: "Core market data and screening",
      accent: colors.mutedForeground,
      features: [
        { text: "Live market dashboard", included: true },
        { text: "Stock screener", included: true },
        { text: "Discover page", included: true },
        { text: "Fundamental scores", included: true },
        { text: "AI analysis", included: false },
        { text: "Pro signals", included: false },
        { text: "Watchlist sync", included: false },
      ],
    },
    {
      name: "Inform", tier: 2, price: "$9/mo", description: "Add AI-powered analysis",
      accent: colors.blue,
      features: [
        { text: "Everything in Free", included: true },
        { text: "AI analysis per stock", included: true },
        { text: "Insight signals on dashboard", included: true },
        { text: "Watchlist sync", included: true },
        { text: "Pro signals", included: false },
      ],
    },
    {
      name: "Pro", tier: 3, price: "$29/mo", description: "Full platform access",
      accent: colors.purple,
      features: [
        { text: "Everything in Inform", included: true },
        { text: "Pro macro signals", included: true },
        { text: "All platform features", included: true },
        { text: "Priority data refresh", included: true },
      ],
    },
  ];

  async function upgrade(targetTier: 2 | 3) {
    if (!session) { router.push("/login"); return; }
    setError(null);
    setBusy(targetTier);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const res = await apiFetch("/api/stripe/checkout", { method: "POST", body: JSON.stringify({ tier: targetTier }) });
      if (!res.ok) {
        const b = await res.json().catch(() => ({})) as Record<string, string>;
        throw new Error(b.error ?? `HTTP ${res.status}`);
      }
      const { url } = await res.json() as { url: string };
      if (url) await WebBrowser.openBrowserAsync(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upgrade failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 8), paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Pressable onPress={() => router.back()} style={{ padding: 8, marginRight: 8 }}><Feather name="arrow-left" size={22} color={colors.foreground} /></Pressable>
        <Text style={{ flex: 1, fontSize: 18, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>Pricing</Text>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}>
        <Text style={{ fontSize: 22, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold", textAlign: "center", marginBottom: 6 }}>Choose your plan</Text>
        <Text style={{ fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular", textAlign: "center", marginBottom: 24 }}>Educational platform. Cancel anytime.</Text>
        {error && <Text style={{ fontSize: 13, color: colors.red, fontFamily: "Inter_400Regular", textAlign: "center", marginBottom: 12 }}>{error}</Text>}
        {plans.map((plan) => {
          const isCurrent = tier === plan.tier;
          const isUpgrade = plan.tier > tier;
          return (
            <View key={plan.name} style={{ backgroundColor: colors.card, borderRadius: colors.radius, borderWidth: isCurrent ? 2 : 1, borderColor: isCurrent ? plan.accent : colors.border, padding: 20, marginBottom: 16 }}>
              <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
                <Text style={{ fontSize: 18, fontWeight: "700" as const, color: plan.accent, fontFamily: "Inter_700Bold" }}>{plan.name}</Text>
                <Text style={{ fontSize: 20, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>{plan.price}</Text>
              </View>
              <Text style={{ fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginBottom: 16 }}>{plan.description}</Text>
              {plan.features.map((f) => (
                <View key={f.text} style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <Feather name={f.included ? "check" : "x"} size={14} color={f.included ? colors.teal2 : colors.mutedForeground} />
                  <Text style={{ fontSize: 13, color: f.included ? colors.foreground : colors.mutedForeground, fontFamily: "Inter_400Regular" }}>{f.text}</Text>
                </View>
              ))}
              {isUpgrade && plan.tier !== 1 && (
                <Pressable
                  onPress={() => upgrade(plan.tier as 2 | 3)}
                  disabled={busy !== null}
                  style={{ backgroundColor: plan.accent, borderRadius: 10, padding: 14, alignItems: "center", marginTop: 12 }}
                  testID={`upgrade-btn-${plan.tier}`}
                >
                  {busy === plan.tier ? <ActivityIndicator color="#fff" size="small" /> : (
                    <Text style={{ fontSize: 14, fontWeight: "700" as const, color: "#fff", fontFamily: "Inter_700Bold" }}>Upgrade to {plan.name}</Text>
                  )}
                </Pressable>
              )}
              {isCurrent && (
                <View style={{ backgroundColor: `${plan.accent}22`, borderRadius: 10, padding: 10, alignItems: "center", marginTop: 12 }}>
                  <Text style={{ fontSize: 13, fontWeight: "700" as const, color: plan.accent, fontFamily: "Inter_700Bold" }}>Current Plan</Text>
                </View>
              )}
            </View>
          );
        })}
        <Text style={{ fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 17, marginTop: 8 }}>
          Educational platform only. Not investment advice. Payments processed by Stripe.
        </Text>
      </ScrollView>
    </View>
  );
}
