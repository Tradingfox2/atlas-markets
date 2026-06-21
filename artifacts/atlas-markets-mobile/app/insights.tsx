import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { ActivityIndicator, FlatList, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";

import { useColors } from "@/hooks/useColors";
import { apiGet } from "@/lib/apiClient";

interface InsightRow { ticker: string; composite: number; pillars: Record<string, number>; }
interface InsightsData { configured: boolean; source: string; rows: InsightRow[]; moat: { snapshots: number; tickers: number; since: string | null }; }

function PillarDot({ name, score, colors }: { name: string; score: number; colors: ReturnType<typeof useColors> }) {
  const c = score >= 70 ? colors.teal : score >= 50 ? colors.blue : score >= 35 ? colors.amber : colors.red;
  return (
    <View style={{ alignItems: "center", minWidth: 44 }}>
      <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 3, borderColor: c, alignItems: "center", justifyContent: "center", marginBottom: 2 }}>
        <Text style={{ fontSize: 10, fontWeight: "700" as const, color: c, fontFamily: "Inter_700Bold" }}>{Math.round(score)}</Text>
      </View>
      <Text style={{ fontSize: 9, color: colors.mutedForeground, fontFamily: "Inter_400Regular", textAlign: "center" }} numberOfLines={1}>{name.slice(0, 5)}</Text>
    </View>
  );
}

export default function InsightsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useQuery({ queryKey: ["insights"], queryFn: () => apiGet<InsightsData>("/api/insights"), staleTime: 120_000 });

  const rows = data?.rows ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 8), paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Pressable onPress={() => router.back()} style={{ padding: 8, marginRight: 8 }}><Feather name="arrow-left" size={22} color={colors.foreground} /></Pressable>
        <Text style={{ flex: 1, fontSize: 18, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>Insights</Text>
        {data?.moat && <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>{data.moat.tickers} stocks</Text>}
      </View>
      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={colors.primary} size="large" /></View>
      ) : !data?.configured ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32 }}>
          <Feather name="bar-chart-2" size={40} color={colors.mutedForeground} />
          <Text style={{ fontSize: 15, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold", marginTop: 16 }}>Not configured</Text>
          <Text style={{ fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 4, textAlign: "center" }}>Add FMP_API_KEY to load insights.</Text>
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(r) => r.ticker}
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
          renderItem={({ item: r }) => {
            const comp = r.composite;
            const compColor = comp >= 70 ? colors.teal : comp >= 50 ? colors.blue : comp >= 35 ? colors.amber : colors.red;
            const pillarEntries = Object.entries(r.pillars);
            return (
              <Pressable
                onPress={() => router.push({ pathname: "/asset", params: { ticker: r.ticker } })}
                style={({ pressed }) => ({ backgroundColor: pressed ? colors.panel2 : "transparent", padding: 16, borderBottomWidth: 1, borderBottomColor: colors.border })}
                testID={`insight-row-${r.ticker}`}
              >
                <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12, gap: 12 }}>
                  <View style={{ backgroundColor: `${compColor}22`, borderRadius: 10, width: 44, height: 44, alignItems: "center", justifyContent: "center" }}>
                    <Text style={{ fontSize: 13, fontWeight: "700" as const, color: compColor, fontFamily: "Inter_700Bold" }}>{Math.round(comp)}</Text>
                  </View>
                  <Text style={{ fontSize: 16, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>{r.ticker}</Text>
                </View>
                <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                  {pillarEntries.map(([name, score]) => (
                    <PillarDot key={name} name={name} score={score} colors={colors} />
                  ))}
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}
