import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useState, useCallback } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { transactionsApi, TransactionSummaryResponse } from "@/src/api/transactions.api";
import { colors, spacing, fontSize, radius } from "@/src/theme";

// ── Sub-tab type ──────────────────────────────────────────────────────────
type Tab = "summaries" | "forecast" | "anomalies" | "peers";

const ANOMALY_COUNT = 2; // badge count

const TABS: { key: Tab; label: string; badge?: number }[] = [
  { key: "summaries", label: "Summaries"  },
  { key: "forecast",  label: "Forecast"   },
  { key: "anomalies", label: "Anomalies", badge: ANOMALY_COUNT },
  { key: "peers",     label: "Peers"      },
];

// ── Shared: AI narrative block (sage left border) ─────────────────────────
function AIBlock({ text }: { text: string }) {
  return (
    <View style={styles.aiBlock}>
      <Text style={styles.aiBlockLabel}>AI</Text>
      <Text style={styles.aiBlockText}>{text}</Text>
    </View>
  );
}

// ── Mini bar chart ────────────────────────────────────────────────────────
function MiniBarChart({
  bars,
  labels,
  highlightLast,
  activeIndex,
  onPress,
}: {
  bars: number[];
  labels: string[];
  highlightLast?: boolean;
  activeIndex?: number;
  onPress?: (index: number) => void;
}) {
  const max = Math.max(...bars, 1);
  return (
    <View style={styles.miniChart}>
      {bars.map((h, i) => {
        const barH = Math.max(4, Math.round((h / max) * 60));
        const isLast = i === bars.length - 1;
        const isActive = activeIndex === i;

        return (
          <TouchableOpacity 
            key={i} 
            style={styles.miniBarCol}
            onPress={() => onPress?.(i)}
            disabled={!onPress}
            activeOpacity={0.7}
          >
            <View style={styles.miniBarTrack}>
              <View
                style={[
                  styles.miniBar,
                  {
                    height: barH,
                    backgroundColor: isActive
                      ? colors.primary
                      : isLast && highlightLast
                      ? colors.primaryMuted
                      : colors.border,
                  },
                ]}
              />
            </View>
            <Text style={[
              styles.miniBarLabel,
              isActive && { color: colors.primary, fontWeight: "700" }
            ]}>
              {labels[i]}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ── (1) Summaries tab ─────────────────────────────────────────────────────
function SummariesTab({ 
  data, 
  refreshing, 
  onRefresh 
}: { 
  data: TransactionSummaryResponse | null; 
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  // Sync selected index when data loads or changes
  useFocusEffect(
    useCallback(() => {
      if (data && selectedIdx === null) {
        setSelectedIdx(data.monthly_trend.length - 1);
      }
    }, [data])
  );

  if (!data) return (
    <View style={styles.centered}>
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );

  // Use selected index or default to last month
  const activeIdx = selectedIdx ?? (data.monthly_trend.length - 1);
  const activeMonth = data.monthly_trend[activeIdx];

  const trendBars = data.monthly_trend.map(m => m.expense_centimes / 100);
  const trendLabels = data.monthly_trend.map(m => m.month[0]); // First letter
  
  // Format selected month name
  const monthName = activeMonth.month; // Backend returns "Mar" etc.
  
  const topCat = activeMonth.category_breakdown[0];
  const totalExp = activeMonth.expense_centimes / 100;
  
  return (
    <ScrollView
      contentContainerStyle={styles.tabContent}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
    >
      <Text style={styles.tabTitle}>Insights</Text>
      <Text style={styles.tabSub}>{activeMonth.month} 2026</Text>

      {/* Chart 1: Spending by month */}
      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>Spending by month</Text>
        <MiniBarChart
          bars={trendBars}
          labels={trendLabels}
          activeIndex={activeIdx}
          onPress={setSelectedIdx}
        />
        <AIBlock text={`Your ${activeMonth.month} spending was ${totalExp.toLocaleString("en-GB")} MAD. Tap any bar above to see the breakdown for that period.`} />
      </View>

      {/* Chart 2: Category breakdown */}
      <View style={styles.chartCard}>
        <Text style={styles.chartTitle}>Spending breakdown for {activeMonth.month}</Text>
        {activeMonth.category_breakdown.map((c) => (
          <View key={c.label} style={styles.catBarRow}>
            <View style={styles.catBarMeta}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text style={{ fontSize: 16 }}>{c.icon || "📁"}</Text>
                <Text style={styles.catBarLabel}>{c.label}</Text>
              </View>
              <Text style={[styles.catBarVal, { color: c.color }]}>
                {(c.val_centimes / 100).toLocaleString("en-GB")} MAD
              </Text>
            </View>
            <View style={styles.catBarTrack}>
              <View style={[styles.catBarFill, { width: `${c.pct}%`, backgroundColor: c.color }]} />
            </View>
          </View>
        ))}
        {topCat ? (
          <AIBlock text={`${topCat.label} represents your largest expense this month at ${topCat.pct}% of total spend. You've spent ${(topCat.val_centimes / 100).toLocaleString("en-GB")} MAD on it so far.`} />
        ) : (
          <AIBlock text="No spending recorded for this month yet. Start tracking to see your breakdown!" />
        )}
      </View>
    </ScrollView>
  );
}

// ── (2) Forecast tab ──────────────────────────────────────────────────────
function ForecastTab() {
  const MONTHS = [
    { label: "Apr", value: "5,200", warn: false },
    { label: "May", value: "4,800", warn: false },
    { label: "Jun", value: "5,600", warn: true  },
  ];
  const CATS = [
    { label: "🍔 Food",      forecast: 1800, prev: 1650, trend: "up"     },
    { label: "🚗 Transport", forecast: 950,  prev: 820,  trend: "up"     },
    { label: "🛍️ Shopping", forecast: 600,  prev: 1200, trend: "down"   },
    { label: "💡 Bills",     forecast: 680,  prev: 650,  trend: "stable" },
  ];

  return (
    <ScrollView
      contentContainerStyle={styles.tabContent}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.tabTitle}>Spending forecast</Text>
      <Text style={styles.tabSub}>LSTM + Prophet · Next 3 months · Cached weekly</Text>

      {/* Month cards grid */}
      <View style={styles.monthRow}>
        {MONTHS.map((m) => (
          <View key={m.label} style={[styles.monthCard, m.warn && styles.monthCardWarn]}>
            <Text style={styles.monthLabel}>{m.label} {m.warn ? "⚠" : ""}</Text>
            <Text style={[styles.monthValue, m.warn && { color: colors.warning }]}>
              {m.value}
            </Text>
            <Text style={styles.monthUnit}>MAD</Text>
          </View>
        ))}
      </View>

      <AIBlock text="June is elevated — historical summer pattern detected. Review your entertainment budget now." />

      <Text style={[styles.tabTitle, { marginTop: spacing.xs }]}>April — by category</Text>
      {CATS.map((c) => (
        <View key={c.label} style={styles.catDeltaRow}>
          <View style={styles.catDeltaMeta}>
            <Text style={styles.catDeltaLabel}>{c.label}</Text>
            <Text style={styles.catDeltaPrev}>Was {c.prev.toLocaleString("en-GB")} MAD</Text>
          </View>
          <Text style={styles.catDeltaVal}>{c.forecast.toLocaleString("en-GB")}</Text>
          <Text
            style={{
              fontSize: fontSize.lg,
              color:
                c.trend === "up"
                  ? colors.danger
                  : c.trend === "down"
                  ? colors.success
                  : colors.textMuted,
            }}
          >
            {c.trend === "up" ? "↑" : c.trend === "down" ? "↓" : "→"}
          </Text>
        </View>
      ))}
    </ScrollView>
  );
}

// ── (3) Anomalies tab ─────────────────────────────────────────────────────
function AnomaliesTab() {
  const [dismissed, setDismissed] = useState<string[]>([]);

  const MOCK = [
    {
      id: "1",
      title: "Unusual shopping",
      sub: "Zara — 1,800 MAD · Feb 14",
      body: "This is 4.7× your average clothing spend (385 MAD). Largest single purchase in this category in 6 months.",
      conf: "94%",
    },
    {
      id: "2",
      title: "High restaurant bill",
      sub: "Al Mounia — 680 MAD · Mar 8",
      body: "4× your median restaurant bill. Friday pattern — you typically spend more on weekends.",
      conf: "78%",
    },
  ];

  const active = MOCK.filter((m) => !dismissed.includes(m.id));

  return (
    <ScrollView
      contentContainerStyle={styles.tabContent}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.tabTitle}>Unusual transactions</Text>
      <Text style={styles.tabSub}>Detected by Isolation Forest · LLM-explained</Text>

      {active.map((item) => (
        <View key={item.id} style={styles.anomalyCard}>
          {/* Coral left-border accent */}
          <View style={styles.anomalyAccent} />
          <View style={styles.anomalyBody}>
            <View style={styles.anomalyTop}>
              <Text style={styles.anomalyTitle}>{item.title}</Text>
              <View style={styles.confBadge}>
                <Text style={styles.confText}>{item.conf}</Text>
              </View>
            </View>
            <Text style={styles.anomalySub}>{item.sub}</Text>
            <Text style={styles.anomalyText}>{item.body}</Text>
            <View style={styles.anomalyActions}>
              <TouchableOpacity
                style={styles.dismissBtn}
                onPress={() => setDismissed((prev) => [...prev, item.id])}
              >
                <Text style={styles.dismissTxt}>Dismiss</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.expectedBtn}>
                <Text style={styles.expectedTxt}>Mark expected</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ))}

      {active.length === 0 && (
        <View style={styles.resolvedNote}>
          <Text style={styles.resolvedText}>✓ All anomalies resolved — your feedback improves accuracy.</Text>
        </View>
      )}

      {dismissed.length > 0 && active.length > 0 && (
        <View style={styles.resolvedNote}>
          <Text style={styles.resolvedText}>✓ {dismissed.length} resolved this month — your feedback improves accuracy.</Text>
        </View>
      )}
    </ScrollView>
  );
}

// ── (4) Peers tab ─────────────────────────────────────────────────────────
function PeersTab() {
  const PEERS = [
    { label: "🍔 Food",      pct: "68%", desc: "spend more than you",  color: colors.success },
    { label: "🚗 Transport", pct: "42%", desc: "spend more than you",  color: colors.success },
    { label: "🛍️ Shopping", pct: "21%", desc: "spend more than you",  color: colors.danger  },
    { label: "💡 Bills",     pct: "55%", desc: "spend more than you",  color: colors.warning },
    { label: "💰 Savings",   pct: "38%", desc: "save more than you",   color: colors.warning },
  ];

  return (
    <ScrollView
      contentContainerStyle={styles.tabContent}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.tabTitle}>Peer comparison</Text>
      <Text style={styles.tabSub}>vs. similar users in Casablanca</Text>

      {/* Sky left-border cohort intro card */}
      <View style={styles.cohortCard}>
        <Text style={styles.cohortText}>
          <Text style={{ fontWeight: "700" }}>847 users</Text> with similar income bracket in Casablanca. All data anonymized with differential privacy.
        </Text>
      </View>

      <Text style={styles.peersSubLabel}>Your percentile by category</Text>
      {PEERS.map((p) => (
        <View key={p.label} style={styles.peerCard}>
          <View style={styles.peerMeta}>
            <Text style={styles.peerLabel}>{p.label}</Text>
            <Text style={styles.peerDesc}>{p.desc}</Text>
          </View>
          {/* Percentile in JetBrains Mono colored by performance */}
          <Text style={[styles.peerPct, { color: p.color }]}>{p.pct}</Text>
        </View>
      ))}

      <Text style={styles.peerFooter}>
        Your cohort is updated weekly · Last updated Mar 15
      </Text>
    </ScrollView>
  );
}

export default function InsightsScreen() {
  const [activeTab, setActiveTab] = useState<Tab>("summaries");
  const [summary, setSummary]     = useState<TransactionSummaryResponse | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadSummary = useCallback(async () => {
    try {
      const { data } = await transactionsApi.getSummary();
      setSummary(data);
    } catch (e) {
      console.warn("[Insights] Failed to load summary", e);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadSummary();
    }, [loadSummary])
  );

  return (
    <SafeAreaView style={styles.safe}>
      {/* Screen header */}
      <View style={styles.screenHeader}>
        <Text style={styles.screenTitle}>Insights</Text>
      </View>

      {/* 4-pill sub-navigation bar */}
      <View style={styles.pillNav}>
        {TABS.map((t) => {
          const isActive = activeTab === t.key;
          return (
            <TouchableOpacity
              key={t.key}
              style={[styles.navPill, isActive && styles.navPillActive]}
              onPress={() => setActiveTab(t.key)}
              activeOpacity={0.75}
            >
              <Text style={[styles.navPillTxt, isActive && styles.navPillTxtActive]}>
                {t.label}
              </Text>
              {/* Coral badge on Anomalies pill */}
              {t.badge && t.badge > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeTxt}>{t.badge}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Tab content */}
      {activeTab === "summaries" && (
        <SummariesTab 
          data={summary} 
          refreshing={refreshing} 
          onRefresh={() => { setRefreshing(true); loadSummary(); }} 
        />
      )}
      {activeTab === "forecast"  && <ForecastTab />}
      {activeTab === "anomalies" && <AnomaliesTab />}
      {activeTab === "peers"     && <PeersTab />}
    </SafeAreaView>
  );
}

  // ── Styles ────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },

  screenHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
  },
  screenTitle: { fontSize: fontSize.xl, fontWeight: "700", color: colors.text, letterSpacing: -0.4 },

  // 4-pill sub-nav — active: white bg + ink text; inactive: transparent + ink4
  pillNav: {
    flexDirection: "row",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    gap: spacing.sm,
    backgroundColor: colors.background,
  },
  navPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: colors.border,
  },
  navPillActive: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 2,
  },
  navPillTxt:       { fontSize: fontSize.sm, fontWeight: "600", color: colors.textFaint },
  navPillTxtActive: { color: colors.text },

  // Coral badge
  badge:    { backgroundColor: colors.danger, borderRadius: 99, minWidth: 16, height: 16, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  badgeTxt: { fontSize: 9, fontWeight: "800", color: colors.white },

  // Shared tab content
  tabContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxl, gap: spacing.md },
  tabTitle:   { fontSize: fontSize.lg, fontWeight: "700", color: colors.text, letterSpacing: -0.3 },
  tabSub:     { fontSize: fontSize.xs, color: colors.textMuted, marginTop: -spacing.sm },

  // AI narrative block — sage left border
  aiBlock: {
    backgroundColor: colors.primaryMuted,
    borderRadius: radius.md,
    borderLeftWidth: 3,
    borderLeftColor: colors.primary,
    padding: spacing.md,
    gap: 4,
  },
  aiBlockLabel: { fontSize: 9, fontWeight: "800", color: colors.primary, letterSpacing: 0.7, textTransform: "uppercase" },
  aiBlockText:  { fontSize: fontSize.sm, color: colors.primary, lineHeight: 20 },

  // Chart cards
  chartCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  chartTitle: { fontSize: fontSize.md, fontWeight: "600", color: colors.text },

  // Mini bar chart
  miniChart:    { flexDirection: "row", alignItems: "flex-end", height: 70, gap: spacing.xs },
  miniBarCol:   { flex: 1, alignItems: "center", gap: 4 },
  miniBarTrack: { flex: 1, justifyContent: "flex-end", width: "100%" },
  miniBar:      { width: "100%", borderRadius: 3 },
  miniBarLabel: { fontSize: 9, color: colors.textMuted },

  // Category bar rows
  catBarRow:   { gap: 5 },
  catBarMeta:  { flexDirection: "row", justifyContent: "space-between" },
  catBarLabel: { fontSize: fontSize.sm, color: colors.text },
  catBarVal:   { fontSize: fontSize.sm, fontWeight: "700", fontVariant: ["tabular-nums"] },
  catBarTrack: { height: 4, backgroundColor: colors.surfaceAlt, borderRadius: 99, overflow: "hidden" },
  catBarFill:  { height: 4, borderRadius: 99 },

  // Forecast month cards
  monthRow:      { flexDirection: "row", gap: spacing.sm },
  monthCard:     { flex: 1, backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, alignItems: "center", gap: 3 },
  monthCardWarn: { backgroundColor: colors.warningLight, borderColor: colors.warning },
  monthLabel:    { fontSize: fontSize.xs, color: colors.textMuted, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 },
  monthValue:    { fontSize: fontSize.xl, fontWeight: "700", color: colors.text, fontVariant: ["tabular-nums"] },
  monthUnit:     { fontSize: fontSize.xs, color: colors.textMuted },

  // Category delta rows
  catDeltaRow:   { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md, gap: spacing.md },
  catDeltaMeta:  { flex: 1, gap: 2 },
  catDeltaLabel: { fontSize: fontSize.sm, fontWeight: "600", color: colors.text },
  catDeltaPrev:  { fontSize: fontSize.xs, color: colors.textMuted },
  catDeltaVal:   { fontSize: fontSize.md, fontWeight: "700", color: colors.text, fontVariant: ["tabular-nums"] },

  // Anomaly cards — coral left-border
  anomalyCard:    { flexDirection: "row", backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  anomalyAccent:  { width: 4, backgroundColor: colors.danger },
  anomalyBody:    { flex: 1, padding: spacing.md, gap: spacing.xs },
  anomalyTop:     { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  anomalyTitle:   { fontSize: fontSize.sm, fontWeight: "700", color: colors.danger },
  confBadge:      { backgroundColor: colors.dangerLight, paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.full },
  confText:       { fontSize: 10, fontWeight: "700", color: colors.danger },
  anomalySub:     { fontSize: fontSize.sm, fontWeight: "600", color: colors.text },
  anomalyText:    { fontSize: fontSize.xs, color: colors.textSecondary, lineHeight: 18 },
  anomalyActions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs },
  dismissBtn:     { flex: 1, paddingVertical: 7, backgroundColor: colors.dangerLight, borderRadius: radius.full, alignItems: "center" },
  dismissTxt:     { fontSize: fontSize.xs, fontWeight: "700", color: colors.danger },
  expectedBtn:    { flex: 1, paddingVertical: 7, backgroundColor: colors.surfaceAlt, borderRadius: radius.full, alignItems: "center" },
  expectedTxt:    { fontSize: fontSize.xs, fontWeight: "700", color: colors.textMuted },
  resolvedNote:   { backgroundColor: colors.primaryMuted, borderRadius: radius.md, padding: spacing.md },
  resolvedText:   { fontSize: fontSize.sm, color: colors.primary },

  // Peers
  cohortCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 3,
    borderLeftColor: colors.info,
    padding: spacing.md,
  },
  cohortText:    { fontSize: fontSize.sm, color: colors.info, lineHeight: 20 },
  peersSubLabel: { fontSize: fontSize.sm, fontWeight: "700", color: colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5 },
  peerCard:      { flexDirection: "row", alignItems: "center", backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.md },
  peerMeta:      { flex: 1, gap: 3 },
  peerLabel:     { fontSize: fontSize.sm, fontWeight: "600", color: colors.text },
  peerDesc:      { fontSize: fontSize.xs, color: colors.textMuted },
  peerPct:       { fontSize: 22, fontWeight: "700", fontVariant: ["tabular-nums"] },
  peerFooter:    { fontSize: fontSize.xs, color: colors.textFaint, textAlign: "center" },
});