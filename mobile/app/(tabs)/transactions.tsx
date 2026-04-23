import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  SafeAreaView,
  TextInput,
  ListRenderItemInfo,
  Alert,
} from "react-native";
import { useState, useEffect, useCallback, useMemo } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { transactionsApi, Transaction } from "@/src/api/transactions.api";
import { useAuthStore } from "@/src/store/auth.store";
import { colors, spacing, fontSize, radius } from "@/src/theme";
import { TransactionModal } from "@/src/components/TransactionModal";
import { getCatCfg } from "@/src/constants/transactions";

// Gesture & Animation
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring, 
  runOnJS 
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

// ── Filter pills ──────────────────────────────────────────────────────────
type Filter = "all" | "expense" | "income" | "food" | "shopping";

const PILLS: { label: string; value: Filter }[] = [
  { label: "All",       value: "all"      },
  { label: "Expenses",  value: "expense"  },
  { label: "Income",    value: "income"   },
  { label: "Food",      value: "food"     },
  { label: "Shopping",  value: "shopping" },
];

// ── Helpers ───────────────────────────────────────────────────────────────
function fmtCents(c: number): string {
  return Math.abs(c / 100).toLocaleString("en-GB", { minimumFractionDigits: 0 });
}

function todayLabel(iso: string): string {
  const d   = new Date(iso);
  const now = new Date();
  const yest = new Date(); yest.setDate(now.getDate() - 1);
  if (d.toDateString() === now.toDateString())  return "TODAY";
  if (d.toDateString() === yest.toDateString()) return "YESTERDAY";
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }).toUpperCase();
}

function groupByDate(
  txs: Transaction[]
): { label: string; total: number; items: Transaction[]; rawDate: Date }[] {
  const map = new Map<string, { total: number; items: Transaction[]; rawDate: Date }>();
  for (const tx of txs) {
    const key = new Date(tx.date).toDateString();
    if (!map.has(key)) map.set(key, { total: 0, items: [], rawDate: new Date(tx.date) });
    const g = map.get(key)!;
    g.items.push(tx);
    g.total += tx.type === "expense" ? -tx.amount_centimes : tx.amount_centimes;
  }
  return Array.from(map.entries())
    .sort((a, b) => b[1].rawDate.getTime() - a[1].rawDate.getTime())
    .map(([, v]) => ({ label: todayLabel(v.rawDate.toISOString()), total: v.total, items: v.items, rawDate: v.rawDate }));
}

type ListItem =
  | { kind: "header"; label: string; total: number; currency: string }
  | { kind: "tx"; tx: Transaction }
  | { kind: "sep"; id: string }
  | { kind: "hint" };

function buildItems(
  groups: ReturnType<typeof groupByDate>,
  currency: string
): ListItem[] {
  const out: ListItem[] = [];
  out.push({ kind: "hint" });
  for (const g of groups) {
    out.push({ kind: "header", label: g.label, total: g.total, currency });
    for (let i = 0; i < g.items.length; i++) {
      out.push({ kind: "tx", tx: g.items[i] });
      if (i < g.items.length - 1)
        out.push({ kind: "sep", id: `sep-${g.items[i].id}` });
    }
  }
  return out;
}

// ── Group header ──────────────────────────────────────────────────────────
function GroupHeader({
  label, total, currency,
}: {
  label: string; total: number; currency: string;
}) {
  const isNeg = total < 0;
  return (
    <View style={styles.groupHeader}>
      <Text style={styles.groupLabel}>{label}</Text>
      <Text style={[styles.groupTotal, { color: isNeg ? colors.danger : colors.success }]}>
        {isNeg ? "-" : "+"}{fmtCents(total)} {currency}
      </Text>
    </View>
  );
}

// ── Swipeable transaction row (Reanimated) ────────────────────────────────
const SWIPE_THRESHOLD = 72;
const SNAP_OPEN       = 88;

