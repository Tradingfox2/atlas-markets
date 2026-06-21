import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { ActivityIndicator, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";

import { useColors } from "@/hooks/useColors";
import { apiGet } from "@/lib/apiClient";

interface Quote { symbol: string; name: string; price: number; changePct: number; change: number; }
interface ReviewsData {
  configured: boolean; date: string;
  indices: Quote[]; activeTotal: number; activeAdvancing: number;
  topGainer: Quote | null; mostActiveLeader: Quote | null;
}

function pctStr(x: number) { return `${x >= 0 ? "+" : ""}${x.toFixed(2)}%`; }

function StatRow({ label, value, color }: { label: string; value: string; color?: string }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.border }}>
      <Text style={{ fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>{label}</Text>
      <Text style={{ fontSize: 14, fontWeight: "700" as const, color: color ?? colors.foreground, fontFamily: "Inter_700Bold" }}>{value}</Text>
    </View>
  );
}

export default function ReviewsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useQuery({ queryKey: ["reviews"], queryFn: () => apiGet<ReviewsData>("/api/reviews"), staleTime: 120_000 });

  const breadthPct = data ? Math.round((data.activeAdvancing / Math.max(data.activeTotal, 1)) * 100) : 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 8), paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Pressable onPress={() => router.back()} style={{ padding: 8, marginRight: 8 }}><Feather name="arrow-left" size={22} color={colors.foreground} /></Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 18, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>Daily Review</Text>
          {data?.date && <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>{data.date}</Text>}
        </View>
      </View>
      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={colors.primary} size="large" /></View>
      ) : !data?.configured ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32 }}>
          <Feather name="eye" size={40} color={colors.mutedForeground} />
          <Text style={{ fontSize: 15, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold", marginTop: 16 }}>Not configured</Text>
          <Text style={{ fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 4, textAlign: "center" }}>Add FMP_API_KEY to load market review.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}>
          <View style={{ margin: 16, backgroundColor: colors.card, borderRadius: colors.radius, borderWidth: 1, borderColor: colors.border, padding: 16 }}>
            <Text style={{ fontSize: 11, fontWeight: "700" as const, color: colors.mutedForeground, fontFamily: "Inter_700Bold", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 12 }}>Market Breadth</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 10 }}>
              <Text style={{ fontSize: 28, fontWeight: "700" as const, color: breadthPct >= 50 ? colors.teal2 : colors.red, fontFamily: "Inter_700Bold" }}>{breadthPct}%</Text>
              <View>
                <Text style={{ fontSize: 13, color: colors.foreground, fontFamily: "Inter_500Medium" }}>Advancing</Text>
                <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>{data.activeAdvancing} of {data.activeTotal} stocks up</Text>
              </View>
            </View>
            <View style={{ height: 8, backgroundColor: colors.panel2, borderRadius: 4 }}>
              <View style={{ height: 8, borderRadius: 4, width: `${breadthPct}%` as unknown as number, backgroundColor: breadthPct >= 50 ? colors.teal2 : colors.red }} />
            </View>
          </View>

          <View style={{ margin: 16, marginTop: 0, backgroundColor: colors.card, borderRadius: colors.radius, borderWidth: 1, borderColor: colors.border, padding: 16 }}>
            <Text style={{ fontSize: 11, fontWeight: "700" as const, color: colors.mutedForeground, fontFamily: "Inter_700Bold", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 }}>Indices</Text>
            {data.indices.map((idx) => (
              <StatRow key={idx.symbol} label={idx.name || idx.symbol} value={pctStr(idx.changePct)} color={idx.changePct >= 0 ? colors.teal2 : colors.red} />
            ))}
          </View>

          {(data.topGainer || data.mostActiveLeader) && (
            <View style={{ margin: 16, marginTop: 0, backgroundColor: colors.card, borderRadius: colors.radius, borderWidth: 1, borderColor: colors.border, padding: 16 }}>
              <Text style={{ fontSize: 11, fontWeight: "700" as const, color: colors.mutedForeground, fontFamily: "Inter_700Bold", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 }}>Leaders</Text>
              {data.topGainer && (
                <Pressable onPress={() => router.push({ pathname: "/asset", params: { ticker: data.topGainer!.symbol } })}>
                  <StatRow label={`Top Gainer: ${data.topGainer.symbol}`} value={pctStr(data.topGainer.changePct)} color={colors.teal2} />
                </Pressable>
              )}
              {data.mostActiveLeader && (
                <Pressable onPress={() => router.push({ pathname: "/asset", params: { ticker: data.mostActiveLeader!.symbol } })}>
                  <StatRow label={`Most Active: ${data.mostActiveLeader.symbol}`} value={pctStr(data.mostActiveLeader.changePct)} color={data.mostActiveLeader.changePct >= 0 ? colors.teal2 : colors.red} />
                </Pressable>
              )}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}
