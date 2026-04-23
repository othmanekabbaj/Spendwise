import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SafeAreaView, ActivityIndicator, RefreshControl, Alert,
  TextInput, Modal, KeyboardAvoidingView, Platform,
} from "react-native";
import { useState, useCallback, useEffect } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import { budgetsApi, Budget } from "@/src/api/budgets.api";
import { categoriesApi, Category } from "@/src/api/categories.api";
import { colors, spacing, fontSize, radius } from "@/src/theme";

// ── Helpers ───────────────────────────────────────────────────────────────
function catLabel(key: string, categories: Category[]) {
  const match = categories.find(c => c.id === key || c.name.toLowerCase() === key.toLowerCase());
  if (match) return match.icon ? `${match.icon} ${match.name}` : match.name;
  return `🗂️ ${key}`;
}

function fmtNum(centimes: number): string {
  return (centimes / 100).toLocaleString("en-GB", { minimumFractionDigits: 0 });
}

function pctColor(pct: number): string {
  if (pct >= 100) return colors.danger;
  if (pct >= 75)  return colors.warning;
  return colors.primary;
}

// ── Wireframe: Ink overview card ──────────────────────────────────────────
// "March 2026 | 4,820 / 6,000 MAD" on left, "80% used" on right
// thin progress bar at bottom
function OverviewCard({ budgets, currency }: { budgets: Budget[]; currency: string }) {
  const totalLimit = budgets.reduce((s, b) => s + b.limit_amount_centimes, 0);
  const totalSpent = budgets.reduce((s, b) => s + b.current_spend_centimes, 0);
  const pct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
  const col = pctColor(pct);
  const month = new Date().toLocaleString("en-GB", { month: "long", year: "numeric" });

  return (
    <View style={styles.ovCard}>
      {/* Top row */}
      <View style={styles.ovTop}>
        <View>
          <Text style={styles.ovPeriod}>{month.toUpperCase()}</Text>
          <View style={styles.ovAmtRow}>
            <Text style={styles.ovSpent}>{fmtNum(totalSpent)}</Text>
            <Text style={styles.ovLimit}>/{fmtNum(totalLimit)} {currency}</Text>
          </View>
        </View>
        <View style={styles.ovRight}>
          <Text style={[styles.ovPct, { color: col }]}>{pct}%</Text>
          <Text style={styles.ovPctLabel}>used</Text>
        </View>
      </View>
      {/* Global progress bar */}
      <View style={styles.ovBar}>
        <View style={[styles.ovBarFill, { width: `${Math.min(pct, 100)}%`, backgroundColor: col }]} />
      </View>
    </View>
  );
}

// ── Wireframe: Per-category budget card ───────────────────────────────────
// [Emoji Name]  [X/Y MAD right]
// [5px progress bar]
// [Over by X MAD | X MAD left]  (color encodes status)
function BudgetCard({ 
  b, 
  currency, 
  categories,
  onPress 
}: { 
  b: Budget; 
  currency: string; 
  categories: Category[];
  onPress: () => void 
}) {
  const pct  = b.limit_amount_centimes > 0
    ? Math.round((b.current_spend_centimes / b.limit_amount_centimes) * 100)
    : 0;
  const col  = pctColor(pct);
  const over = b.current_spend_centimes > b.limit_amount_centimes;
  const diff = Math.abs(b.limit_amount_centimes - b.current_spend_centimes);

  return (
    <TouchableOpacity style={styles.bCard} onPress={onPress} activeOpacity={0.7}>
      {/* Row 1: category label + amounts */}
      <View style={styles.bTop}>
        <Text style={styles.bCat}>{catLabel(b.category, categories)}</Text>
        <Text style={[styles.bAmts, { color: col }]}>
          {fmtNum(b.current_spend_centimes)}/{fmtNum(b.limit_amount_centimes)}
        </Text>
      </View>
      {/* Row 2: progress bar */}
      <View style={styles.bBarTrack}>
        <View style={[styles.bBarFill, {
          width: `${Math.min(pct, 100)}%`,
          backgroundColor: col,
        }]} />
      </View>
      {/* Row 3: status text */}
      <Text style={[styles.bStatus, { color: over ? col : colors.textMuted }]}>
        {over
          ? `Over by ${fmtNum(diff)} ${currency}`
          : `${fmtNum(diff)} ${currency} left`}
      </Text>
    </TouchableOpacity>
  );
}

