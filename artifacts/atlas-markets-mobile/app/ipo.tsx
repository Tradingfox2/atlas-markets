import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { ActivityIndicator, FlatList, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";

import { useColors } from "@/hooks/useColors";
import { apiGet } from "@/lib/apiClient";

interface IpoItem { symbol: string; company?: string; date: string; priceRange?: string; shares?: number; exchange?: string; }
interface IpoData { configured: boolean; ipos: IpoItem[]; }

export default function IpoScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { data, isLoading } = useQuery({ queryKey: ["ipos"], queryFn: () => apiGet<IpoData>("/api/ipos"), staleTime: 300_000 });

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingTop: insets.top + (Platform.OS === "web" ? 67 : 8), paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.border }}>
        <Pressable onPress={() => router.back()} style={{ padding: 8, marginRight: 8 }}><Feather name="arrow-left" size={22} color={colors.foreground} /></Pressable>
        <Text style={{ flex: 1, fontSize: 18, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>IPO Center</Text>
        {data?.ipos && <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>Next 60 days</Text>}
      </View>
      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={colors.primary} size="large" /></View>
      ) : !data?.configured ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 32 }}>
          <Feather name="trending-up" size={40} color={colors.mutedForeground} />
          <Text style={{ fontSize: 15, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold", marginTop: 16 }}>Not configured</Text>
          <Text style={{ fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 4, textAlign: "center" }}>Add FMP_API_KEY to load IPO data.</Text>
        </View>
      ) : (
        <FlatList
          data={data.ipos}
          keyExtractor={(ipo, i) => `${ipo.symbol}_${i}`}
          contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
          ListEmptyComponent={() => (
            <View style={{ padding: 40, alignItems: "center" }}>
              <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>No upcoming IPOs found</Text>
            </View>
          )}
          renderItem={({ item: ipo }) => (
            <View style={{ paddingVertical: 14, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: colors.border }} testID={`ipo-row-${ipo.symbol}`}>
              <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 16, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>{ipo.symbol}</Text>
                  {ipo.company && <Text style={{ fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 2 }} numberOfLines={1}>{ipo.company}</Text>}
                  <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 4 }}>{ipo.date}{ipo.exchange ? ` · ${ipo.exchange}` : ""}</Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  {ipo.priceRange && (
                    <View style={{ backgroundColor: `${colors.blue}22`, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 }}>
                      <Text style={{ fontSize: 13, fontWeight: "700" as const, color: colors.blue, fontFamily: "Inter_700Bold" }}>{ipo.priceRange}</Text>
                    </View>
                  )}
                  {ipo.shares != null && (
                    <Text style={{ fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 4 }}>
                      {(ipo.shares / 1_000_000).toFixed(1)}M shares
                    </Text>
                  )}
                </View>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}
