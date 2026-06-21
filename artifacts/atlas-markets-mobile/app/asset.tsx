import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTier } from "@/context/TierContext";
import { useColors } from "@/hooks/useColors";
import { apiFetch, apiGet } from "@/lib/apiClient";

interface Quote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePct: number;
  exchange?: string;
}

interface PillarScore { name: string; score: number; color: string; }
interface FundamentalScore {
  composite: number;
  label: string;
  pillars: PillarScore[];
  ratios: Record<string, number>;
}
interface AgentAnalysis { summary: string; strengths: string; risks: string; disclaimer: string; }

function ScoreRing({ score, label, size = 80 }: { score: number; label: string; size?: number }) {
  const colors = useColors();
  const color = score >= 70 ? colors.teal : score >= 50 ? colors.blue : score >= 35 ? colors.amber : colors.red;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 4, borderColor: color, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontSize: size * 0.3, fontWeight: "700" as const, color, fontFamily: "Inter_700Bold" }}>{Math.round(score)}</Text>
      <Text style={{ fontSize: 10, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>{label}</Text>
    </View>
  );
}

function PillarBar({ name, score }: { name: string; score: number }) {
  const colors = useColors();
  const color = score >= 70 ? colors.teal : score >= 50 ? colors.blue : score >= 35 ? colors.amber : colors.red;
  return (
    <View style={{ marginBottom: 10 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 4 }}>
        <Text style={{ fontSize: 13, color: colors.foreground, fontFamily: "Inter_500Medium" }}>{name}</Text>
        <Text style={{ fontSize: 13, color, fontFamily: "Inter_600SemiBold" }}>{score}</Text>
      </View>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.panel2 }}>
        <View style={{ height: 4, borderRadius: 2, width: `${score}%` as unknown as number, backgroundColor: color }} />
      </View>
    </View>
  );
}

