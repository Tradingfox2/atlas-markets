import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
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

import { useColors } from "@/hooks/useColors";
import { apiGet } from "@/lib/apiClient";

interface Quote { symbol: string; name: string; price: number; change: number; changePct: number; }
interface DiscoverItem { quote: Quote; source: "gainer" | "active"; score: number | null; label: string | null; }
interface DiscoverData { configured: boolean; items: DiscoverItem[]; scoredCount: number; }

function labelColor(label: string | null, colors: ReturnType<typeof useColors>) {
  if (label === "Strong") return colors.teal;
  if (label === "Good") return colors.blue;
  if (label === "Fair") return colors.amber;
  return colors.red;
}

function DiscoverCard({ item }: { item: DiscoverItem }) {
  const colors = useColors();
  const { quote, score, label, source } = item;
  const up = quote.changePct >= 0;
  const scoreC = label ? labelColor(label, colors) : colors.mutedForeground;
  const priceStr = (p: number) => p >= 1000 ? p.toLocaleString(undefined, { maximumFractionDigits: 0 }) : p.toFixed(2);

  return (
    <Pressable
      onPress={() => router.push({ pathname: "/asset", params: { ticker: quote.symbol } })}
      style={({ pressed }) => ({
        backgroundColor: pressed ? colors.panel2 : colors.card,
        borderRadius: colors.radius,
        borderWidth: 1,
        borderColor: colors.border,
        padding: 16,
        margin: 6,
        flex: 1,
      })}
      testID={`discover-card-${quote.symbol}`}
    >
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
        <View style={{ backgroundColor: `${scoreC}22`, borderRadius: 10, width: 40, height: 40, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontSize: 12, fontWeight: "700" as const, color: scoreC, fontFamily: "Inter_700Bold" }}>{quote.symbol.slice(0, 2)}</Text>
        </View>
        {source === "gainer" && (
          <View style={{ backgroundColor: `${colors.teal2}22`, borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 }}>
            <Text style={{ fontSize: 10, fontWeight: "700" as const, color: colors.teal2, fontFamily: "Inter_700Bold" }}>GAINER</Text>
          </View>
        )}
      </View>
      <Text style={{ fontSize: 16, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>{quote.symbol}</Text>
      <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 2, marginBottom: 10 }} numberOfLines={1}>{quote.name}</Text>
      <Text style={{ fontSize: 15, fontWeight: "600" as const, color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>${priceStr(quote.price)}</Text>
      <Text style={{ fontSize: 13, fontWeight: "600" as const, color: up ? colors.teal2 : colors.red, fontFamily: "Inter_600SemiBold", marginTop: 2 }}>
        {quote.changePct >= 0 ? "+" : ""}{quote.changePct.toFixed(2)}%
      </Text>
      {score !== null && label && (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: scoreC }} />
          <Text style={{ fontSize: 12, fontWeight: "700" as const, color: scoreC, fontFamily: "Inter_700Bold" }}>{label}</Text>
          <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>{Math.round(score)}/100</Text>
        </View>
      )}
    </Pressable>
  );
}

export default function DiscoverScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["discover"],
    queryFn: () => apiGet<DiscoverData>("/api/discover"),
    staleTime: 120_000,
  });

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: { paddingHorizontal: 20, paddingTop: topPad + 8, paddingBottom: 16 },
    title: { fontSize: 26, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" },
    sub: { fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 4 },
  });

  const items = data?.items ?? [];
  const pairs: (DiscoverItem | null)[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    pairs.push([items[i] ?? null, items[i + 1] ?? null]);
  }

  return (
    <View style={s.root}>
      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : !data?.configured ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32 }}>
          <View style={s.header}><Text style={s.title}>Discover</Text></View>
          <Feather name="compass" size={40} color={colors.mutedForeground} />
          <Text style={{ fontSize: 16, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold", marginTop: 16, marginBottom: 8 }}>Not configured</Text>
          <Text style={{ fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular", textAlign: "center" }}>Add FMP_API_KEY to discover stocks.</Text>
        </View>
      ) : (
        <FlatList
          data={pairs}
          keyExtractor={(_, i) => String(i)}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await refetch(); setRefreshing(false); }} tintColor={colors.primary} />}
          ListHeaderComponent={() => (
            <View style={s.header}>
              <Text style={s.title}>Discover</Text>
              <Text style={s.sub}>{data.scoredCount} scored · {items.length} stocks</Text>
            </View>
          )}
          contentContainerStyle={{ paddingHorizontal: 10, paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 20 }}
          renderItem={({ item: pair }) => (
            <View style={{ flexDirection: "row" }}>
              {pair[0] ? <DiscoverCard item={pair[0]} /> : <View style={{ flex: 1, margin: 6 }} />}
              {pair[1] ? <DiscoverCard item={pair[1]} /> : <View style={{ flex: 1, margin: 6 }} />}
            </View>
          )}
        />
      )}
    </View>
  );
}
