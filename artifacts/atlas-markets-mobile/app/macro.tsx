import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";

import { useColors } from "@/hooks/useColors";
import { apiGet } from "@/lib/apiClient";

interface MacroData {
  updatedAt: string;
  fedFundsRate: number;
  yields: { label: string; maturity: number; rate: number }[];
  inflation: { cpiYoY: number; corePCE: number; ppiYoY: number };
  labor: { unemploymentRate: number; nfpLastMonth: number; participationRate: number };
  growth: { gdpGrowthAnnualized: number; gdpYoY: number };
  sentiment: { vix: number; dxy: number; wtiCrude: number; goldUsd: number };
  regime: { label: string; description: string; cyclePct: number };
  assetClassOutlook: { name: string; signal: "bullish" | "neutral" | "bearish"; note: string }[];
}

function signalStyle(s: "bullish" | "neutral" | "bearish", colors: ReturnType<typeof useColors>) {
  if (s === "bullish") return { color: colors.teal2, bg: `${colors.teal2}22`, label: "Bullish" };
  if (s === "bearish") return { color: colors.red, bg: `${colors.red}22`, label: "Bearish" };
  return { color: colors.amber, bg: `${colors.amber}22`, label: "Neutral" };
}

function StatBox({ label, value, sub }: { label: string; value: string; sub?: string }) {
  const colors = useColors();
  return (
    <View style={{ flex: 1, backgroundColor: colors.panel2, borderRadius: 10, padding: 12, minWidth: 90 }}>
      <Text style={{ fontSize: 10, fontWeight: "700" as const, color: colors.mutedForeground, fontFamily: "Inter_700Bold", textTransform: "uppercase", marginBottom: 4 }}>{label}</Text>
      <Text style={{ fontSize: 18, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>{value}</Text>
      {sub && <Text style={{ fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 2 }}>{sub}</Text>}
    </View>
  );
}

export default function MacroScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useQuery({ queryKey: ["macro"], queryFn: () => apiGet<MacroData>("/api/macro"), staleTime: 300_000 });

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: "row", alignItems: "center", paddingHorizontal: 16,
      paddingTop: insets.top + (Platform.OS === "web" ? 67 : 8), paddingBottom: 12,
      borderBottomWidth: 1, borderBottomColor: colors.border,
    },
    section: { margin: 16, marginBottom: 0, backgroundColor: colors.card, borderRadius: colors.radius, borderWidth: 1, borderColor: colors.border, padding: 16 },
    sectionLabel: { fontSize: 11, fontWeight: "700" as const, color: colors.mutedForeground, fontFamily: "Inter_700Bold", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 12 },
  });

  return (
    <View style={s.root}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={{ padding: 8, marginRight: 8 }}><Feather name="arrow-left" size={22} color={colors.foreground} /></Pressable>
        <Text style={{ flex: 1, fontSize: 18, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>Macro Intel</Text>
      </View>
      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={colors.primary} size="large" /></View>
      ) : data ? (
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
          <View style={s.section}>
            <Text style={s.sectionLabel}>Regime</Text>
            <View style={{ backgroundColor: `${colors.teal}22`, borderRadius: 10, padding: 12, marginBottom: 12 }}>
              <Text style={{ fontSize: 14, fontWeight: "700" as const, color: colors.teal, fontFamily: "Inter_700Bold", marginBottom: 4 }}>{data.regime.label}</Text>
              <Text style={{ fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", lineHeight: 20 }}>{data.regime.description}</Text>
            </View>
            <View style={{ height: 6, backgroundColor: colors.panel2, borderRadius: 3 }}>
              <View style={{ height: 6, borderRadius: 3, width: `${data.regime.cyclePct}%` as unknown as number, backgroundColor: colors.teal }} />
            </View>
            <Text style={{ fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 4 }}>Cycle position: {data.regime.cyclePct}%</Text>
          </View>

          <View style={s.section}>
            <Text style={s.sectionLabel}>Key Indicators</Text>
            <View style={{ flexDirection: "row", gap: 8, marginBottom: 8 }}>
              <StatBox label="Fed Funds" value={`${data.fedFundsRate.toFixed(2)}%`} />
              <StatBox label="CPI YoY" value={`${data.inflation.cpiYoY.toFixed(1)}%`} />
              <StatBox label="Core PCE" value={`${data.inflation.corePCE.toFixed(2)}%`} />
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <StatBox label="GDP (Ann)" value={`${data.growth.gdpGrowthAnnualized.toFixed(1)}%`} />
              <StatBox label="Unemployment" value={`${data.labor.unemploymentRate.toFixed(1)}%`} />
              <StatBox label="VIX" value={data.sentiment.vix.toFixed(1)} />
            </View>
          </View>

          <View style={s.section}>
            <Text style={s.sectionLabel}>Yield Curve</Text>
            {data.yields.map((y) => (
              <View key={y.label} style={{ flexDirection: "row", alignItems: "center", paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                <Text style={{ width: 36, fontSize: 13, fontWeight: "600" as const, color: colors.mutedForeground, fontFamily: "Inter_600SemiBold" }}>{y.label}</Text>
                <View style={{ flex: 1, height: 4, backgroundColor: colors.panel2, borderRadius: 2, marginHorizontal: 10 }}>
                  <View style={{ height: 4, borderRadius: 2, width: `${Math.min((y.rate / 6) * 100, 100)}%` as unknown as number, backgroundColor: colors.blue }} />
                </View>
                <Text style={{ width: 50, fontSize: 13, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold", textAlign: "right" }}>{y.rate.toFixed(2)}%</Text>
              </View>
            ))}
          </View>

          <View style={s.section}>
            <Text style={s.sectionLabel}>Asset Class Outlook</Text>
            {data.assetClassOutlook.map((a) => {
              const sig = signalStyle(a.signal, colors);
              return (
                <View key={a.name} style={{ paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border }}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                    <Text style={{ flex: 1, fontSize: 14, fontWeight: "600" as const, color: colors.foreground, fontFamily: "Inter_600SemiBold" }} numberOfLines={1}>{a.name}</Text>
                    <View style={{ backgroundColor: sig.bg, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3, marginLeft: 8 }}>
                      <Text style={{ fontSize: 11, fontWeight: "700" as const, color: sig.color, fontFamily: "Inter_700Bold" }}>{sig.label}</Text>
                    </View>
                  </View>
                  <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", lineHeight: 18 }}>{a.note}</Text>
                </View>
              );
            })}
          </View>
          <View style={{ height: 16 }} />
        </ScrollView>
      ) : null}
    </View>
  );
}