// ── Add / Edit Modal ──────────────────────────────────────────────────────
function BudgetModal({
  visible, budget, onClose, onSaved, currency, allCategories,
}: {
  visible: boolean;
  budget: Budget | null;
  onClose: () => void;
  onSaved: () => void;
  currency: string;
  allCategories: Category[];
}) {
  const [category, setCategory] = useState("");
  const [limitRaw, setLimitRaw] = useState("");
  const [alertAt, setAlertAt]   = useState("80");
  const [loading, setLoading]   = useState(false);

  useEffect(() => {
    setCategory(budget?.category ?? "");
    setLimitRaw(budget ? String(budget.limit_amount_centimes / 100) : "");
    setAlertAt(budget ? String(Math.round((budget.alert_at ?? 0.8) * 100)) : "80");
  }, [budget, visible]);

  async function save() {
    const lim = parseFloat(limitRaw.replace(",", "."));
    if (!category)             return Alert.alert("Missing category", "Select a category.");
    if (isNaN(lim) || lim <= 0) return Alert.alert("Invalid limit",   "Enter a valid amount.");
    setLoading(true);
    try {
      const p = { category, limit_amount_centimes: Math.round(lim * 100), alert_at: parseInt(alertAt) / 100 };
      if (budget) await budgetsApi.update(budget.id, p);
      else        await budgetsApi.create(p);
      onSaved(); onClose();
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail ?? "Could not save.");
    } finally { setLoading(false); }
  }

  async function del() {
    if (!budget) return;
    Alert.alert("Delete budget", `Remove the ${budget.category} budget?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
        try { await budgetsApi.delete(budget.id); onSaved(); onClose(); }
        catch { Alert.alert("Error", "Could not delete."); }
      }},
    ]);
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <SafeAreaView style={styles.mSafe}>
          <ScrollView contentContainerStyle={styles.mContent} keyboardShouldPersistTaps="handled">
            <View style={styles.mHandle} />
            <Text style={styles.mTitle}>{budget ? "Edit budget" : "New budget"}</Text>

            {!budget ? (
              <>
                <Text style={styles.mLabel}>Category</Text>
                <View style={styles.catWrap}>
                  {allCategories
                    .filter(c => c.type === "expense" || c.type === "both")
                    .map((c) => (
                    <TouchableOpacity
                      key={c.id}
                      style={[styles.catChip, category === c.name.toLowerCase() && styles.catChipOn]}
                      onPress={() => setCategory(c.name.toLowerCase())}
                    >
                      <Text style={[styles.catChipTxt, category === c.name.toLowerCase() && styles.catChipTxtOn]}>
                        {c.icon ? `${c.icon} ${c.name}` : c.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                  <TouchableOpacity 
                    style={styles.catChip} 
                    onPress={() => { onClose(); router.push("/categories"); }}
                  >
                    <Text style={styles.catChipTxt}>+ New</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              <>
                <Text style={styles.mLabel}>Category</Text>
                <View style={[styles.mInput, { justifyContent: "center" }]}>
                  <Text style={{ fontSize: fontSize.md, color: colors.text }}>
                    {catLabel(budget.category, allCategories)}
                  </Text>
                </View>
              </>
            )}

            <Text style={styles.mLabel}>Monthly limit ({currency})</Text>
            <TextInput style={styles.mInput} value={limitRaw} onChangeText={setLimitRaw}
              placeholder="e.g. 2000" placeholderTextColor={colors.textFaint} keyboardType="decimal-pad" />

            <Text style={styles.mLabel}>Alert threshold</Text>
            <View style={styles.alertRow}>
              {["50","75","80","90","100"].map((v) => (
                <TouchableOpacity key={v}
                  style={[styles.alertChip, alertAt === v && styles.alertChipOn]}
                  onPress={() => setAlertAt(v)}>
                  <Text style={[styles.alertTxt, alertAt === v && styles.alertTxtOn]}>{v}%</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={[styles.saveBtn, loading && { opacity: 0.55 }]} onPress={save} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveTxt}>{budget ? "Update budget" : "Create budget"}</Text>}
            </TouchableOpacity>

            {budget && (
              <TouchableOpacity style={styles.delBtn} onPress={del}>
                <Text style={styles.delTxt}>Delete budget</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────
export default function BudgetsScreen() {
  const [budgets, setBudgets]       = useState<Budget[]>([]);
  const [allCategories, setCats]    = useState<Category[]>([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]           = useState(false);
  const [modalOpen, setModal]       = useState(false);
  const [editBudget, setEdit]       = useState<Budget | null>(null);
  const currency = "MAD";

  const load = useCallback(async () => {
    try { 
      setError(false);
      console.log("[Budgets] Fetching data...");
      
      const [bRes, cData] = await Promise.all([
        budgetsApi.list().catch(err => { console.warn("Budgets list failed", err); throw err; }),
        categoriesApi.list().catch(err => { console.warn("Categories list failed", err); throw err; }),
      ]); 
      
      setBudgets(bRes.data || []); 
      setCats(cData || []);
    }
    catch (err) {
      console.warn("[Budgets] Load failed", err);
      setError(true);
    }
    finally { 
      setLoading(false); 
      setRefreshing(false); 
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  if (loading) return <SafeAreaView style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></SafeAreaView>;

  if (error) return (
    <SafeAreaView style={styles.centered}>
      <Text style={{ fontSize: 32 }}>⚠️</Text>
      <Text style={styles.bCat}>Could not load budgets</Text>
      <TouchableOpacity style={styles.saveBtn} onPress={() => { setLoading(true); load(); }}>
        <Text style={[styles.saveTxt, { paddingHorizontal: spacing.xl }]}>Retry</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: "center" }}>
            <Text style={styles.title}>Budgets</Text>
            {allCategories.length > 0 && (
              <Text style={{ fontSize: 10, color: colors.success, fontWeight: "600" }}>● Category Sync Active</Text>
            )}
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={() => { setEdit(null); setModal(true); }}>
            <Text style={styles.addTxt}>+ Add</Text>
          </TouchableOpacity>
        </View>

        {/* Overview card — only when budgets exist */}
        {budgets.length > 0 && <OverviewCard budgets={budgets} currency={currency} />}

        {/* Empty state */}
        {budgets.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>📊</Text>
            <Text style={styles.emptyTitle}>No budgets yet</Text>
            <Text style={styles.emptySub}>Set monthly limits per category to track your spending.</Text>
            <TouchableOpacity
              style={[styles.saveBtn, { alignSelf: "stretch" }]}
              onPress={() => { setEdit(null); setModal(true); }}
            >
              <Text style={styles.saveTxt}>Create first budget</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Budget cards */}
        {budgets.map((b) => (
          <BudgetCard 
            key={b.id} 
            b={b} 
            currency={currency} 
            categories={allCategories}
            onPress={() => { setEdit(b); setModal(true); }} 
          />
        ))}
      </ScrollView>

      <BudgetModal
        visible={modalOpen}
        budget={editBudget}
        onClose={() => setModal(false)}
        onSaved={load}
        currency={currency}
        allCategories={allCategories}
      />
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe:     { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, backgroundColor: colors.background, justifyContent: "center", alignItems: "center" },
  page:     { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },

  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  back:   { fontSize: fontSize.md, color: colors.primary, fontWeight: "600" },
  title:  { fontSize: fontSize.xl, fontWeight: "700", color: colors.text, letterSpacing: -0.4 },
  addBtn: { backgroundColor: colors.primaryMuted, paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: radius.full },
  addTxt: { fontSize: fontSize.sm, fontWeight: "700", color: colors.primary },

  // Overview card — ink black, matches wireframe
  ovCard:      { backgroundColor: colors.cardDark, borderRadius: radius.lg, padding: spacing.xl, gap: spacing.md },
  ovTop:       { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  ovPeriod:    { fontSize: 10, fontWeight: "700", color: "rgba(255,255,255,0.4)", letterSpacing: 0.7, marginBottom: 6 },
  ovAmtRow:    { flexDirection: "row", alignItems: "baseline", gap: 4 },
  ovSpent:     { fontSize: 22, fontWeight: "700", color: colors.white, fontVariant: ["tabular-nums"] },
  ovLimit:     { fontSize: 13, color: "rgba(255,255,255,0.35)", fontWeight: "400" },
  ovRight:     { alignItems: "flex-end" },
  ovPct:       { fontSize: 28, fontWeight: "800", fontVariant: ["tabular-nums"] },
  ovPctLabel:  { fontSize: 10, color: "rgba(255,255,255,0.35)" },
  ovBar:       { height: 3, backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 99, overflow: "hidden" },
  ovBarFill:   { height: 3, borderRadius: 99 },

  // Budget card — white, matches wireframe layout exactly
  bCard:       { backgroundColor: colors.surface, borderRadius: radius.md, borderWidth: 0.5, borderColor: colors.border, padding: spacing.md, gap: 7 },
  bTop:        { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  bCat:        { fontSize: fontSize.md, fontWeight: "600", color: colors.text },
  bAmts:       { fontSize: fontSize.sm, fontWeight: "700", fontVariant: ["tabular-nums"] },
  bBarTrack:   { height: 5, backgroundColor: colors.surfaceAlt, borderRadius: 99, overflow: "hidden" },
  bBarFill:    { height: 5, borderRadius: 99 },
  bStatus:     { fontSize: fontSize.xs, fontWeight: "500" },

  // Empty
  empty:      { alignItems: "center", paddingVertical: 48, gap: spacing.md },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { fontSize: fontSize.lg, fontWeight: "700", color: colors.text },
  emptySub:   { fontSize: fontSize.sm, color: colors.textMuted, textAlign: "center", maxWidth: 280 },

  // Modal
  mSafe:    { flex: 1, backgroundColor: colors.surface },
  mContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: 60, gap: spacing.md },
  mHandle:  { width: 36, height: 4, backgroundColor: colors.borderStrong, borderRadius: 99, alignSelf: "center", marginBottom: spacing.sm },
  mTitle:   { fontSize: fontSize.xl, fontWeight: "700", color: colors.text, letterSpacing: -0.3 },
  mLabel:   { fontSize: fontSize.sm, fontWeight: "700", color: colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: -spacing.xs },
  mInput:   { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, height: 48, fontSize: fontSize.md, color: colors.text },
  catWrap:  { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  catChip:  { paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radius.full, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border },
  catChipOn:{ backgroundColor: colors.primaryMuted, borderColor: colors.primary },
  catChipTxt:   { fontSize: fontSize.sm, fontWeight: "600", color: colors.textMuted },
  catChipTxtOn: { color: colors.primary },
  alertRow:     { flexDirection: "row", gap: spacing.sm },
  alertChip:    { flex: 1, paddingVertical: 9, borderRadius: radius.full, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border, alignItems: "center" },
  alertChipOn:  { backgroundColor: colors.primaryMuted, borderColor: colors.primary },
  alertTxt:     { fontSize: fontSize.sm, fontWeight: "600", color: colors.textMuted },
  alertTxtOn:   { color: colors.primary },
  saveBtn:      { backgroundColor: colors.primary, borderRadius: radius.full, height: 52, alignItems: "center", justifyContent: "center" },
  saveTxt:      { fontSize: fontSize.md, fontWeight: "700", color: colors.white },
  delBtn:       { alignItems: "center", paddingVertical: spacing.md },
  delTxt:       { fontSize: fontSize.md, fontWeight: "600", color: colors.danger },
}); 