import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";

import { useColors } from "@/hooks/useColors";
import { apiGet } from "@/lib/apiClient";

interface ScreenerRow {
  ticker: string;
  name: string;
  price: number;
  changePct: number;
  composite: number;
  label: string;
  pe: number | null;
  netMargin: number | null;
}

type SortKey = "composite" | "changePct" | "pe" | "netMargin" | "price";

function scoreColor(s: number, colors: ReturnType<typeof useColors>) {
  if (s >= 70) return colors.teal;
  if (s >= 50) return colors.blue;
  if (s >= 35) return colors.amber;
  return colors.red;
}

function ScorePill({ score, label, colors }: { score: number; label: string; colors: ReturnType<typeof useColors> }) {
  const c = scoreColor(score, colors);
  return (
    <View style={{ backgroundColor: `${c}22`, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 }}>
      <Text style={{ fontSize: 12, fontWeight: "700" as const, color: c, fontFamily: "Inter_700Bold" }}>{label}</Text>
    </View>
  );
}

export default function ScreenerScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [minScore, setMinScore] = useState("0");
  const [maxPE, setMaxPE] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("composite");
  const [sortDesc, setSortDesc] = useState(true);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["screener"],
    queryFn: () => apiGet<{ configured: boolean; rows: ScreenerRow[] }>("/api/screener"),
    staleTime: 120_000,
  });

  const rows = data?.rows ?? [];
  const configured = data?.configured !== false;

  const filtered = useMemo(() => {
    let r = rows.filter((x) => x.composite >= (Number(minScore) || 0));
    if (maxPE.trim()) r = r.filter((x) => x.pe !== null && x.pe <= Number(maxPE));
    r.sort((a, b) => {
      const av = (a[sortKey] as number | null) ?? -9999;
      const bv = (b[sortKey] as number | null) ?? -9999;
      return sortDesc ? bv - av : av - bv;
    });
    return r;
  }, [rows, minScore, maxPE, sortKey, sortDesc]);

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 0);

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: { paddingHorizontal: 20, paddingTop: topPad + 8, paddingBottom: 12 },
    title: { fontSize: 26, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" },
    filterRow: { flexDirection: "row", gap: 10, marginTop: 14 },
    filterBox: { flex: 1 },
    filterLabel: { fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginBottom: 4 },
    filterInput: { backgroundColor: colors.panel, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 10, fontSize: 14, color: colors.foreground, fontFamily: "Inter_400Regular" },
    sortRow: { flexDirection: "row", gap: 6, paddingHorizontal: 20, paddingVertical: 8 },
    sortBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, borderWidth: 1 },
    sortBtnText: { fontSize: 12, fontFamily: "Inter_500Medium" },
    rowContainer: { flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
    avatar: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", marginRight: 12 },
  });

  const sortKeys: { key: SortKey; label: string }[] = [
    { key: "composite", label: "Score" },
    { key: "changePct", label: "Change" },
    { key: "price", label: "Price" },
    { key: "pe", label: "P/E" },
  ];

  return (
    <View style={s.root}>
      <View style={s.header}>
        <Text style={s.title}>Screener</Text>
        {configured && (
          <>
            <View style={s.filterRow}>
              <View style={s.filterBox}>
                <Text style={s.filterLabel}>Min Score</Text>
                <TextInput
                  style={s.filterInput}
                  placeholder="0"
                  placeholderTextColor={colors.mutedForeground}
                  value={minScore}
                  onChangeText={setMinScore}
                  keyboardType="numeric"
                  testID="min-score-input"
                />
              </View>
              <View style={s.filterBox}>
                <Text style={s.filterLabel}>Max P/E</Text>
                <TextInput
                  style={s.filterInput}
                  placeholder="Any"
                  placeholderTextColor={colors.mutedForeground}
                  value={maxPE}
                  onChangeText={setMaxPE}
                  keyboardType="numeric"
                  testID="max-pe-input"
                />
              </View>
            </View>
          </>
        )}
      </View>

      {configured && (
        <View style={s.sortRow}>
          {sortKeys.map(({ key, label }) => {
            const active = sortKey === key;
            return (
              <Pressable
                key={key}
                style={[s.sortBtn, { backgroundColor: active ? colors.primary : "transparent", borderColor: active ? colors.primary : colors.border }]}
                onPress={() => { if (sortKey === key) setSortDesc(!sortDesc); else { setSortKey(key); setSortDesc(true); } }}
              >
                <Text style={[s.sortBtnText, { color: active ? colors.primaryForeground : colors.mutedForeground }]}>
                  {label}{active ? (sortDesc ? " ↓" : " ↑") : ""}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : !configured ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32 }}>
          <Feather name="bar-chart-2" size={40} color={colors.mutedForeground} />
          <Text style={{ fontSize: 16, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold", marginTop: 16, marginBottom: 8 }}>No market data</Text>
          <Text style={{ fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular", textAlign: "center" }}>Add FMP_API_KEY to load screener data.</Text>
        </View>
      ) : filtered.length === 0 ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32 }}>
          <Feather name="search" size={40} color={colors.mutedForeground} />
          <Text style={{ fontSize: 16, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold", marginTop: 16 }}>No results</Text>
          <Text style={{ fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 4 }}>Try adjusting your filters</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.ticker}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await refetch(); setRefreshing(false); }} tintColor={colors.primary} />}
          contentContainerStyle={{ paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 20 }}
          renderItem={({ item }) => {
            const up = item.changePct >= 0;
            const scoreC = scoreColor(item.composite, colors);
            return (
              <Pressable
                style={({ pressed }) => [s.rowContainer, { backgroundColor: pressed ? colors.panel2 : "transparent" }]}
                onPress={() => router.push({ pathname: "/asset", params: { ticker: item.ticker } })}
                testID={`screener-row-${item.ticker}`}
              >
                <View style={[s.avatar, { backgroundColor: `${scoreC}22` }]}>
                  <Text style={{ fontSize: 12, fontWeight: "700" as const, color: scoreC, fontFamily: "Inter_700Bold" }}>{item.ticker.slice(0, 2)}</Text>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Text style={{ fontSize: 15, fontWeight: "600" as const, color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>{item.ticker}</Text>
                    <ScorePill score={item.composite} label={item.label} colors={colors} />
                  </View>
                  <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }} numberOfLines={1}>{item.name}</Text>
                  {item.pe !== null && <Text style={{ fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>P/E {item.pe.toFixed(1)}</Text>}
                </View>
                <View style={{ alignItems: "flex-end", gap: 2 }}>
                  <Text style={{ fontSize: 15, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>${item.price >= 1000 ? item.price.toLocaleString(undefined, { maximumFractionDigits: 0 }) : item.price.toFixed(2)}</Text>
                  <Text style={{ fontSize: 13, fontWeight: "600" as const, color: up ? colors.teal2 : colors.red, fontFamily: "Inter_600SemiBold" }}>{item.changePct >= 0 ? "+" : ""}{item.changePct.toFixed(2)}%</Text>
                  <Text style={{ fontSize: 11, fontWeight: "700" as const, color: scoreC, fontFamily: "Inter_700Bold" }}>{item.composite}</Text>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </View>
  );
}
