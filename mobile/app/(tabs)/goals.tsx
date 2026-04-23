import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SafeAreaView, ActivityIndicator, RefreshControl, Alert,
  TextInput, Modal, KeyboardAvoidingView, Platform,
} from "react-native";
import { useState, useCallback, useEffect } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { router } from "expo-router";
import { goalsApi, Goal } from "@/src/api/goals.api";
import { colors, spacing, fontSize, radius } from "@/src/theme";

// Gesture & Animation
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { 
  useSharedValue, 
  useAnimatedStyle, 
  withSpring, 
  runOnJS 
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";

// ── Helpers ───────────────────────────────────────────────────────────────
function fmtNum(c: number): string {
  return (c / 100).toLocaleString("en-GB", { minimumFractionDigits: 0 });
}
function fmtDate(iso?: string): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
function onTrack(g: Goal): boolean {
  if (!g.deadline) return true;
  const proj = g.projected_completion_date ?? g.deadline;
  return proj <= g.deadline;
}

// ── Swipeable Goal Row (Reanimated) ──────────────────────────────────────
const SWIPE_THRESHOLD = 72;
const SNAP_OPEN       = 88;

function SwipeGoalRow({
  goal,
  onDelete,
  onEdit,
  children,
}: {
  goal: Goal;
  onDelete: (id: string) => void;
  onEdit: (goal: Goal) => void;
  children: React.ReactNode;
}) {
  const translateX = useSharedValue(0);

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
      "Delete goal",
      `Remove "${goal.title}"?`,
      [
        { text: "Cancel", style: "cancel", onPress: snapBack },
        { text: "Delete", style: "destructive", onPress: () => { onDelete(goal.id); snapBack(); } },
      ]
    );
  }

  function handleEdit() {
    onEdit(goal);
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

      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.swipeItem, animStyle]}>
          <View style={styles.editIndicator} />
          <View style={styles.deleteIndicator} />
          {children}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

// ── Hint Banner ──────────────────────────────────────────────────────────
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

