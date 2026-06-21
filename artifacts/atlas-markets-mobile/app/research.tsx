import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { ActivityIndicator, FlatList, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";

import { useColors } from "@/hooks/useColors";
import { apiGet } from "@/lib/apiClient";

interface Asset { ticker: string; name: string; monthlyReturns: number[]; benchmark?: boolean; }
interface ResearchData { assets: Asset[]; periodsPerYear: number; riskFreeAnnual: number; source: string; asOf: string; }

function computeStats(asset: Asset, data: ResearchData) {
  const r = asset.monthlyReturns;
  if (!r.length) return null;
  const mean = r.reduce((a, b) => a + b, 0) / r.length;
  const variance = r.reduce((s, x) => s + (x - mean) ** 2, 0) / r.length;
  const std = Math.sqrt(variance);
  const annReturn = mean * data.periodsPerYear;
  const annStd = std * Math.sqrt(data.periodsPerYear);
  const rf = data.riskFreeAnnual / data.periodsPerYear;
  const excessReturns = r.map((x) => x - rf);
  const excessMean = excessReturns.reduce((a, b) => a + b, 0) / excessReturns.length;
  const sharpe = annStd > 0 ? (excessMean * data.periodsPerYear) / annStd : 0;
  let maxDD = 0; let peak = 1; let cum = 1;
  for (const x of r) { cum *= 1 + x; if (cum > peak) peak = cum; const dd = (cum - peak) / peak; if (dd < maxDD) maxDD = dd; }
  return { annReturn, annStd, sharpe, maxDD };
}

export default function ResearchScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useQuery({ queryKey: ["research"], queryFn: () => apiGet<ResearchData>("/api/research"), staleTime: 300_000 });

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 8), paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Pressable onPress={() => router.back()} style={{ padding: 8, marginRight: 8 }}><Feather name="arrow-left" size={22} color={colors.foreground} /></Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>Quant Research</Text>
          {data?.asOf && <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>As of {data.asOf} · {data.source}</Text>}
        </View>
      </View>
      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={colors.primary} size="large" /></View>
      ) : data?.assets?.length ? (
        <FlatList
          data={data.assets}
          keyExtractor={(a) => a.ticker}
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
          ListHeaderComponent={() => (
            <View style={{ paddingHorizontal: 20, paddingVertical: 10, backgroundColor: colors.panel2, flexDirection: "row" }}>
              <Text style={{ flex: 1.5, fontSize: 11, fontWeight: "700" as const, color: colors.mutedForeground, fontFamily: "Inter_700Bold" }}>TICKER</Text>
              <Text style={{ flex: 1, fontSize: 11, fontWeight: "700" as const, color: colors.mutedForeground, fontFamily: "Inter_700Bold", textAlign: "right" }}>ANN RET</Text>
              <Text style={{ flex: 1, fontSize: 11, fontWeight: "700" as const, color: colors.mutedForeground, fontFamily: "Inter_700Bold", textAlign: "right" }}>SHARPE</Text>
              <Text style={{ flex: 1, fontSize: 11, fontWeight: "700" as const, color: colors.mutedForeground, fontFamily: "Inter_700Bold", textAlign: "right" }}>MAX DD</Text>
            </View>
          )}
          renderItem={({ item: a }) => {
            const stats = computeStats(a, data);
            if (!stats) return null;
            const retColor = stats.annReturn >= 0 ? colors.teal2 : colors.red;
            return (
              <Pressable
                onPress={() => router.push({ pathname: "/asset", params: { ticker: a.ticker } })}
                style={({ pressed }) => ({ backgroundColor: pressed ? colors.panel2 : "transparent", flexDirection: "row", alignItems: "center", paddingVertical: 14, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: colors.border })}
                testID={`research-row-${a.ticker}`}
              >
                <View style={{ flex: 1.5 }}>
                  <Text style={{ fontSize: 14, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>{a.ticker}</Text>
                  {a.benchmark && <Text style={{ fontSize: 10, color: colors.teal, fontFamily: "Inter_400Regular" }}>Benchmark</Text>}
                </View>
                <Text style={{ flex: 1, fontSize: 14, fontWeight: "700" as const, color: retColor, fontFamily: "Inter_700Bold", textAlign: "right" }}>
                  {stats.annReturn >= 0 ? "+" : ""}{(stats.annReturn * 100).toFixed(1)}%
                </Text>
                <Text style={{ flex: 1, fontSize: 14, fontWeight: "700" as const, color: stats.sharpe >= 0.5 ? colors.teal : stats.sharpe >= 0 ? colors.amber : colors.red, fontFamily: "Inter_700Bold", textAlign: "right" }}>
                  {stats.sharpe.toFixed(2)}
                </Text>
                <Text style={{ flex: 1, fontSize: 14, fontWeight: "700" as const, color: colors.red, fontFamily: "Inter_700Bold", textAlign: "right" }}>
                  {(stats.maxDD * 100).toFixed(1)}%
                </Text>
              </Pressable>
            );
          }}
        />
      ) : (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32 }}>
          <Feather name="activity" size={40} color={colors.mutedForeground} />
          <Text style={{ fontSize: 15, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold", marginTop: 16 }}>No research data</Text>
        </View>
      )}
    </View>
  );
}
