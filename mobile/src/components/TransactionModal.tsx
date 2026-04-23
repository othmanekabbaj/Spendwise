import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Modal,
  Animated,
} from "react-native";
import { router } from "expo-router";
import { useAuthStore } from "@/src/store/auth.store";
import { transactionsApi, Transaction } from "@/src/api/transactions.api";
import { categoriesApi, Category } from "@/src/api/categories.api";
import apiClient from "@/src/api/client";
import { colors, spacing, fontSize, radius } from "@/src/theme";
import {
  TxMode,
  TxType,
  EmotionTag,
  EMOTIONS,
  EXPENSE_CATS,
  INCOME_CATS,
} from "../constants/transactions";

// ── Date Picker Inline ────────────────────────────────────────────────────
function DatePickerField({ date, onChange }: { date: Date; onChange: (d: Date) => void }) {
  const [open, setOpen] = useState(false);
  const days   = Array.from({ length: 31 }, (_, i) => i + 1);
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const currentYear = new Date().getFullYear();
  const years  = Array.from({ length: 3 }, (_, i) => currentYear - 1 + i);

  const [selDay,   setSelDay]   = useState(date.getDate());
  const [selMonth, setSelMonth] = useState(date.getMonth());
  const [selYear,  setSelYear]  = useState(date.getFullYear());

  function applyDate() {
    const d = new Date(selYear, selMonth, selDay);
    onChange(d);
    setOpen(false);
  }

  const label = date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <>
      <TouchableOpacity style={styles.input} onPress={() => setOpen(true)} activeOpacity={0.7}>
        <Text style={{ fontSize: fontSize.md, color: colors.text }}>{label}</Text>
      </TouchableOpacity>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={styles.dateOverlay} activeOpacity={1} onPress={() => setOpen(false)}>
          <TouchableOpacity style={styles.dateSheet} activeOpacity={1} onPress={() => {}}>
            <Text style={styles.dateSheetTitle}>Select date</Text>
            <View style={styles.dateColRow}>
              <View style={styles.dateCol}>
                <Text style={styles.dateColLabel}>Day</Text>
                <ScrollView style={styles.dateScroll} showsVerticalScrollIndicator={false}>
                  {days.map((d) => (
                    <TouchableOpacity key={d} style={[styles.dateOpt, selDay === d && styles.dateOptOn]} onPress={() => setSelDay(d)}>
                      <Text style={[styles.dateOptTxt, selDay === d && styles.dateOptTxtOn]}>{d}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
              <View style={styles.dateCol}>
                <Text style={styles.dateColLabel}>Month</Text>
                <ScrollView style={styles.dateScroll} showsVerticalScrollIndicator={false}>
                  {months.map((m, i) => (
                    <TouchableOpacity key={m} style={[styles.dateOpt, selMonth === i && styles.dateOptOn]} onPress={() => setSelMonth(i)}>
                      <Text style={[styles.dateOptTxt, selMonth === i && styles.dateOptTxtOn]}>{m}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
              <View style={styles.dateCol}>
                <Text style={styles.dateColLabel}>Year</Text>
                <ScrollView style={styles.dateScroll} showsVerticalScrollIndicator={false}>
                  {years.map((y) => (
                    <TouchableOpacity key={y} style={[styles.dateOpt, selYear === y && styles.dateOptOn]} onPress={() => setSelYear(y)}>
                      <Text style={[styles.dateOptTxt, selYear === y && styles.dateOptTxtOn]}>{y}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            </View>
            <TouchableOpacity style={styles.dateConfirm} onPress={applyDate}>
              <Text style={styles.dateConfirmTxt}>Confirm</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

interface TransactionModalProps {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
  initialTransaction?: Transaction | null;
}

export function TransactionModal({ visible, onClose, onSaved, initialTransaction }: TransactionModalProps) {
  const { user } = useAuthStore();
  const currency = user?.currency ?? "MAD";

  const [mode, setMode]         = useState<TxMode>("manual");
  const [txType, setTxType]     = useState<TxType>("expense");
  const [amountRaw, setAmount]  = useState("");
  const [merchant, setMerchant] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate]         = useState(new Date());
  const [emotion, setEmotion]   = useState<EmotionTag>(null);
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency]     = useState<any>("monthly");
  const [interval, setIntervalVal]    = useState("1");
  const [loading, setLoading]   = useState(false);

  const [catSuggestion, setCatSug] = useState<{ category: string; confidence: number } | null>(null);
  const [catLoading, setCatLoading] = useState(false);

  // ── Category data
  const [allCategories, setAllCategories] = useState<Category[]>([]);
  const [catsLoading, setCatsLoading]     = useState(false);
  const [isUsingFallback, setIsFallback]  = useState(false);

  const loadCategories = useCallback(async () => {
    setCatsLoading(true);
    try {
      const data = await categoriesApi.list();
      setAllCategories(data || []);
      setIsFallback(false);
    } catch (err) {
      console.warn("[TransactionModal] Failed category sync:", err);
      setIsFallback(true);
      // Fallback to constants
      const combined = [...EXPENSE_CATS.map(c => ({ id: c.key, name: c.label.split(" ")[1] || c.label, type: "expense" } as Category)), 
                        ...INCOME_CATS.map(c => ({ id: c.key, name: c.label.split(" ")[1] || c.label, type: "income" } as Category))];
      setAllCategories(combined);
    } finally {
      setCatsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (visible) loadCategories();
  }, [visible, loadCategories]);

  // Initialize state based on initialTransaction
  useEffect(() => {
    if (visible && initialTransaction) {
      setAmount((initialTransaction.amount_centimes / 100).toString());
      setMerchant(initialTransaction.merchant_name);
      setCategory(initialTransaction.category);
      setTxType(initialTransaction.type);
      setDate(new Date(initialTransaction.date));
      setEmotion(initialTransaction.emotion_tag || null);
      setIsRecurring(initialTransaction.is_recurring || false);
      setFrequency(initialTransaction.frequency || "monthly");
      setIntervalVal((initialTransaction.interval || 1).toString());
      setMode("manual");
    } else if (visible && !initialTransaction) {
      reset();
    }
  }, [visible, initialTransaction]);

  // Reset category when type switches
  useEffect(() => { 
    if (!initialTransaction) setCategory(""); 
    setCatSug(null); 
  }, [txType, initialTransaction]);

  function reset() {
    setMode("manual"); setTxType("expense"); setAmount("");
    setMerchant(""); setCategory(""); setDate(new Date());
    setEmotion(null); setCatSug(null);
    setIsRecurring(false); setFrequency("monthly"); setIntervalVal("1");
  }

  async function onMerchantBlur() {
    if (!merchant.trim() || merchant.length < 2) return;
    setCatLoading(true);
    try {
      const { data } = await apiClient.get<{ category: string; confidence: number }>(
        `/categories/suggest?q=${encodeURIComponent(merchant)}`
      );
      setCatSug(data);
      if (data.confidence >= 0.85) setCategory(data.category);
    } catch {}
    finally { setCatLoading(false); }
  }

  async function handleSave() {
    const amtParsed = parseFloat(amountRaw.replace(",", "."));
    if (!amountRaw || isNaN(amtParsed) || amtParsed <= 0) return Alert.alert("Invalid amount", "Enter a valid amount.");
    if (!merchant.trim())  return Alert.alert("Missing merchant", "Enter a merchant name.");
    if (!category)         return Alert.alert("Missing category", "Select a category.");
    
    setLoading(true);
    try {
      const payload = {
        amount_centimes: Math.round(amtParsed * 100),
        currency,
        type: txType,
        category,
        merchant_name: merchant.trim(),
        date: date.toISOString(),
        emotion_tag: emotion ?? undefined,
        is_recurring: isRecurring,
        frequency: isRecurring ? frequency : undefined,
        interval: isRecurring && frequency === "custom" ? parseInt(interval) || 1 : undefined,
      };

      if (initialTransaction) {
        await transactionsApi.update(initialTransaction.id, payload);
      } else {
        await transactionsApi.create(payload);
      }
      
      reset(); 
      onSaved(); 
      onClose();
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail ?? "Could not save transaction.");
    } finally { setLoading(false); }
  }

  function confLabel(c: number) {
    if (c >= 0.85) return `AI ✓ ${Math.round(c * 100)}%`;
    if (c >= 0.6)  return `Confirm? ${Math.round(c * 100)}%`;
    return `Low ${Math.round(c * 100)}%`;
  }
  function confColors(c: number) {
    if (c >= 0.85) return { bg: colors.primaryMuted, text: colors.primary };
    if (c >= 0.6)  return { bg: colors.warningLight, text: colors.warning };
    return { bg: colors.dangerLight, text: colors.danger };
  }

  const catList = allCategories.filter(
    (c) => !c.type || c.type === "both" || c.type === txType
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => { reset(); onClose(); }}
    >
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <SafeAreaView style={styles.sheetSafe}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetTitleRow}>
            <Text style={styles.sheetTitle}>{initialTransaction ? "Edit" : "Add"} transaction</Text>
            <TouchableOpacity onPress={() => { reset(); onClose(); }} style={styles.sheetClose}>
              <Text style={styles.sheetCloseTxt}>Done</Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.modeToggle, { marginHorizontal: spacing.lg, marginBottom: spacing.sm }]}>
            {(["manual","voice","scan"] as TxMode[]).map((m) => (
              <TouchableOpacity key={m} style={[styles.modeOpt, mode === m && styles.modeOptOn]} onPress={() => setMode(m)}>
                <Text style={[styles.modeOptTxt, mode === m && styles.modeOptTxtOn]}>
                  {m === "manual" ? "Manual" : m === "voice" ? "🎤 Voice" : "📷 Scan"}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {mode === "manual" && (
            <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetScrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <View style={styles.typeToggle}>
                <TouchableOpacity style={[styles.typeOpt, txType === "expense" && styles.typeOptExp]} onPress={() => setTxType("expense")}>
                  <Text style={[styles.typeOptTxt, txType === "expense" && { color: colors.danger }]}>Expense</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.typeOpt, txType === "income" && styles.typeOptInc]} onPress={() => setTxType("income")}>
                  <Text style={[styles.typeOptTxt, txType === "income" && { color: colors.success }]}>Income</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.fieldLabel}>Amount</Text>
              <View style={styles.amtRow}>
                <TextInput style={styles.amtInput} value={amountRaw} onChangeText={setAmount}
                  placeholder="0" placeholderTextColor={colors.textFaint} keyboardType="decimal-pad" returnKeyType="next" />
                <Text style={styles.amtCurrency}>.00 {currency}</Text>
              </View>

              <Text style={styles.fieldLabel}>{txType === "income" ? "Source" : "Merchant"}</Text>
              <TextInput style={styles.input} value={merchant}
                onChangeText={(v) => { setMerchant(v); setCatSug(null); }}
                placeholder={txType === "income" ? "e.g. Company name" : "e.g. McDonald's"}
                placeholderTextColor={colors.textFaint} returnKeyType="next" onBlur={onMerchantBlur} />

              <View style={styles.catLabelRow}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Text style={styles.fieldLabel}>Category</Text>
                </View>
                {catLoading && <ActivityIndicator size="small" color={colors.primary} style={{ marginLeft: spacing.sm }} />}
                {catSuggestion && !catLoading && (() => {
                  const cs = confColors(catSuggestion.confidence);
                  return (
                    <View style={[styles.confBadge, { backgroundColor: cs.bg }]}>
                      <Text style={[styles.confBadgeTxt, { color: cs.text }]}>{confLabel(catSuggestion.confidence)}</Text>
                    </View>
                  );
                })()}
              </View>
              {catSuggestion && catSuggestion.confidence < 0.6 && (
                <View style={styles.lowConfHint}>
                  <Text style={styles.lowConfTxt}>Low confidence — please select the correct category below.</Text>
                </View>
              )}

              <View style={styles.catGrid}>
                {catsLoading && allCategories.length === 0 ? (
                  <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.md }} />
                ) : (
                  catList.map((c) => (
                    <TouchableOpacity 
                      key={c.id} 
                      style={[styles.catChip, category === c.name.toLowerCase() && styles.catChipOn]} 
                      onPress={() => setCategory(c.name.toLowerCase())}
                    >
                      <Text style={[styles.catChipTxt, category === c.name.toLowerCase() && styles.catChipTxtOn]}>
                        {c.icon ? `${c.icon} ${c.name}` : c.name}
                      </Text>
                    </TouchableOpacity>
                  ))
                )}
                <TouchableOpacity style={styles.catChipAdd} onPress={() => { reset(); onClose(); router.push("/categories"); }}>
                  <Text style={styles.catChipAddTxt}>+ Category</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.fieldLabel}>Date</Text>
              <DatePickerField date={date} onChange={setDate} />

              <View style={styles.recurringRow}>
                <View style={styles.recurringLabelWrap}>
                  <Text style={styles.fieldLabel}>Repeat this transaction</Text>
                  <Text style={styles.subLabel}>Set as a regular expense or income</Text>
                </View>
                <TouchableOpacity onPress={() => setIsRecurring(!isRecurring)} style={[styles.switchBase, isRecurring && styles.switchOn]} activeOpacity={0.8}>
                  <View style={[styles.switchThumb, isRecurring && styles.switchThumbOn]} />
                </TouchableOpacity>
              </View>

              {isRecurring && (
                <View style={styles.recurringBox}>
                  <View style={styles.catGrid}>
                    {(["daily", "weekly", "monthly", "yearly", "custom"] as const).map((f) => (
                      <TouchableOpacity key={f} style={[styles.catChip, frequency === f && styles.catChipOn]} onPress={() => setFrequency(f)} activeOpacity={0.75}>
                        <Text style={[styles.catChipTxt, frequency === f && styles.catChipTxtOn]}>
                          {f.charAt(0).toUpperCase() + f.slice(1)}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {frequency === "custom" && (
                    <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
                      <Text style={styles.fieldLabel}>Every (number of units)</Text>
                      <TextInput style={styles.input} value={interval} onChangeText={setIntervalVal} keyboardType="number-pad" placeholder="e.g. 2" />
                    </View>
                  )}
                </View>
              )}

              <Text style={styles.fieldLabel}>How did this feel? <Text style={styles.optional}>(optional)</Text></Text>
              <View style={styles.emotionRow}>
                {EMOTIONS.map((e) => (
                  <TouchableOpacity key={e.tag} style={[styles.emotionBtn, emotion === e.tag && styles.emotionBtnOn]} onPress={() => setEmotion(emotion === e.tag ? null : e.tag)}>
                    <Text style={styles.emotionIcon}>{e.icon}</Text>
                    <Text style={[styles.emotionLabel, emotion === e.tag && styles.emotionLabelOn]}>{e.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity style={[styles.saveBtn, loading && { opacity: 0.55 }]} onPress={handleSave} disabled={loading}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveTxt}>{initialTransaction ? "Update" : "Save"} transaction</Text>}
              </TouchableOpacity>
              <View style={{ height: 32 }} />
            </ScrollView>
          )}

          {mode === "voice" && (
            <View style={styles.modeContent}>
              <Text style={styles.modeTitle}>Voice Logger</Text>
              <Text style={styles.modeSub}>AR · FR · EN</Text>
              <View style={styles.micCircle}><Text style={{ fontSize: 40 }}>🎤</Text></View>
              <Text style={styles.modeStatus}>Tap mic to start recording</Text>
              <View style={styles.transcriptBox}>
                <Text style={styles.transcriptLabel}>LIVE TRANSCRIPTION</Text>
                <Text style={styles.transcriptText}>Tap the mic and speak your transaction...</Text>
              </View>
              <TouchableOpacity onPress={() => setMode("manual")}><Text style={styles.modeBackLink}>← Back to manual</Text></TouchableOpacity>
            </View>
          )}

          {mode === "scan" && (
            <View style={styles.modeContent}>
              <View style={styles.cameraPreview}><View style={styles.cameraFrame}><Text style={styles.cameraHint}>Align receipt within frame</Text></View></View>
              <TouchableOpacity style={styles.captureBtn} onPress={() => setMode("manual")}><Text style={{ fontSize: 24 }}>📷</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => setMode("manual")}><Text style={styles.modeBackLink}>← Back to manual</Text></TouchableOpacity>
            </View>
          )}
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  sheetSafe:          { flex: 1, backgroundColor: colors.surface },
  sheetHandle:        { width: 36, height: 4, backgroundColor: colors.borderStrong, borderRadius: 99, alignSelf: "center", marginTop: spacing.sm, marginBottom: spacing.sm },
  sheetTitleRow:      { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, marginBottom: spacing.md },
  sheetTitle:         { fontSize: fontSize.xl, fontWeight: "700", color: colors.text, letterSpacing: -0.3 },
  sheetClose:         { paddingVertical: 4, paddingHorizontal: spacing.sm },
  sheetCloseTxt:      { fontSize: fontSize.md, fontWeight: "600", color: colors.primary },
  sheetScroll:        { flex: 1 },
  sheetScrollContent: { paddingHorizontal: spacing.lg, gap: spacing.md, paddingBottom: 40 },

  modeToggle:   { flexDirection: "row", backgroundColor: colors.surfaceAlt, borderRadius: radius.full, padding: 3, borderWidth: 1, borderColor: colors.border },
  modeOpt:      { flex: 1, paddingVertical: 8, borderRadius: radius.full, alignItems: "center" },
  modeOptOn:    { backgroundColor: colors.surface, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  modeOptTxt:   { fontSize: fontSize.sm, fontWeight: "600", color: colors.textMuted },
  modeOptTxtOn: { color: colors.text },

  typeToggle:  { flexDirection: "row", backgroundColor: colors.surfaceAlt, borderRadius: radius.full, padding: 3, borderWidth: 1, borderColor: colors.border },
  typeOpt:     { flex: 1, paddingVertical: 8, borderRadius: radius.full, alignItems: "center" },
  typeOptExp:  { backgroundColor: colors.dangerLight },
  typeOptInc:  { backgroundColor: colors.primaryMuted },
  typeOptTxt:  { fontSize: fontSize.sm, fontWeight: "700", color: colors.textMuted },

  fieldLabel:   { fontSize: fontSize.sm, fontWeight: "700", color: colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: -spacing.xs },
  amtRow:       { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
  amtInput:     { fontSize: 40, fontWeight: "700", color: colors.text, fontVariant: ["tabular-nums"], minWidth: 80 },
  amtCurrency:  { fontSize: fontSize.lg, color: colors.textMuted, fontWeight: "500", paddingBottom: 6 },
  input:        { backgroundColor: colors.background, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: spacing.md, height: 48, fontSize: fontSize.md, color: colors.text, justifyContent: "center" },

  catLabelRow:  { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: -spacing.xs },
  confBadge:    { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full },
  confBadgeTxt: { fontSize: 10, fontWeight: "700" },
  lowConfHint:  { backgroundColor: colors.dangerLight, borderLeftWidth: 2, borderLeftColor: colors.danger, borderRadius: radius.sm, padding: spacing.sm },
  lowConfTxt:   { fontSize: fontSize.xs, color: colors.danger, lineHeight: 18 },

  catGrid:        { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  catChip:        { paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radius.full, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border },
  catChipOn:      { backgroundColor: colors.primaryMuted, borderColor: colors.primary },
  catChipTxt:     { fontSize: fontSize.sm, fontWeight: "600", color: colors.textMuted },
  catChipTxtOn:   { color: colors.primary },
  catChipAdd:     { paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radius.full, backgroundColor: colors.primaryMuted, borderWidth: 1, borderColor: colors.primary, borderStyle: "dashed" },
  catChipAddTxt:  { fontSize: fontSize.sm, fontWeight: "700", color: colors.primary },

  recurringRow:       { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: spacing.xs, paddingVertical: 4 },
  recurringLabelWrap: { gap: 2 },
  subLabel:           { fontSize: 10, color: colors.textMuted },
  recurringBox:       { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md, gap: spacing.md, borderWidth: 1, borderColor: colors.border },
  switchBase:         { width: 44, height: 24, borderRadius: 12, backgroundColor: colors.border, padding: 2 },
  switchOn:           { backgroundColor: colors.primary },
  switchThumb:        { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.white, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 2, elevation: 2 },
  switchThumbOn:      { transform: [{ translateX: 20 }] },

  optional:     { fontWeight: "400", color: colors.textMuted, textTransform: "none", letterSpacing: 0 },
  emotionRow:   { flexDirection: "row", gap: spacing.sm },
  emotionBtn:   { flex: 1, alignItems: "center", gap: 4, paddingVertical: spacing.sm, backgroundColor: colors.surfaceAlt, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  emotionBtnOn: { backgroundColor: colors.primaryMuted, borderColor: colors.primary },
  emotionIcon:  { fontSize: 20 },
  emotionLabel: { fontSize: 9, fontWeight: "600", color: colors.textMuted },
  emotionLabelOn:{ color: colors.primary },
  saveBtn:      { backgroundColor: colors.primary, borderRadius: radius.full, height: 52, alignItems: "center", justifyContent: "center" },
  saveTxt:      { fontSize: fontSize.md, fontWeight: "700", color: colors.white },

  dateOverlay:    { flex: 1, backgroundColor: "rgba(28,25,23,0.5)", justifyContent: "center", alignItems: "center" },
  dateSheet:      { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl, width: "85%", gap: spacing.md },
  dateSheetTitle: { fontSize: fontSize.lg, fontWeight: "700", color: colors.text, letterSpacing: -0.3 },
  dateColRow:     { flexDirection: "row", gap: spacing.sm },
  dateCol:        { flex: 1, gap: spacing.xs },
  dateColLabel:   { fontSize: fontSize.xs, fontWeight: "700", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5, textAlign: "center" },
  dateScroll:     { maxHeight: 180 },
  dateOpt:        { paddingVertical: 9, paddingHorizontal: 4, borderRadius: radius.sm, alignItems: "center" },
  dateOptOn:      { backgroundColor: colors.primaryMuted },
  dateOptTxt:     { fontSize: fontSize.sm, color: colors.textSecondary, fontWeight: "500", textAlign: "center" },
  dateOptTxtOn:   { color: colors.primary, fontWeight: "700" },
  dateConfirm:    { backgroundColor: colors.primary, borderRadius: radius.full, height: 48, alignItems: "center", justifyContent: "center", marginTop: spacing.xs },
  dateConfirmTxt: { fontSize: fontSize.md, fontWeight: "700", color: colors.white },

  modeContent:    { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.lg, paddingBottom: spacing.xxl, gap: spacing.lg, backgroundColor: colors.surface },
  modeTitle:      { fontSize: fontSize.xl, fontWeight: "700", color: colors.text, letterSpacing: -0.3 },
  modeSub:        { fontSize: fontSize.xs, color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.8, marginTop: -spacing.sm },
  modeStatus:     { fontSize: fontSize.sm, color: colors.textMuted, fontWeight: "500" },
  modeBackLink:   { fontSize: fontSize.sm, color: colors.textMuted, fontWeight: "500", textDecorationLine: "underline" },
  micCircle:      { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.primaryMuted, borderWidth: 2, borderColor: colors.primary, alignItems: "center", justifyContent: "center" },
  transcriptBox:  { width: "100%", backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md, gap: 6 },
  transcriptLabel:{ fontSize: 9, fontWeight: "700", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.7 },
  transcriptText: { fontSize: fontSize.sm, color: colors.text, fontStyle: "italic", lineHeight: 22 },
  cameraPreview:  { width: "100%", height: 180, backgroundColor: "#111", borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  cameraFrame:    { width: 220, height: 140, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.5)", borderRadius: 6, alignItems: "center", justifyContent: "center" },
  cameraHint:     { fontSize: fontSize.xs, color: "rgba(255,255,255,0.5)" },
  captureBtn:     { width: 56, height: 56, borderRadius: 28, backgroundColor: colors.white, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
});
