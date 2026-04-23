import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  Animated,
  Alert,
  Modal,
} from "react-native";
import {
  useEffect,
  useState,
  useCallback,
  useRef,
} from "react";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import { useAuthStore } from "@/src/store/auth.store";
import { transactionsApi, Transaction, formatAmount } from "@/src/api/transactions.api";
import { TransactionModal } from "@/src/components/TransactionModal";
import { getCatCfg } from "@/src/constants/transactions";
import { goalsApi, Goal } from "../../src/api/goals.api";
import { colors, spacing, fontSize, radius } from "@/src/theme";

// ── Goal ticker helpers ───────────────────────────────────────────────────
function goalEmoji(title: string): string {
  const t = title.toLowerCase();
  if (t.includes("japan") || t.includes("trip") || t.includes("travel")) return "✈️";
  if (t.includes("laptop") || t.includes("computer") || t.includes("mac")) return "💻";
  if (t.includes("car"))       return "🚗";
  if (t.includes("house") || t.includes("home")) return "🏠";
  if (t.includes("emergency")) return "🛡️";
  if (t.includes("phone"))     return "📱";
  if (t.includes("education") || t.includes("school")) return "📚";
  return "🎯";
}

function isGoalOnTrack(g: Goal): boolean {
  if (!g.deadline) return true;
  const proj = g.projected_completion_date ?? g.deadline;
  return proj <= g.deadline;
}

// ── Goal ticker ───────────────────────────────────────────────────────────
function GoalTicker({ goals }: { goals: Goal[] }) {
  const [idx, setIdx]  = useState(0);
  const fadeAnim       = useRef(new Animated.Value(1)).current;
  const slideAnim      = useRef(new Animated.Value(0)).current;

  const tick = useCallback(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 0,   duration: 280, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: -14, duration: 280, useNativeDriver: true }),
    ]).start(() => {
      setIdx((p) => (p + 1) % goals.length);
      slideAnim.setValue(14);
      Animated.parallel([
        Animated.timing(fadeAnim,  { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start();
    });
  }, [goals.length, fadeAnim, slideAnim]);

  useEffect(() => {
    if (goals.length <= 1) return;
    const id = setInterval(tick, 2200);
    return () => clearInterval(id);
  }, [goals.length, tick]);

  if (goals.length === 0) return null;

  const g       = goals[idx];
  const onTrack = isGoalOnTrack(g);
  const emoji   = goalEmoji(g.title);
  const label   = onTrack
    ? `${emoji} ${g.title} — on track`
    : `${emoji} ${g.title} — ⚠ behind schedule`;
  const textCol = onTrack ? "#6ECC8E" : "#FFB547";

  return (
    <View style={styles.tickerPill}>
      <Animated.Text
        style={[styles.tickerText, { color: textCol, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}
        numberOfLines={1}
      >
        {label}
      </Animated.Text>
    </View>
  );
}

// ── Saved stat synced to ticker ───────────────────────────────────────────
function SavedStat({ goals, tickerIdx, currency }: { goals: Goal[]; tickerIdx: number; currency: string }) {
  const fadeAnim  = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const prevIdx   = useRef(tickerIdx);

  useEffect(() => {
    if (prevIdx.current === tickerIdx) return;
    prevIdx.current = tickerIdx;
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 0,   duration: 280, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: -14, duration: 280, useNativeDriver: true }),
    ]).start(() => {
      slideAnim.setValue(14);
      Animated.parallel([
        Animated.timing(fadeAnim,  { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 300, useNativeDriver: true }),
      ]).start();
    });
  }, [tickerIdx]);

  if (goals.length === 0) return (
    <View style={styles.statCard}>
      <Text style={styles.statVal}>—</Text>
      <Text style={styles.statLbl}>SAVED</Text>
    </View>
  );

  const g      = goals[tickerIdx % goals.length];
  const emoji  = goalEmoji(g.title);
  const name   = g.title.split(" ").slice(0, 2).join(" ");
  const amount = (g.current_amount_centimes / 100).toLocaleString("en-GB", { minimumFractionDigits: 0 });

  return (
    <View style={styles.statCard}>
      <Animated.View style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
        <Text style={styles.statVal}>{amount}</Text>
        <Text style={styles.statLbl}>SAVED</Text>
        <Text style={styles.statSub} numberOfLines={1}>{emoji} {name}</Text>
      </Animated.View>
    </View>
  );
}