function SwipeRow({
  tx,
  onDelete,
  onEdit,
}: {
  tx: Transaction;
  onDelete: (id: string) => void;
  onEdit: (tx: Transaction) => void;
}) {
  const translateX = useSharedValue(0);
  const isExp      = tx.type === "expense";
  const cfg        = getCatCfg(tx.category);

  const panGesture = Gesture.Pan()
    .activeOffsetX([-10, 10])
    .onUpdate((e) => {
      translateX.value = e.translationX;
    })
    .onEnd((e) => {
      if (e.translationX < -SWIPE_THRESHOLD) {
        translateX.value = withSpring(-SNAP_OPEN);
        runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Medium);
      } else if (e.translationX > SWIPE_THRESHOLD) {
        translateX.value = withSpring(SNAP_OPEN);
        runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Medium);
      } else {
        translateX.value = withSpring(0);
      }
    });

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  function snapBack() {
    translateX.value = withSpring(0);
  }

  function confirmDelete() {
    Alert.alert(
      "Delete transaction",
      `Remove "${tx.merchant_name}"?`,
      [
        { text: "Cancel", style: "cancel", onPress: snapBack },
        { text: "Delete", style: "destructive", onPress: () => { onDelete(tx.id); snapBack(); } },
      ]
    );
  }

  function handleEdit() {
    onEdit(tx);
    snapBack();
  }

  return (
    <View style={styles.swipeWrap}>
      {/* Edit zone (swiping right) */}
      <TouchableOpacity style={styles.editZone} onPress={handleEdit} activeOpacity={0.8}>
        <Text style={styles.swipeZoneIcon}>✏️</Text>
        <Text style={styles.swipeZoneText}>Edit</Text>
      </TouchableOpacity>

      {/* Delete zone (swiping left) */}
      <TouchableOpacity style={styles.deleteZone} onPress={confirmDelete} activeOpacity={0.8}>
        <Text style={styles.swipeZoneIcon}>🗑</Text>
        <Text style={styles.swipeZoneText}>Delete</Text>
      </TouchableOpacity>

      {/* Row content */}
      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.item, animStyle]}>
          <View style={styles.editIndicator} />
          <View style={styles.deleteIndicator} />

          <View style={[styles.icon, { backgroundColor: cfg.bg }]}>
            <Text style={[styles.iconText, { color: cfg.color }]}>
              {tx.category.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.meta}>
            <Text style={styles.merchant} numberOfLines={1}>{tx.merchant_name}</Text>
            <Text style={styles.detail}>{isExp ? tx.category : "Income"}</Text>
          </View>
          <Text style={[styles.amount, { color: isExp ? colors.danger : colors.success }]}>
            {isExp ? "-" : "+"}{fmtCents(tx.amount_centimes)} {tx.currency}
          </Text>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

