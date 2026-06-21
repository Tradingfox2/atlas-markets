import AsyncStorage from "@react-native-async-storage/async-storage";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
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

import { useColors } from "@/hooks/useColors";
import { apiGet } from "@/lib/apiClient";

interface Position { ticker: string; shares: number; avgCost: number; }
interface LivePrice { price: number; changePct: number; name: string; }

const STORAGE_KEY = "atlas_portfolio_positions";

function fmt(n: number, decimals = 2) { return n.toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }); }
function pctStr(x: number) { return `${x >= 0 ? "+" : ""}${fmt(x)}%`; }

export default function PortfolioScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [positions, setPositions] = useState<Position[]>([]);
  const [prices, setPrices] = useState<Record<string, LivePrice>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [addTicker, setAddTicker] = useState("");
  const [addShares, setAddShares] = useState("");
  const [addCost, setAddCost] = useState("");
  const [addError, setAddError] = useState("");

  const loadPositions = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Position[]) : [];
    } catch { return []; }
  }, []);

  const savePositions = useCallback(async (p: Position[]) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  }, []);

  const fetchPrices = useCallback(async (pos: Position[]) => {
    if (!pos.length) return;
    const results = await Promise.all(pos.map(async (p) => {
      const q = await apiGet<{ price: number; changePct: number; name: string }>(`/api/quote/${p.ticker}`);
      return { ticker: p.ticker, data: q };
    }));
    const map: Record<string, LivePrice> = {};
    for (const r of results) {
      if (r.data) map[r.ticker] = r.data;
    }
    setPrices(map);
  }, []);

  const init = useCallback(async () => {
    const pos = await loadPositions();
    setPositions(pos);
    setLoading(false);
    await fetchPrices(pos);
  }, [loadPositions, fetchPrices]);

  useEffect(() => { init(); }, [init]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchPrices(positions);
    setRefreshing(false);
  }, [positions, fetchPrices]);

  const addPosition = async () => {
    const ticker = addTicker.toUpperCase().replace(/[^A-Z0-9.]/g, "").slice(0, 10);
    const shares = parseFloat(addShares);
    const cost = parseFloat(addCost);
    if (!ticker) { setAddError("Enter a ticker symbol"); return; }
    if (isNaN(shares) || shares <= 0) { setAddError("Enter valid share count"); return; }
    if (isNaN(cost) || cost <= 0) { setAddError("Enter valid avg cost"); return; }
    const existing = positions.findIndex((p) => p.ticker === ticker);
    const updated = [...positions];
    if (existing >= 0) {
      const old = updated[existing];
      const totalShares = old.shares + shares;
      updated[existing] = { ticker, shares: totalShares, avgCost: (old.shares * old.avgCost + shares * cost) / totalShares };
    } else {
      updated.push({ ticker, shares, avgCost: cost });
    }
    setPositions(updated);
    await savePositions(updated);
    setShowAdd(false);
    setAddTicker(""); setAddShares(""); setAddCost(""); setAddError("");
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    fetchPrices(updated);
  };

  const removePosition = (ticker: string) => {
    Alert.alert("Remove Position", `Remove ${ticker} from your portfolio?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: async () => {
        const updated = positions.filter((p) => p.ticker !== ticker);
        setPositions(updated);
        await savePositions(updated);
      }},
    ]);
  };

  const totalValue = positions.reduce((sum, p) => sum + p.shares * (prices[p.ticker]?.price ?? p.avgCost), 0);
  const totalCost = positions.reduce((sum, p) => sum + p.shares * p.avgCost, 0);
  const totalPnL = totalValue - totalCost;
  const totalPct = totalCost > 0 ? (totalPnL / totalCost) * 100 : 0;

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: { paddingHorizontal: 20, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 0) + 8, paddingBottom: 12 },
    title: { fontSize: 26, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" },
    summaryCard: { marginHorizontal: 16, marginBottom: 12, backgroundColor: colors.card, borderRadius: colors.radius, borderWidth: 1, borderColor: colors.border, padding: 16 },
    label: { fontSize: 11, fontWeight: "700" as const, color: colors.mutedForeground, fontFamily: "Inter_700Bold", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 },
    totalValue: { fontSize: 32, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" },
    pnl: { fontSize: 15, fontWeight: "600" as const, fontFamily: "Inter_600SemiBold", marginTop: 2 },
    rowContainer: { flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
    addBtn: { backgroundColor: colors.primary, borderRadius: colors.radius, margin: 16, padding: 14, alignItems: "center", flexDirection: "row", justifyContent: "center", gap: 8 },
    addBtnText: { fontSize: 14, fontWeight: "700" as const, color: colors.primaryForeground, fontFamily: "Inter_700Bold" },
    modal: { backgroundColor: colors.card, margin: 16, borderRadius: colors.radius, borderWidth: 1, borderColor: colors.border, padding: 20 },
    input: { backgroundColor: colors.panel2, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, fontSize: 14, color: colors.foreground, fontFamily: "Inter_400Regular", marginBottom: 10 },
  });

  if (loading) {
    return <View style={[s.root, { alignItems: "center", justifyContent: "center" }]}><ActivityIndicator color={colors.primary} size="large" /></View>;
  }

  return (
    <View style={s.root}>
      <FlatList
        data={positions}
        keyExtractor={(p) => p.ticker}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        contentContainerStyle={{ paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 0) + 20 }}
        ListHeaderComponent={() => (
          <>
            <View style={s.header}>
              <Text style={s.title}>Portfolio</Text>
            </View>
            {positions.length > 0 && (
              <View style={s.summaryCard}>
                <Text style={s.label}>Total Value</Text>
                <Text style={s.totalValue}>${fmt(totalValue)}</Text>
                <Text style={[s.pnl, { color: totalPnL >= 0 ? colors.teal2 : colors.red }]}>
                  {totalPnL >= 0 ? "+" : ""}${fmt(Math.abs(totalPnL))} ({pctStr(totalPct)})
                </Text>
              </View>
            )}
            {showAdd && (
              <View style={s.modal}>
                <Text style={{ fontSize: 16, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold", marginBottom: 14 }}>Add Position</Text>
                <TextInput style={s.input} placeholder="Ticker (e.g. AAPL)" placeholderTextColor={colors.mutedForeground} value={addTicker} onChangeText={(t) => setAddTicker(t.toUpperCase())} autoCapitalize="characters" />
                <TextInput style={s.input} placeholder="Shares" placeholderTextColor={colors.mutedForeground} value={addShares} onChangeText={setAddShares} keyboardType="decimal-pad" />
                <TextInput style={s.input} placeholder="Avg Cost ($)" placeholderTextColor={colors.mutedForeground} value={addCost} onChangeText={setAddCost} keyboardType="decimal-pad" />
                {addError ? <Text style={{ fontSize: 12, color: colors.red, fontFamily: "Inter_400Regular", marginBottom: 8 }}>{addError}</Text> : null}
                <View style={{ flexDirection: "row", gap: 10 }}>
                  <Pressable style={{ flex: 1, backgroundColor: colors.primary, borderRadius: 10, padding: 12, alignItems: "center" }} onPress={addPosition}>
                    <Text style={{ fontSize: 14, fontWeight: "700" as const, color: colors.primaryForeground, fontFamily: "Inter_700Bold" }}>Add</Text>
                  </Pressable>
                  <Pressable style={{ flex: 1, backgroundColor: colors.panel2, borderRadius: 10, padding: 12, alignItems: "center" }} onPress={() => { setShowAdd(false); setAddError(""); }}>
                    <Text style={{ fontSize: 14, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>Cancel</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </>
        )}
        ListEmptyComponent={() => (
          <View style={{ alignItems: "center", padding: 40 }}>
            <Feather name="briefcase" size={40} color={colors.mutedForeground} />
            <Text style={{ fontSize: 16, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold", marginTop: 16, marginBottom: 8 }}>No positions yet</Text>
            <Text style={{ fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular", textAlign: "center" }}>Add your first position to track its performance.</Text>
          </View>
        )}
        renderItem={({ item: p }) => {
          const live = prices[p.ticker];
          const currentPrice = live?.price ?? p.avgCost;
          const marketValue = p.shares * currentPrice;
          const pnl = p.shares * (currentPrice - p.avgCost);
          const pnlPct = ((currentPrice - p.avgCost) / p.avgCost) * 100;
          const up = pnl >= 0;
          return (
            <Pressable
              style={({ pressed }) => [s.rowContainer, { backgroundColor: pressed ? colors.panel2 : "transparent" }]}
              onPress={() => router.push({ pathname: "/asset", params: { ticker: p.ticker } })}
              onLongPress={() => removePosition(p.ticker)}
              testID={`portfolio-row-${p.ticker}`}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "600" as const, color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>{p.ticker}</Text>
                <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>{fmt(p.shares, 4)} sh · avg ${fmt(p.avgCost)}</Text>
                {live && <Text style={{ fontSize: 11, color: live.changePct >= 0 ? colors.teal2 : colors.red, fontFamily: "Inter_400Regular" }}>{pctStr(live.changePct)} today</Text>}
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={{ fontSize: 15, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>${fmt(marketValue)}</Text>
                <Text style={{ fontSize: 13, fontWeight: "600" as const, color: up ? colors.teal2 : colors.red, fontFamily: "Inter_600SemiBold" }}>
                  {up ? "+" : ""}${fmt(Math.abs(pnl))} ({pctStr(pnlPct)})
                </Text>
              </View>
            </Pressable>
          );
        }}
      />
      {!showAdd && (
        <Pressable style={s.addBtn} onPress={() => { setShowAdd(true); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }} testID="add-position-btn">
          <Feather name="plus" size={18} color={colors.primaryForeground} />
          <Text style={s.addBtnText}>Add Position</Text>
        </Pressable>
      )}
    </View>
  );
}