// ── Balance Card ──────────────────────────────────────────────────────────
function BalanceCard({ net, expenses, goals, currency }: { net: number; expenses: number; goals: Goal[]; currency: string }) {
  const [tickerIdx, setTickerIdx] = useState(0);

  useEffect(() => {
    if (goals.length <= 1) return;
    const id = setInterval(() => setTickerIdx((p) => (p + 1) % goals.length), 2200);
    return () => clearInterval(id);
  }, [goals.length]);

  const month = new Date().toLocaleString("en-GB", { month: "long", year: "numeric" }).toUpperCase();
  const isPos = net >= 0;

  return (
    <View style={styles.balCard}>
      <Text style={styles.balLabel}>NET BALANCE · {month}</Text>
      <Text style={styles.balAmt}>
        {isPos ? "" : "-"}
        {Math.abs(net / 100).toLocaleString("en-GB", { minimumFractionDigits: 0 })}{" "}
        <Text style={styles.balCurrency}>{currency}</Text>
      </Text>
      {goals.length > 0 && <GoalTicker goals={goals} />}
      <View style={styles.balDivider} />
      <View style={styles.statRow}>
        <View style={styles.statCard}>
          <Text style={styles.statVal}>{(expenses / 100).toLocaleString("en-GB", { minimumFractionDigits: 0 })}</Text>
          <Text style={styles.statLbl}>EXPENSES</Text>
          <Text style={styles.statSub}>this month</Text>
        </View>
        <View style={styles.statDivider} />
        <SavedStat goals={goals} tickerIdx={tickerIdx} currency={currency} />
      </View>
    </View>
  );
}