// ── Bottom hint banner ────────────────────────────────────────────────────
// ── Compact Hint Banner ──────────────────────────────────────────────────
function HintBanner() {
  return (
    <View style={styles.hintBanner}>
      <View style={styles.hintSwipeRow}>
        <Text style={styles.hintText}>✏️ Swipe right to Edit</Text>
        <View style={styles.hintDivider} />
        <Text style={styles.hintText}>🗑 Swipe left to Delete</Text>
      </View>
    </View>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────
const PAGE_SIZE = 30;

export default function TransactionsScreen() {
  const { user } = useAuthStore();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filter, setFilter]             = useState<Filter>("all");
  const [search, setSearch]             = useState("");
  const [loading, setLoading]           = useState(true);
  const [refreshing, setRefreshing]     = useState(false);
  const [loadingMore, setLoadingMore]   = useState(false);
  const [error, setError]               = useState(false);
  const [hasMore, setHasMore]           = useState(false);
  const [offset, setOffset]             = useState(0);
  
  const [editingTx, setEditingTx]       = useState<Transaction | null>(null);

  const currency = user?.currency ?? "MAD";

  const fetchPage = useCallback(
    async (off: number, fil: Filter, replace: boolean) => {
      try {
        setError(false);
        const typeParam = fil === "expense" || fil === "income" ? fil : undefined;
        const catParam = fil !== "all" && fil !== "expense" && fil !== "income" ? fil : undefined;
        const { data } = await transactionsApi.list({
          type: typeParam,
          category: catParam,
          limit: PAGE_SIZE,
          offset: off,
        });
        setTransactions((prev) =>
          replace ? data.transactions : [...prev, ...data.transactions]
        );
        setHasMore(data.has_more);
        setOffset(off + data.transactions.length);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    []
  );

  useEffect(() => {
    setLoading(true);
    setTransactions([]);
    setOffset(0);
    fetchPage(0, filter, true);
  }, [filter, fetchPage]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setOffset(0);
    fetchPage(0, filter, true);
  }, [filter, fetchPage]);

  useFocusEffect(
    useCallback(() => {
      onRefresh();
    }, [onRefresh])
  );

  const onEndReached = useCallback(() => {
    if (!hasMore || loadingMore || loading) return;
    setLoadingMore(true);
    fetchPage(offset, filter, false);
  }, [hasMore, loadingMore, loading, offset, filter, fetchPage]);

  async function handleDelete(id: string) {
    try {
      await transactionsApi.delete(id);
      setTransactions((prev) => prev.filter((t) => t.id !== id));
      runOnJS(Haptics.notificationAsync)(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert("Error", "Could not delete transaction.");
    }
  }

  const filtered = useMemo(() => {
    if (!search.trim()) return transactions;
    const q = search.toLowerCase();
    return transactions.filter(
      (t) =>
        t.merchant_name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q)
    );
  }, [transactions, search]);

  const groups    = useMemo(() => groupByDate(filtered), [filtered]);
  const listItems = useMemo(() => buildItems(groups, currency), [groups, currency]);

  function renderItem({ item }: ListRenderItemInfo<ListItem>) {
    if (item.kind === "header")
      return <GroupHeader label={item.label} total={item.total} currency={item.currency} />;
    if (item.kind === "sep")
      return <View style={styles.sep} />;
    if (item.kind === "hint")
      return <HintBanner />;
    return <SwipeRow tx={item.tx} onDelete={handleDelete} onEdit={setEditingTx} />;
  }

  if (loading)
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
      </SafeAreaView>
    );

  if (error)
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.emptyEmoji}>⚠️</Text>
        <Text style={styles.emptyTitle}>Could not load transactions</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={onRefresh}>
          <Text style={styles.retryText}>Try again</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.topArea}>
        <Text style={styles.screenTitle}>Transactions</Text>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search transactions..."
            placeholderTextColor={colors.textFaint}
            value={search}
            onChangeText={setSearch}
            clearButtonMode="while-editing"
            autoCapitalize="none"
          />
        </View>
        <View style={styles.pillRow}>
          {PILLS.map((p) => (
            <TouchableOpacity
              key={p.value}
              style={[styles.pill, filter === p.value && styles.pillActive]}
              onPress={() => setFilter(p.value)}
              activeOpacity={0.75}
            >
              <Text style={[styles.pillText, filter === p.value && styles.pillTextActive]}>
                {p.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <FlatList
        data={listItems}
        keyExtractor={(item, i) =>
          item.kind === "tx"
            ? item.tx.id
            : item.kind === "header"
            ? `hdr-${item.label}`
            : item.kind === "hint"
            ? "hint"
            : item.id
        }
        renderItem={renderItem}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyEmoji}>🗂️</Text>
            <Text style={styles.emptyTitle}>No transactions</Text>
            <Text style={styles.emptySub}>
              {search
                ? `No results for "${search}"`
                : filter === "all"
                ? "Add your first transaction from the Home screen."
                : `No ${filter} transactions found.`}
            </Text>
          </View>
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.loadMore}>
              <ActivityIndicator size="small" color={colors.primary} />
            </View>
          ) : null
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onEndReached={onEndReached}
        onEndReachedThreshold={0.3}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
        }
      />

      <TransactionModal
        visible={!!editingTx}
        onClose={() => setEditingTx(null)}
        onSaved={onRefresh}
        initialTransaction={editingTx}
      />
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe:     { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, backgroundColor: colors.background, justifyContent: "center", alignItems: "center", gap: spacing.md },

  topArea: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    backgroundColor: colors.background,
    gap: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  screenTitle: { fontSize: fontSize.xl, fontWeight: "700", color: colors.text, letterSpacing: -0.4 },

  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 44,
    gap: spacing.sm,
  },
  searchIcon:  { fontSize: 14 },
  searchInput: { flex: 1, fontSize: fontSize.md, color: colors.text, height: "100%" },

  pillRow:        { flexDirection: "row", gap: spacing.sm },
  pill:           { paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radius.full, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  pillActive:     { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText:       { fontSize: fontSize.sm, fontWeight: "600", color: colors.textSecondary },
  pillTextActive: { color: colors.white },

  listContent: { paddingHorizontal: spacing.lg, paddingBottom: 40, flexGrow: 1 },

  groupHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
  },
  groupLabel: { fontSize: 11, fontWeight: "700", color: colors.textMuted, letterSpacing: 0.7 },
  groupTotal: { fontSize: fontSize.sm, fontWeight: "700", fontVariant: ["tabular-nums"] },

  // Swipe row
  swipeWrap: { position: "relative", overflow: "hidden", borderRadius: radius.sm, marginBottom: 1 },

  deleteZone: {
    position: "absolute",
    right: 0,
    top: 0,
    bottom: 0,
    width: 88,
    backgroundColor: colors.danger,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  editZone: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 88,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  swipeZoneIcon: { fontSize: 18, color: colors.white },
  swipeZoneText: { fontSize: fontSize.xs, fontWeight: "700", color: colors.white },

  item: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  // Visual hints on row edges
  editIndicator:   { position: "absolute", left: 0, top: "25%", bottom: "25%", width: 3, backgroundColor: colors.primary, opacity: 0.3, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  deleteIndicator: { position: "absolute", right: 0, top: "25%", bottom: "25%", width: 3, backgroundColor: colors.danger, opacity: 0.3, borderTopLeftRadius: 4, borderBottomLeftRadius: 4 },

  icon:     { width: 42, height: 42, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  iconText: { fontSize: fontSize.md, fontWeight: "700" },
  meta:     { flex: 1, gap: 3 },
  merchant: { fontSize: fontSize.sm, fontWeight: "600", color: colors.text },
  detail:   { fontSize: fontSize.xs, color: colors.textMuted, textTransform: "capitalize" },
  amount:   { fontSize: fontSize.sm, fontWeight: "700", fontVariant: ["tabular-nums"] },

  sep:      { height: 1, backgroundColor: colors.border, marginLeft: 42 + spacing.md * 2 },
  loadMore: { paddingVertical: spacing.lg, alignItems: "center" },

  // Hint banner
  hintBanner: {
    paddingVertical: 12,
    alignItems: "center",
    opacity: 0.7,
  },
  hintSwipeRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  hintDivider:  { width: 3, height: 3, borderRadius: 1.5, backgroundColor: colors.borderStrong },
  hintText:     { fontSize: 10, color: colors.textSecondary, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 },

  emptyState: { alignItems: "center", paddingTop: spacing.xxl * 2, gap: spacing.sm },
  emptyEmoji: { fontSize: 40 },
  emptyTitle: { fontSize: fontSize.md, fontWeight: "700", color: colors.text },
  emptySub:   { fontSize: fontSize.sm, color: colors.textMuted, textAlign: "center", maxWidth: 260 },
  retryBtn:   { paddingHorizontal: spacing.xl, paddingVertical: spacing.sm, backgroundColor: colors.primary, borderRadius: radius.full },
  retryText:  { fontSize: fontSize.sm, fontWeight: "700", color: colors.white },
});