export default function AssetScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { ticker } = useLocalSearchParams<{ ticker: string }>();
  const { tier } = useTier();

  const [quote, setQuote] = useState<Quote | null>(null);
  const [score, setScore] = useState<FundamentalScore | null>(null);
  const [analysis, setAnalysis] = useState<AgentAnalysis | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [inWatchlist, setInWatchlist] = useState(false);
  const [loading, setLoading] = useState(true);

  const sym = (ticker ?? "").toUpperCase();

  useEffect(() => {
    if (!sym) return;
    setLoading(true);
    Promise.all([
      apiGet<Quote>(`/api/quote/${sym}`),
      apiGet<{ score: FundamentalScore }>(`/api/score/${sym}`),
    ]).then(([q, s]) => {
      setQuote(q);
      if (s) setScore(s.score);
      setLoading(false);
    }).catch(() => setLoading(false));

    apiGet<{ tickers: string[] }>("/api/watchlist").then((d) => {
      if (d) setInWatchlist(d.tickers.includes(sym));
    }).catch(() => {});
  }, [sym]);

  async function runAnalysis() {
    if (tier < 2) return;
    setAnalysisLoading(true);
    setAnalysisError(null);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const res = await apiFetch(`/api/analysis/${sym}`, { headers: { "x-atlas-tier": String(tier) } });
      if (!res.ok) { const b = await res.json().catch(() => ({})); throw new Error((b as Record<string, string>).error ?? `HTTP ${res.status}`); }
      setAnalysis(await res.json());
    } catch (e) {
      setAnalysisError(e instanceof Error ? e.message : "Analysis failed");
    } finally {
      setAnalysisLoading(false);
    }
  }

  async function toggleWatchlist() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (inWatchlist) {
      await apiFetch(`/api/watchlist?ticker=${sym}`, { method: "DELETE" });
      setInWatchlist(false);
    } else {
      await apiFetch("/api/watchlist", { method: "POST", body: JSON.stringify({ ticker: sym }) });
      setInWatchlist(true);
    }
  }

  const pctStr = (x: number) => `${x >= 0 ? "+" : ""}${x.toFixed(2)}%`;
  const priceStr = (p: number) => p >= 1000 ? p.toLocaleString(undefined, { maximumFractionDigits: 0 }) : p.toFixed(2);

  const s = StyleSheet.create({
    root: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 16,
      paddingTop: insets.top + (Platform.OS === "web" ? 67 : 8),
      paddingBottom: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    backBtn: { padding: 8, marginRight: 8 },
    headerTitle: { flex: 1, fontSize: 18, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" },
    headerSub: { fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
    watchBtn: { padding: 8 },
    scroll: { flex: 1 },
    section: { margin: 16, backgroundColor: colors.card, borderRadius: colors.radius, borderWidth: 1, borderColor: colors.border, padding: 16 },
    sectionLabel: { fontSize: 11, fontWeight: "700" as const, color: colors.mutedForeground, fontFamily: "Inter_700Bold", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 14 },
    priceRow: { flexDirection: "row", alignItems: "flex-end", gap: 10, marginBottom: 4 },
    price: { fontSize: 36, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" },
    change: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 4 },
    analysisText: { fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular", lineHeight: 21 },
    analysisSubLabel: { fontSize: 11, fontWeight: "700" as const, color: colors.mutedForeground, fontFamily: "Inter_700Bold", textTransform: "uppercase", letterSpacing: 0.5, marginTop: 12, marginBottom: 4 },
    analyzeBtn: { backgroundColor: colors.primary, borderRadius: colors.radius, padding: 14, alignItems: "center", marginTop: 8 },
    analyzeBtnText: { fontSize: 14, fontWeight: "700" as const, color: colors.primaryForeground, fontFamily: "Inter_700Bold" },
    lockMsg: { fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", textAlign: "center", padding: 8 },
    disclaimer: { fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontStyle: "italic", marginTop: 10 },
  });

  if (!sym) {
    return <View style={s.root}><Text style={{ color: colors.mutedForeground, textAlign: "center", marginTop: 40 }}>No ticker specified</Text></View>;
  }

  return (
    <View style={s.root}>
      <View style={s.header}>
        <Pressable style={s.backBtn} onPress={() => router.back()} testID="back-btn">
          <Feather name="arrow-left" size={22} color={colors.foreground} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle}>{sym}</Text>
          {quote && <Text style={s.headerSub}>{quote.name}</Text>}
        </View>
        <Pressable style={s.watchBtn} onPress={toggleWatchlist} testID="watchlist-btn">
          <Feather name={inWatchlist ? "bookmark" : "bookmark"} size={20} color={inWatchlist ? colors.teal : colors.mutedForeground} />
        </Pressable>
      </View>

      <ScrollView style={s.scroll} contentInsetAdjustmentBehavior="automatic">
        {loading ? (
          <View style={{ padding: 40, alignItems: "center" }}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <>
            {quote && (
              <View style={s.section}>
                <View style={s.priceRow}>
                  <Text style={s.price}>${priceStr(quote.price)}</Text>
                </View>
                <Text style={[s.change, { color: quote.changePct >= 0 ? colors.teal2 : colors.red }]}>
                  {quote.change >= 0 ? "+" : ""}{quote.change.toFixed(2)} ({pctStr(quote.changePct)})
                </Text>
                {quote.exchange && <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 4 }}>{quote.exchange}</Text>}
              </View>
            )}

            {score && (
              <View style={s.section}>
                <Text style={s.sectionLabel}>Fundamental Score</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 20, marginBottom: 20 }}>
                  <ScoreRing score={score.composite} label={score.label} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 22, fontWeight: "700" as const, color: colors.foreground, fontFamily: "Inter_700Bold" }}>{score.label}</Text>
                    <Text style={{ fontSize: 13, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 2 }}>Composite score out of 100</Text>
                  </View>
                </View>
                {score.pillars.map((p) => <PillarBar key={p.name} name={p.name} score={p.score} />)}
              </View>
            )}

            {!score && !loading && (
              <View style={s.section}>
                <Text style={{ fontSize: 14, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>Fundamental score unavailable for this ticker.</Text>
              </View>
            )}

            <View style={s.section}>
              <Text style={s.sectionLabel}>AI Analysis</Text>
              {tier < 2 ? (
                <Text style={s.lockMsg}>Upgrade to Inform or Pro to unlock AI-powered analysis.</Text>
              ) : analysis ? (
                <>
                  <Text style={s.analysisText}>{analysis.summary}</Text>
                  <Text style={s.analysisSubLabel}>Strengths</Text>
                  <Text style={s.analysisText}>{analysis.strengths}</Text>
                  <Text style={s.analysisSubLabel}>Risks</Text>
                  <Text style={s.analysisText}>{analysis.risks}</Text>
                  <Text style={s.disclaimer}>{analysis.disclaimer}</Text>
                </>
              ) : (
                <Pressable style={s.analyzeBtn} onPress={runAnalysis} disabled={analysisLoading} testID="analyze-btn">
                  {analysisLoading
                    ? <ActivityIndicator color={colors.primaryForeground} />
                    : <Text style={s.analyzeBtnText}>Run AI Analysis</Text>
                  }
                </Pressable>
              )}
              {analysisError && <Text style={{ fontSize: 13, color: colors.red, fontFamily: "Inter_400Regular", marginTop: 8 }}>{analysisError}</Text>}
            </View>

            <View style={{ height: 40 + insets.bottom }} />
          </>
        )}
      </ScrollView>
    </View>
  );
}