// ── Spending chart ────────────────────────────────────────────────────────
function SpendingChart({ transactions }: { transactions: Transaction[] }) {
  const totals: Record<string, number> = {};
  for (const tx of transactions.filter((t) => t.type === "expense")) {
    const cat = tx.category.toLowerCase();
    totals[cat] = (totals[cat] ?? 0) + tx.amount_centimes;
  }
  const LABELS = [
    { key: "food", label: "Food" }, { key: "transport", label: "Trans" },
    { key: "shopping", label: "Shop" }, { key: "bills", label: "Bills" },
    { key: "entertainment", label: "Ent" }, { key: "travel", label: "Travel" },
  ];
  const max = Math.max(...LABELS.map((l) => totals[l.key] ?? 0), 1);
  return (
    <View style={styles.chartSection}>
      <Text style={styles.sectionLabel}>THIS MONTH</Text>
      <View style={styles.bars}>
        {LABELS.map(({ key, label }) => {
          const val = totals[key] ?? 0;
          const h = Math.max(4, Math.round((val / max) * 60));
          const cfg = getCatCfg(key);
          return (
            <View key={key} style={styles.barCol}>
              <View style={styles.barTrack}>
                <View style={[styles.bar, { height: h, backgroundColor: val > 0 ? cfg.bar : colors.border }]} />
              </View>
              <Text style={styles.barLabel}>{label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

// ── Transaction row ───────────────────────────────────────────────────────
function TxRow({ tx, onDelete }: { tx: Transaction; onDelete: (t: Transaction) => void }) {
  const isExp = tx.type === "expense";
  const cfg = getCatCfg(tx.category);
  return (
    <TouchableOpacity 
      style={styles.txRow} 
      onLongPress={() => onDelete(tx)}
      activeOpacity={0.7}
    >
      <View style={[styles.txIcon, { backgroundColor: cfg.bg }]}>
        <Text style={[styles.txIconText, { color: cfg.color }]}>{tx.category.charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.txMeta}>
        <Text style={styles.txMerchant} numberOfLines={1}>{tx.merchant_name}</Text>
        <Text style={styles.txCat}>{isExp ? tx.category : "Income"}</Text>
      </View>
      <Text style={[styles.txAmt, { color: isExp ? colors.danger : colors.success }]}>
        {isExp ? "-" : "+"}
        {(tx.amount_centimes / 100).toLocaleString("en-GB", { minimumFractionDigits: 0 })}
      </Text>
    </TouchableOpacity>
  );
}

// ── AI Insight card ───────────────────────────────────────────────────────
function AIInsight() {
  return (
    <View style={styles.insightCard}>
      <View style={styles.insightAccent} />
      <View style={styles.insightBody}>
        <Text style={styles.insightLabel}>AI INSIGHT</Text>
        <Text style={styles.insightText}>Shopping spike detected — 4.7× your average. Tap to review.</Text>
      </View>
    </View>
  );
}

// ── FAB fan menu ──────────────────────────────────────════════════════════
const FAB_ITEMS = [
  { label: "Add Transaction", bg: colors.cardDark, icon: "+" },
  { label: "Categories",      bg: "#3B7CB8",       icon: "🗂️" },
  { label: "Goals",           bg: colors.primary,  icon: "🎯" },
  { label: "Budgets",         bg: "#B5621E",       icon: "📊" },
] as const;

type FABItem = typeof FAB_ITEMS[number];

function FABMenu({ onAddTransaction }: { onAddTransaction: () => void }) {
  const [open, setOpen]   = useState(false);
  const anims             = useRef(FAB_ITEMS.map(() => new Animated.Value(0))).current;
  const fadeAnims         = useRef(FAB_ITEMS.map(() => new Animated.Value(0))).current;
  const backdropOpacity   = useRef(new Animated.Value(0)).current;

  function openMenu() {
    setOpen(true);
    Animated.parallel([
      Animated.timing(backdropOpacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      ...FAB_ITEMS.map((_, i) =>
        Animated.stagger(55 * i, [
          Animated.parallel([
            Animated.spring(anims[i],     { toValue: 1, useNativeDriver: true, tension: 80, friction: 9 }),
            Animated.timing(fadeAnims[i], { toValue: 1, duration: 200, useNativeDriver: true }),
          ]),
        ])
      ),
    ]).start();
  }

  function closeMenu() {
    Animated.parallel([
      Animated.timing(backdropOpacity, { toValue: 0, duration: 180, useNativeDriver: true }),
      ...FAB_ITEMS.map((_, i) =>
        Animated.parallel([
          Animated.timing(anims[i],     { toValue: 0, duration: 160, useNativeDriver: true }),
          Animated.timing(fadeAnims[i], { toValue: 0, duration: 120, useNativeDriver: true }),
        ])
      ),
    ]).start(() => setOpen(false));
  }

  function handleItem(item: FABItem) {
    closeMenu();
    setTimeout(() => {
      if (item.label === "Add Transaction") onAddTransaction();
      else if (item.label === "Categories") router.push("/categories");
      else if (item.label === "Goals")      router.push("/goals");
      else if (item.label === "Budgets")    router.push("/budgets");
    }, 180);
  }

  const ITEM_STEP = 60;

  return (
    <>
      {open && (
        <Animated.View style={[styles.fabBackdrop, { opacity: backdropOpacity }]} pointerEvents="auto">
          <TouchableOpacity style={{ flex: 1 }} onPress={closeMenu} activeOpacity={1} />
        </Animated.View>
      )}

      {FAB_ITEMS.map((item, i) => {
        const translateY = anims[i].interpolate({
          inputRange: [0, 1],
          outputRange: [0, -(ITEM_STEP * (i + 1))],
        });
        return (
          <Animated.View
            key={item.label}
            style={[styles.fabItemWrap, { opacity: fadeAnims[i], transform: [{ translateY }], zIndex: 100 + i }]}
            pointerEvents={open ? "auto" : "none"}
          >
            <TouchableOpacity style={styles.fabItemRow} onPress={() => handleItem(item)} activeOpacity={0.85}>
              <View style={styles.fabLabel}>
                <Text style={styles.fabLabelTxt}>{item.label}</Text>
              </View>
              <View style={[styles.fabItemBtn, { backgroundColor: item.bg }]}>
                <Text style={styles.fabItemIcon}>{item.icon}</Text>
              </View>
            </TouchableOpacity>
          </Animated.View>
        );
      })}

      <TouchableOpacity
        style={styles.fab}
        onPress={open ? closeMenu : openMenu}
        activeOpacity={0.85}
      >
        <Text style={styles.fabIcon}>+</Text>
      </TouchableOpacity>
    </>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────
export default function DashboardScreen() {
  const { user } = useAuthStore();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals]               = useState<Goal[]>([]);
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);
  const [error, setError]               = useState(false);
  const [sheetOpen, setSheetOpen]       = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setError(false);
      const [txRes, goalRes] = await Promise.all([
        transactionsApi.list({ limit: 10 }),
        goalsApi.list(),
      ]);
      setTransactions(txRes.data.transactions);
      setGoals(goalRes.data.filter((g) => g.status === "active"));
    } catch { setError(true); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  const onRefresh = useCallback(() => { setRefreshing(true); fetchData(); }, [fetchData]);

  async function handleDelete(tx: Transaction) {
    Alert.alert(
      "Delete Transaction",
      `Are you sure you want to delete "${tx.merchant_name}"?`,
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive",
          onPress: async () => {
            try {
              await transactionsApi.delete(tx.id);
              fetchData();
            } catch (e: any) {
              Alert.alert("Error", "Could not delete transaction.");
            }
          }
        }
      ]
    );
  }

  const firstName = user?.display_name?.split(" ")[0] ?? "there";
  const currency  = user?.currency ?? "MAD";
  const expenses  = transactions.filter((t) => t.type === "expense").reduce((s, t) => s + t.amount_centimes, 0);
  const income    = transactions.filter((t) => t.type === "income").reduce((s, t) => s + t.amount_centimes, 0);
  const net       = income - expenses;
  const recent    = transactions.slice(0, 3);

  if (loading) return <SafeAreaView style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></SafeAreaView>;

  if (error) return (
    <SafeAreaView style={styles.centered}>
      <Text style={{ fontSize: 32 }}>⚠️</Text>
      <Text style={styles.txMerchant}>Could not load data</Text>
      <TouchableOpacity style={styles.retryBtn} onPress={fetchData}><Text style={styles.retryText}>Try again</Text></TouchableOpacity>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.root}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hello, {firstName} 👋</Text>
            <Text style={styles.headerDate}>
              {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}
            </Text>
          </View>
          <TouchableOpacity style={styles.avatar} onPress={() => router.push("/(tabs)/profile" as any)}>
            <Text style={styles.avatarText}>{firstName.charAt(0).toUpperCase()}</Text>
          </TouchableOpacity>
        </View>

        {/* Balance card */}
        <BalanceCard net={net} expenses={expenses} goals={goals} currency={currency} />

        {/* Spending chart */}
        <SpendingChart transactions={transactions} />

        {/* Recent transactions */}
        <View style={styles.recentSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>RECENT</Text>
            <TouchableOpacity onPress={() => router.push("/(tabs)/transactions")}>
              <Text style={styles.seeAll}>See all →</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.recentCard}>
            {recent.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={{ fontSize: 30 }}>💸</Text>
                <Text style={styles.txCat}>No transactions yet</Text>
              </View>
            ) : (
              recent.map((tx, i) => (
                <View key={tx.id}>
                  <TxRow tx={tx} onDelete={handleDelete} />
                  {i < recent.length - 1 && <View style={styles.rowDiv} />}
                </View>
              ))
            )}
          </View>
        </View>

        {/* AI Insight */}
        <AIInsight />
      </ScrollView>

      <FABMenu onAddTransaction={() => setSheetOpen(true)} />

      <TransactionModal
        visible={sheetOpen}
        onClose={() => setSheetOpen(false)}
        onSaved={fetchData}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:     { flex: 1, backgroundColor: colors.background },
  root:     { flex: 1 },
  content:  { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: 120, gap: spacing.lg },
  centered: { flex: 1, backgroundColor: colors.background, justifyContent: "center", alignItems: "center", gap: spacing.md },

  header:     { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  greeting:   { fontSize: fontSize.xl, fontWeight: "700", color: colors.text, letterSpacing: -0.4 },
  headerDate: { fontSize: fontSize.sm, color: colors.textMuted, marginTop: 2 },
  avatar:     { width: 38, height: 38, borderRadius: radius.full, backgroundColor: colors.primaryMuted, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: fontSize.md, fontWeight: "700", color: colors.primary },

  balCard:     { backgroundColor: colors.cardDark, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.md },
  balLabel:    { fontSize: 10, fontWeight: "600", color: "rgba(255,255,255,0.4)", letterSpacing: 0.8 },
  balAmt:      { fontSize: 40, fontWeight: "700", color: colors.white, letterSpacing: -1.5, fontVariant: ["tabular-nums"] },
  balCurrency: { fontSize: 22, fontWeight: "500", color: "rgba(255,255,255,0.5)" },
  tickerPill:  { alignSelf: "flex-start", backgroundColor: "rgba(255,255,255,0.08)", borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, overflow: "hidden", maxWidth: "100%" },
  tickerText:  { fontSize: fontSize.sm, fontWeight: "600" },
  balDivider:  { height: 1, backgroundColor: "rgba(255,255,255,0.08)" },
  statRow:     { flexDirection: "row", alignItems: "center" },
  statCard:    { flex: 1, gap: 3, overflow: "hidden" },
  statVal:     { fontSize: 22, fontWeight: "700", color: colors.white, fontVariant: ["tabular-nums"] },
  statLbl:     { fontSize: 9, fontWeight: "700", color: "rgba(255,255,255,0.4)", letterSpacing: 0.7, textTransform: "uppercase" },
  statSub:     { fontSize: 10, color: "rgba(255,255,255,0.35)", marginTop: 1 },
  statDivider: { width: 1, height: 42, backgroundColor: "rgba(255,255,255,0.1)", marginHorizontal: spacing.lg },

  chartSection: { gap: spacing.sm },
  sectionLabel: { fontSize: 10, fontWeight: "700", color: colors.textMuted, letterSpacing: 0.8 },
  bars:         { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  barCol:       { flex: 1, alignItems: "center", gap: spacing.xs },
  barTrack:     { height: 60, justifyContent: "flex-end", width: "75%" },
  bar:          { width: "100%", borderRadius: 4 },
  barLabel:     { fontSize: 10, color: colors.textMuted, fontWeight: "500" },

  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  seeAll:        { fontSize: fontSize.sm, fontWeight: "600", color: colors.primary },
  recentSection: { gap: spacing.sm },
  recentCard:    { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  txRow:         { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.md, paddingVertical: spacing.md, gap: spacing.md },
  txIcon:        { width: 40, height: 40, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  txIconText:    { fontSize: fontSize.md, fontWeight: "700" },
  txMeta:        { flex: 1, gap: 2 },
  txMerchant:    { fontSize: fontSize.sm, fontWeight: "600", color: colors.text },
  txCat:         { fontSize: fontSize.xs, color: colors.textMuted, textTransform: "capitalize" },
  txAmt:         { fontSize: fontSize.sm, fontWeight: "700", fontVariant: ["tabular-nums"] },
  rowDiv:        { height: 1, backgroundColor: colors.border, marginLeft: 40 + spacing.md * 2 },
  emptyState:    { alignItems: "center", paddingVertical: spacing.xxl, gap: spacing.sm },

  insightCard:   { flexDirection: "row", backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, overflow: "hidden" },
  insightAccent: { width: 4, backgroundColor: colors.primary },
  insightBody:   { flex: 1, padding: spacing.md, gap: spacing.xs },
  insightLabel:  { fontSize: 10, fontWeight: "700", color: colors.primary, letterSpacing: 0.8 },
  insightText:   { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 20 },

  fab: {
    position: "absolute",
    bottom: 24,
    right: spacing.lg,
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 200,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  fabIcon: { fontSize: 24, fontWeight: "400", color: colors.white, lineHeight: 28 },

  fabBackdrop: {
    position: "absolute",
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: "rgba(28,25,23,0.55)",
    zIndex: 90,
  },

  fabItemWrap: {
    position: "absolute",
    bottom: 24,
    right: spacing.lg,
    alignItems: "flex-end",
    zIndex: 150,
  },
  fabItemRow:  { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  fabLabel:    { backgroundColor: colors.surface, borderRadius: radius.full, paddingHorizontal: spacing.md, paddingVertical: 7, shadowColor: "#000", shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  fabLabelTxt: { fontSize: fontSize.sm, fontWeight: "600", color: colors.text },
  fabItemBtn:  { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  fabItemIcon: { fontSize: 16, color: colors.white },

  retryBtn:   { paddingHorizontal: spacing.xl, paddingVertical: spacing.sm, backgroundColor: colors.primary, borderRadius: radius.full },
  retryText:  { fontSize: fontSize.sm, fontWeight: "700", color: colors.white },
});