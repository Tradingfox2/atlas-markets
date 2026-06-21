import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import { ActivityIndicator, FlatList, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";

import { useColors } from "@/hooks/useColors";
import { apiGet } from "@/lib/apiClient";

interface EarningsEvent { symbol: string; date: string; epsEstimated?: number | null; eps?: number | null; time?: string; }
interface IpoEvent { symbol: string; company?: string; date: string; priceRange?: string; shares?: number; }
interface CalendarData { configured: boolean; rangeFrom: string; rangeTo: string; earnings: EarningsEvent[]; ipos: IpoEvent[]; }

type Tab = "earnings" | "ipos";

export default function CalendarScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>("earnings");
  const { data, isLoading } = useQuery({ queryKey: ["calendar"], queryFn: () => apiGet<CalendarData>("/api/calendar"), staleTime: 300_000 });

  const earnings = data?.earnings ?? [];
  const ipos = data?.ipos ?? [];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ paddingHorizontal: 16, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 8), paddingBottom: 0, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 12 }}>
          <Pressable onPress={() => router.back()} style={{ padding: 8, marginRight: 8 }}><Feather name="arrow-left" size={22} color={colors.foreground} /></Pressable>
          <Text style={{ flex: 1, fontSize: 18, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>Calendar</Text>
          {data?.rangeFrom && <Text style={{ fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>{data.rangeFrom} → {data.rangeTo}</Text>}
        </View>
        <View style={{ flexDirection: "row", gap: 8, paddingBottom: 12 }}>
          {(["earnings", "ipos"] as Tab[]).map((t) => (
            <Pressable key={t} onPress={() => setTab(t)}
              style={{ paddingHorizontal: 16, paddingVertical: 7, borderRadius: 20, backgroundColor: tab === t ? colors.primary : colors.panel2 }}>
              <Text style={{ fontSize: 13, fontWeight: "700" as const, color: tab === t ? colors.primaryForeground : colors.mutedForeground, fontFamily: "Inter_700Bold", textTransform: "capitalize" }}>
                {t === "earnings" ? `Earnings (${earnings.length})` : `IPOs (${ipos.length})`}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={colors.primary} size="large" /></View>
      ) : !data?.configured ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32 }}>
          <Feather name="calendar" size={40} color={colors.mutedForeground} />
          <Text style={{ fontSize: 15, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold", marginTop: 16 }}>Not configured</Text>
          <Text style={{ fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 4, textAlign: "center" }}>Add FMP_API_KEY to load calendar data.</Text>
        </View>
      ) : tab === "earnings" ? (
        <FlatList
          data={earnings}
          keyExtractor={(e, i) => `${e.symbol}_${i}`}
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
          ListEmptyComponent={() => <View style={{ padding: 40, alignItems: "center" }}><Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>No earnings in this period</Text></View>}
          renderItem={({ item: e }) => (
            <Pressable onPress={() => router.push({ pathname: "/asset", params: { ticker: e.symbol } })}
              style={({ pressed }) => ({ backgroundColor: pressed ? colors.panel2 : "transparent", flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: colors.border })}
              testID={`earnings-row-${e.symbol}`}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "600" as const, color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>{e.symbol}</Text>
                <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>{e.date}{e.time ? ` · ${e.time}` : ""}</Text>
              </View>
              {e.epsEstimated != null && (
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>EPS est.</Text>
                  <Text style={{ fontSize: 14, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>${(e.epsEstimated).toFixed(2)}</Text>
                </View>
              )}
            </Pressable>
          )}
        />
      ) : (
        <FlatList
          data={ipos}
          keyExtractor={(ipo, i) => `${ipo.symbol}_${i}`}
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
          ListEmptyComponent={() => <View style={{ padding: 40, alignItems: "center" }}><Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>No IPOs in this period</Text></View>}
          renderItem={({ item: ipo }) => (
            <View style={{ flexDirection: "row", alignItems: "center", paddingVertical: 12, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: colors.border }} testID={`ipo-row-${ipo.symbol}`}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 15, fontWeight: "600" as const, color: colors.foreground, fontFamily: "Inter_600SemiBold" }}>{ipo.symbol}</Text>
                {ipo.company && <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }} numberOfLines={1}>{ipo.company}</Text>}
                <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>{ipo.date}</Text>
              </View>
              {ipo.priceRange && <Text style={{ fontSize: 13, fontWeight: "600" as const, color: colors.blue, fontFamily: "Inter_600SemiBold" }}>{ipo.priceRange}</Text>}
            </View>
          )}
        />
      )}
    </View>
  );
}
