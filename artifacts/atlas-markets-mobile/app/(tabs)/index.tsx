import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";

import { useTier } from "@/context/TierContext";
import { useColors } from "@/hooks/useColors";
import { apiGet } from "@/lib/apiClient";

interface Quote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePct: number;
  exchange?: string;
}

interface DashboardData {
  configured: boolean;
  indices: Quote[];
  hot: Quote[];
  active: Quote[];
  watchlist: Quote[];
  watchlistSource: "user" | "default";
}

const pctStr = (x: number) => `${x >= 0 ? "+" : ""}${x.toFixed(2)}%`;
const priceStr = (p: number) => p >= 1000 ? p.toLocaleString(undefined, { maximumFractionDigits: 0 }) : p.toFixed(2);

function IndexCard({ q }: { q: Quote }) {
  const colors = useColors();
  const up = q.changePct >= 0;
  return (
    <View style={{ width: 130, backgroundColor: colors.card, borderRadius: colors.radius, borderWidth: 1, borderColor: colors.border, padding: 14, marginRight: 10 }}>
      <Text style={{ fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginBottom: 6 }} numberOfLines={1}>{q.name}</Text>
      <Text style={{ fontSize: 18, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>{priceStr(q.price)}</Text>
      <Text style={{ fontSize: 13, fontWeight: "600" as const, color: up ? colors.teal2 : colors.red, fontFamily: "Inter_600SemiBold", marginTop: 2 }}>{pctStr(q.changePct)}</Text>
    </View>
  );
}

function QuoteRow({ q }: { q: Quote }) {
  const colors = useColors();
  const up = q.changePct >= 0;
  return (
    <Pressable
      onPress={() => router.push({ pathname: "/asset", params: { ticker: q.symbol } })}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? colors.panel2 : "transparent" }]}
      testID={`quote-row-${q.symbol}`}
    >
      <View style={[styles.avatar, { backgroundColor: up ? `${colors.teal}22` : `${colors.red}22` }]}>
        <Text style={{ fontSize: 12, fontWeight: "700" as const, color: up ? colors.teal : colors.red, fontFamily: "Inter_700Bold" }}>{q.symbol.slice(0, 2)}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 14, fontWeight: "600" as const, color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>{q.symbol}</Text>
        <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }} numberOfLines={1}>{q.name}</Text>
      </View>
      <View style={{ alignItems: "flex-end" }}>
        <Text style={{ fontSize: 14, fontWeight: "600" as const, color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>${priceStr(q.price)}</Text>
        <Text style={{ fontSize: 12, fontWeight: "600" as const, color: up ? colors.teal2 : colors.red, fontFamily: "Inter_600SemiBold" }}>{pctStr(q.changePct)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingHorizontal: 4 },
  avatar: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
});

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { tier } = useTier();
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => apiGet<DashboardData>("/api/dashboard"),
    staleTime: 60_000,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);
  const botPad = insets.bottom + (Platform.OS === "web" ? 34 : 0);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!data?.configured) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background, padding: 20, paddingTop: topPad }}>
        <Text style={{ fontSize: 22, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold", marginBottom: 16 }}>Dashboard</Text>
        <View style={{ backgroundColor: colors.card, borderRadius: colors.radius, borderWidth: 1, borderLeftWidth: 3, borderColor: colors.amber, padding: 16 }}>
          <Text style={{ fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold", marginBottom: 6 }}>Live data not configured</Text>
          <Text style={{ fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", lineHeight: 20 }}>
            Add FMP_API_KEY to your environment to load real market data.
          </Text>
        </View>
      </View>
    );
  }

  const up = (data?.active ?? []).filter((q) => q.changePct > 0).length;
  const leader = [...(data?.active ?? [])].sort((a, b) => b.changePct - a.changePct)[0];
  const vix = (data?.indices ?? []).find((i) => i.symbol.includes("VIX"));
  const sp = (data?.indices ?? []).find((i) => i.symbol.includes("GSPC"));
  const nasdaq = (data?.indices ?? []).find((i) => i.symbol.includes("IXIC"));

  const sections = [
    { key: "header" },
    { key: "indices" },
    ...(tier >= 2 && leader ? [{ key: "insight" }] : []),
    ...(tier >= 3 && (sp || vix) ? [{ key: "prosignal" }] : []),
    { key: "gainers_header" },
    ...(data?.hot ?? []).map((q) => ({ key: `hot_${q.symbol}`, data: q })),
    { key: "watchlist_header", watchlistSource: data?.watchlistSource },
    ...(data?.watchlist ?? []).map((q) => ({ key: `wl_${q.symbol}`, data: q })),
  ];

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad, paddingBottom: botPad + 20 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      data={sections}
      keyExtractor={(item) => item.key}
      renderItem={({ item }) => {
        const c = StyleSheet.create({
          section: { marginHorizontal: 16, marginBottom: 4, backgroundColor: colors.card, borderRadius: colors.radius, borderWidth: 1, borderColor: colors.border, padding: 16 },
          sectionLabel: { fontSize: 11, fontWeight: "700" as const, color: colors.mutedForeground, fontFamily: "Inter_700Bold", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 12 },
          sectionHeader: { fontSize: 11, fontWeight: "700" as const, color: colors.mutedForeground, fontFamily: "Inter_700Bold", textTransform: "uppercase", letterSpacing: 0.5, marginHorizontal: 16, marginTop: 20, marginBottom: 8 },
        });

        if (item.key === "header") {
          return (
            <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingBottom: 16 }}>
              <Text style={{ flex: 1, fontSize: 26, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>Markets</Text>
              <Feather name="bell" size={20} color={colors.mutedForeground} />
            </View>
          );
        }
        if (item.key === "indices") {
          return (
            <FlatList
              horizontal
              data={data?.indices ?? []}
              keyExtractor={(q) => q.symbol}
              renderItem={({ item: q }) => <IndexCard q={q} />}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 4 }}
              scrollEnabled={!!(data?.indices?.length)}
            />
          );
        }
        if (item.key === "insight") {
          return (
            <View style={[c.section, { borderLeftWidth: 3, borderLeftColor: colors.teal, marginTop: 16 }]}>
              <Text style={{ fontSize: 11, fontWeight: "700" as const, color: colors.teal, fontFamily: "Inter_700Bold", marginBottom: 6 }}>INSIGHT</Text>
              <Text style={{ fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", lineHeight: 20 }}>
                Breadth among the {data?.active?.length} most-active names: {up} advancing, {(data?.active?.length ?? 0) - up} declining.{leader ? ` Leading mover: ${leader.symbol} ${pctStr(leader.changePct)}.` : ""}
              </Text>
            </View>
          );
        }
        if (item.key === "prosignal") {
          return (
            <View style={[c.section, { borderLeftWidth: 3, borderLeftColor: colors.purple, marginTop: 8 }]}>
              <Text style={{ fontSize: 11, fontWeight: "700" as const, color: colors.purple, fontFamily: "Inter_700Bold", marginBottom: 6 }}>PRO SIGNAL</Text>
              <Text style={{ fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", lineHeight: 20 }}>
                {sp ? `S&P 500 ${pctStr(sp.changePct)} today. ` : ""}
                {nasdaq ? `Nasdaq ${pctStr(nasdaq.changePct)}. ` : ""}
                {vix ? `VIX at ${vix.price.toFixed(1)} (${pctStr(vix.changePct)}) — ${vix.price < 15 ? "low volatility" : vix.price > 25 ? "elevated fear" : "moderate volatility"}.` : ""}
              </Text>
            </View>
          );
        }
        if (item.key === "gainers_header") {
          return <Text style={c.sectionHeader}>Top Gainers</Text>;
        }
        if (item.key === "watchlist_header") {
          return <Text style={c.sectionHeader}>{(item as Record<string, unknown>).watchlistSource === "user" ? "My Watchlist" : "Most Active"}</Text>;
        }
        if ("data" in item && item.data) {
          return (
            <View style={{ marginHorizontal: 16 }}>
              <QuoteRow q={item.data as Quote} />
            </View>
          );
        }
        return null;
      }}
    />
  );
}