// ── Wireframe: Goal card ──────────────────────────────────────────────────
function GoalCard({
  goal, currency, onEdit, onAddContribution,
}: {
  goal: Goal; currency: string; onEdit: () => void; onAddContribution: () => void;
}) {
  const pct      = goal.target_amount_centimes > 0
    ? Math.min(100, Math.round((goal.current_amount_centimes / goal.target_amount_centimes) * 100))
    : 0;
  const track    = onTrack(goal);
  const barColor = track ? colors.primary : colors.warning;
  const circBg   = track ? colors.primaryMuted : colors.warningLight;
  const chipBg   = track ? colors.primaryMuted : colors.warningLight;
  const chipCol  = track ? colors.primary      : colors.warning;
  const chipTxt  = track ? "✓ On track"        : "⚠ Behind";

  return (
    <TouchableOpacity style={styles.gCard} onPress={onEdit} activeOpacity={0.75}>
      <View style={styles.gTop}>
        <View style={styles.gInfo}>
          <Text style={styles.gTitle}>{goal.title}</Text>
          <Text style={styles.gAmts}>
            {fmtNum(goal.current_amount_centimes)} / {fmtNum(goal.target_amount_centimes)} {currency}
          </Text>
        </View>
        <View style={[styles.gCircle, { borderColor: barColor, backgroundColor: circBg }]}>
          <Text style={[styles.gPct, { color: barColor }]}>{pct}%</Text>
        </View>
      </View>

      <View style={styles.gBarTrack}>
        <View style={[styles.gBarFill, { width: `${pct}%`, backgroundColor: barColor }]} />
      </View>

      <View style={styles.gFooter}>
        <View style={[styles.gChip, { backgroundColor: chipBg }]}>
          <Text style={[styles.gChipTxt, { color: chipCol }]}>{chipTxt}</Text>
        </View>

        <TouchableOpacity 
          style={styles.addSaveMini} 
          onPress={(e) => { e.stopPropagation(); onAddContribution(); }}
          activeOpacity={0.7}
        >
          <Text style={styles.addSaveMiniTxt}>+ Add Savings</Text>
        </TouchableOpacity>

        <Text style={styles.gProj}>
          Proj. {fmtDate(goal.projected_completion_date ?? goal.deadline)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

// ── Contribution Modal ───────────────────────────────────────────────────
function ContributeModal({
  visible, goal, onClose, onSaved, currency,
}: {
  visible: boolean; goal: Goal | null; onClose: () => void; onSaved: () => void; currency: string;
}) {
  const [amount, setAmount]   = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => { if (visible) setAmount(""); }, [visible]);

  async function handleContribute() {
    if (!goal) return;
    const a = parseFloat(amount.replace(",", "."));
    if (isNaN(a) || a <= 0) return Alert.alert("Invalid amount", "Enter a valid amount to save.");
    
    setLoading(true);
    try {
      await goalsApi.contribute(goal.id, Math.round(a * 100));
      onSaved();
      onClose();
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail ?? "Could not record contribution.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalBg}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalWrap}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add Savings</Text>
            <Text style={styles.modalSub}>to "{goal?.title}"</Text>

            <View style={styles.modalInputWrap}>
              <TextInput
                style={styles.modalInput}
                value={amount}
                onChangeText={setAmount}
                placeholder="0.00"
                placeholderTextColor={colors.textFaint}
                keyboardType="decimal-pad"
                autoFocus
              />
              <Text style={styles.modalCurrency}>{currency}</Text>
            </View>

            <View style={styles.modalActionRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
                <Text style={styles.cancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.confirmBtn, (!amount || loading) && { opacity: 0.5 }]} 
                onPress={handleContribute}
                disabled={!amount || loading}
              >
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.confirmTxt}>Confirm</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

// ── Add / Edit Modal ─────────────────────────────────────────────────────
function GoalModal({
  visible, goal, onClose, onSaved, currency,
}: {
  visible: boolean; goal: Goal | null; onClose: () => void; onSaved: () => void; currency: string;
}) {
  const [title, setTitle]     = useState("");
  const [target, setTarget]   = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setTitle(goal?.title ?? "");
    setTarget(goal ? String(goal.target_amount_centimes / 100) : "");
  }, [goal, visible]);

  async function save() {
    if (!title.trim()) return Alert.alert("Missing title", "Enter a goal name.");
    const t = parseFloat(target.replace(",", "."));
    if (isNaN(t) || t <= 0) return Alert.alert("Invalid amount", "Enter a valid target.");
    setLoading(true);
    try {
      if (goal) {
        await goalsApi.update(goal.id, {
          title: title.trim(),
          target_amount_centimes: Math.round(t * 100),
        } as any);
      } else {
        await goalsApi.create({ title: title.trim(), target_amount_centimes: Math.round(t * 100) });
      }
      onSaved(); onClose();
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail ?? "Could not save goal.");
    } finally { setLoading(false); }
  }

  async function del() {
    if (!goal) return;
    Alert.alert("Delete goal", `Remove "${goal.title}"?`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: async () => {
        try { await goalsApi.delete(goal.id); onSaved(); onClose(); }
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
            <Text style={styles.mTitle}>{goal ? "Edit goal" : "New goal"}</Text>

            <Text style={styles.mLabel}>Goal name</Text>
            <TextInput style={styles.mInput} value={title} onChangeText={setTitle}
              placeholder="e.g. Trip to Japan ✈️" placeholderTextColor={colors.textFaint} />

            <Text style={styles.mLabel}>Target amount ({currency})</Text>
            <TextInput style={styles.mInput} value={target} onChangeText={setTarget}
              placeholder="e.g. 15000" placeholderTextColor={colors.textFaint} keyboardType="decimal-pad" />

            <TouchableOpacity style={[styles.saveBtn, loading && { opacity: 0.55 }]} onPress={save} disabled={loading}>
              {loading
                ? <ActivityIndicator color="#fff" />
                : <Text style={styles.saveTxt}>{goal ? "Update goal" : "Create goal"}</Text>}
            </TouchableOpacity>

            {goal && (
              <TouchableOpacity style={styles.delBtn} onPress={del}>
                <Text style={styles.delTxt}>Delete goal</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────
export default function GoalsScreen() {
  const [goals, setGoals]           = useState<Goal[]>([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModal]       = useState(false);
  const [contribOpen, setContrib]   = useState(false);
  const [activeGoal, setActiveGoal] = useState<Goal | null>(null);
  const currency = "MAD";

  const load = useCallback(async () => {
    try { const { data } = await goalsApi.list(); setGoals(data); }
    catch {}
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const active    = goals.filter((g) => g.status === "active");
  const completed = goals.filter((g) => g.status === "completed");

  async function handleDeleteGoal(id: string) {
    try {
      await goalsApi.delete(id);
      load();
      runOnJS(Haptics.notificationAsync)(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert("Error", "Could not delete goal.");
    }
  }

  if (loading) return <SafeAreaView style={styles.centered}><ActivityIndicator size="large" color={colors.primary} /></SafeAreaView>;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.primary} />}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </TouchableOpacity>
          <View style={styles.titleBlock}>
            <Text style={styles.title}>Goals</Text>
            <Text style={styles.sub}>{active.length} active goal{active.length !== 1 ? "s" : ""}</Text>
          </View>
          <TouchableOpacity style={styles.addBtn} onPress={() => { setActiveGoal(null); setModal(true); }}>
            <Text style={styles.addTxt}>+ Add</Text>
          </TouchableOpacity>
        </View>

        <HintBanner />

        {active.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyEmoji}>🎯</Text>
            <Text style={styles.emptyTitle}>No active goals</Text>
            <Text style={styles.emptySub}>Set a savings target and track your progress.</Text>
          </View>
        ) : (
          active.map((g) => (
            <SwipeGoalRow 
              key={g.id} 
              goal={g} 
              onDelete={handleDeleteGoal} 
              onEdit={(goal) => { setActiveGoal(goal); setModal(true); }}
            >
              <GoalCard 
                goal={g} 
                currency={currency}
                onEdit={() => { setActiveGoal(g); setModal(true); }}
                onAddContribution={() => { setActiveGoal(g); setContrib(true); }} 
              />
            </SwipeGoalRow>
          ))
        )}

        {active.length > 0 && (
          <TouchableOpacity style={styles.addDashed} onPress={() => { setActiveGoal(null); setModal(true); }}>
            <Text style={styles.addDashedTxt}>+ Add goal</Text>
          </TouchableOpacity>
        )}

        {completed.length > 0 && (
          <>
            <Text style={styles.secLabel}>COMPLETED</Text>
            {completed.map((g) => (
              <SwipeGoalRow 
                key={g.id} 
                goal={g} 
                onDelete={handleDeleteGoal}
                onEdit={(goal) => { setActiveGoal(goal); setModal(true); }}
              >
                <View style={[styles.gCard, { opacity: 0.55 }]}>
                  <View style={styles.gTop}>
                    <View style={styles.gInfo}>
                      <Text style={styles.gTitle}>{g.title}</Text>
                      <Text style={styles.gAmts}>{fmtNum(g.target_amount_centimes)} {currency} ✓</Text>
                    </View>
                    <View style={[styles.gCircle, { borderColor: colors.primary, backgroundColor: colors.primaryMuted }]}>
                      <Text style={[styles.gPct, { color: colors.primary }]}>100%</Text>
                    </View>
                  </View>
                  <View style={styles.gBarTrack}>
                    <View style={[styles.gBarFill, { width: "100%", backgroundColor: colors.primary }]} />
                  </View>
                </View>
              </SwipeGoalRow>
            ))}
          </>
        )}
      </ScrollView>

      <GoalModal
        visible={modalOpen}
        goal={activeGoal}
        onClose={() => setModal(false)}
        onSaved={load}
        currency={currency}
      />

      <ContributeModal
        visible={contribOpen}
        goal={activeGoal}
        onClose={() => setContrib(false)}
        onSaved={load}
        currency={currency}
      />
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe:     { flex: 1, backgroundColor: colors.background },
  centered: { flex: 1, backgroundColor: colors.background, justifyContent: "center", alignItems: "center" },
  page:     { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.md },

  header:     { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  back:       { fontSize: fontSize.md, color: colors.primary, fontWeight: "600", width: 60 },
  titleBlock: { alignItems: "center" },
  title:      { fontSize: fontSize.xl, fontWeight: "700", color: colors.text, letterSpacing: -0.4 },
  sub:        { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 },
  addBtn:     { backgroundColor: colors.primaryMuted, paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: radius.full, width: 60, alignItems: "flex-end" },
  addTxt:     { fontSize: fontSize.sm, fontWeight: "700", color: colors.primary },
  secLabel:   { fontSize: 10, fontWeight: "700", color: colors.textMuted, letterSpacing: 0.8 },

  // Swipe row styles
  swipeWrap: { position: "relative", overflow: "hidden", borderRadius: radius.lg },
  deleteZone: {
    position: "absolute",
    right: 0, top: 0, bottom: 0,
    width: 88,
    backgroundColor: colors.danger,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  editZone: {
    position: "absolute",
    left: 0, top: 0, bottom: 0,
    width: 88,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  swipeZoneIcon: { fontSize: 18, color: colors.white },
  swipeZoneText: { fontSize: fontSize.xs, fontWeight: "700", color: colors.white },

  swipeItem: {
    backgroundColor: colors.background, // Ensure no transparency shows triggers behind
  },
  // Visual hints on row edges
  editIndicator:   { position: "absolute", left: 0, top: "25%", bottom: "25%", width: 3, backgroundColor: colors.primary, opacity: 0.3, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  deleteIndicator: { position: "absolute", right: 0, top: "25%", bottom: "25%", width: 3, backgroundColor: colors.danger, opacity: 0.3, borderTopLeftRadius: 4, borderBottomLeftRadius: 4 },

  gCard:      { backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 0.5, borderColor: colors.border, padding: spacing.md, gap: spacing.md },
  gTop:       { flexDirection: "row", alignItems: "center", gap: spacing.md },
  gInfo:      { flex: 1, gap: 4 },
  gTitle:     { fontSize: fontSize.md, fontWeight: "700", color: colors.text },
  gAmts:      { fontSize: fontSize.sm, color: colors.textMuted, fontVariant: ["tabular-nums"] },
  gCircle:    { width: 44, height: 44, borderRadius: 22, borderWidth: 2, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  gPct:       { fontSize: fontSize.sm, fontWeight: "700", fontVariant: ["tabular-nums"] },
  gBarTrack:  { height: 6, backgroundColor: colors.surfaceAlt, borderRadius: 99, overflow: "hidden" },
  gBarFill:   { height: 6, borderRadius: 99 },
  gFooter:    { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  gChip:      { paddingHorizontal: 9, paddingVertical: 3, borderRadius: radius.full },
  gChipTxt:   { fontSize: 10, fontWeight: "700" },
  gProj:      { fontSize: fontSize.xs, color: colors.textMuted },

  addSaveMini:    { backgroundColor: colors.primary, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.full },
  addSaveMiniTxt: { fontSize: 10, fontWeight: "700", color: colors.white },

  addDashed:    { borderWidth: 1.5, borderColor: colors.border, borderStyle: "dashed", borderRadius: radius.lg, padding: spacing.lg, alignItems: "center" },
  addDashedTxt: { fontSize: fontSize.md, fontWeight: "600", color: colors.textMuted },

  empty:      { alignItems: "center", paddingVertical: 48, gap: spacing.md },
  emptyEmoji: { fontSize: 48 },
  emptyTitle: { fontSize: fontSize.lg, fontWeight: "700", color: colors.text },
  emptySub:   { fontSize: fontSize.sm, color: colors.textMuted, textAlign: "center", maxWidth: 280 },

  mSafe:    { flex: 1, backgroundColor: colors.surface },
  mContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: 60, gap: spacing.md },
  mHandle:  { width: 36, height: 4, backgroundColor: colors.borderStrong, borderRadius: 99, alignSelf: "center", marginBottom: spacing.sm },
  mTitle:   { fontSize: fontSize.xl, fontWeight: "700", color: colors.text, letterSpacing: -0.3 },
  mLabel:   { fontSize: fontSize.sm, fontWeight: "700", color: colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: -spacing.xs },
  mInput:   { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, height: 48, fontSize: fontSize.md, color: colors.text },
  saveBtn:  { backgroundColor: colors.primary, borderRadius: radius.full, height: 52, alignItems: "center", justifyContent: "center" },
  saveTxt:  { fontSize: fontSize.md, fontWeight: "700", color: colors.white },
  delBtn:   { alignItems: "center", paddingVertical: spacing.md },
  delTxt:   { fontSize: fontSize.md, fontWeight: "600", color: colors.danger },

  modalBg:       { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: spacing.xl },
  modalWrap:     { width: "100%" },
  modalCard:     { backgroundColor: colors.surface, borderRadius: radius.xl, padding: spacing.xl, gap: spacing.md, shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 20, elevation: 10 },
  modalTitle:    { fontSize: fontSize.lg, fontWeight: "700", color: colors.text, textAlign: "center" },
  modalSub:      { fontSize: fontSize.sm, color: colors.textMuted, textAlign: "center", marginTop: -spacing.sm },
  modalInputWrap: { flexDirection: "row", alignItems: "center", backgroundColor: colors.background, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, paddingHorizontal: spacing.md, height: 60, marginTop: spacing.md },
  modalInput:    { flex: 1, fontSize: 24, fontWeight: "700", color: colors.text, textAlign: "center" },
  modalCurrency: { fontSize: fontSize.md, fontWeight: "600", color: colors.textMuted },
  modalActionRow: { flexDirection: "row", gap: spacing.md, marginTop: spacing.lg },
  cancelBtn:     { flex: 1, height: 50, alignItems: "center", justifyContent: "center", borderRadius: radius.full, backgroundColor: colors.surfaceAlt },
  cancelTxt:     { fontSize: fontSize.md, fontWeight: "600", color: colors.textSecondary },
  confirmBtn:    { flex: 1, height: 50, alignItems: "center", justifyContent: "center", borderRadius: radius.full, backgroundColor: colors.primary },
  confirmTxt:    { fontSize: fontSize.md, fontWeight: "600", color: colors.white },

  // Hint banner
  hintBanner: {
    paddingVertical: 4,
    alignItems: "center",
    opacity: 0.7,
    marginTop: -spacing.xs,
    marginBottom: spacing.xs,
  },
  hintSwipeRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  hintDivider:  { width: 3, height: 3, borderRadius: 1.5, backgroundColor: colors.borderStrong },
  hintText:     { fontSize: 10, color: colors.textSecondary, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.5 },
});