import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Modal,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useState, useCallback, useRef, useEffect } from "react";
import { transactionsApi } from "@/src/api/transactions.api";
import { categoriesApi, Category, CategoryType } from "@/src/api/categories.api";
import apiClient from "@/src/api/client";
import { useAuthStore } from "@/src/store/auth.store";
import { colors, spacing, fontSize, radius } from "@/src/theme";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
type TxType    = "expense" | "income";
type InputMode = "manual" | "voice" | "scan";
type EmotionTag = "planned" | "impulse" | "happy" | "stressed" | "regret" | null;

// ─────────────────────────────────────────────────────────────────────────────
// Data
// ─────────────────────────────────────────────────────────────────────────────
// Static fallback — used only if the API call fails before categories load
const FALLBACK_CATS: Category[] = [
  { id: "food",          name: "Food",          icon: "🍔", color: "#F59E0B", type: "expense", user_id: "", created_at: "", updated_at: "" },
  { id: "transport",     name: "Transport",     icon: "🚗", color: "#3B82F6", type: "expense", user_id: "", created_at: "", updated_at: "" },
  { id: "shopping",      name: "Shopping",      icon: "🛍️", color: "#EC4899", type: "expense", user_id: "", created_at: "", updated_at: "" },
  { id: "bills",         name: "Bills",         icon: "💡", color: "#6366F1", type: "expense", user_id: "", created_at: "", updated_at: "" },
  { id: "health",        name: "Health",        icon: "🏥", color: "#10B981", type: "expense", user_id: "", created_at: "", updated_at: "" },
  { id: "entertainment", name: "Entertainment", icon: "🎉", color: "#F97316", type: "expense", user_id: "", created_at: "", updated_at: "" },
  { id: "education",     name: "Education",     icon: "📚", color: "#8B5CF6", type: "expense", user_id: "", created_at: "", updated_at: "" },
  { id: "travel",        name: "Travel",        icon: "✈️", color: "#06B6D4", type: "expense", user_id: "", created_at: "", updated_at: "" },
  { id: "salary",        name: "Salary",        icon: "💰", color: "#10B981", type: "income",  user_id: "", created_at: "", updated_at: "" },
  { id: "freelance",     name: "Freelance",     icon: "💼", color: "#3B82F6", type: "income",  user_id: "", created_at: "", updated_at: "" },
  { id: "investment",    name: "Investment",    icon: "📈", color: "#6366F1", type: "income",  user_id: "", created_at: "", updated_at: "" },
  { id: "gift",          name: "Gift",          icon: "🎁", color: "#F97316", type: "income",  user_id: "", created_at: "", updated_at: "" },
  { id: "rental",        name: "Rental",        icon: "🏠", color: "#8B5CF6", type: "income",  user_id: "", created_at: "", updated_at: "" },
];

const EMOTIONS: { tag: EmotionTag; icon: string; label: string }[] = [
  { tag: "planned",  icon: "😊", label: "Planned"  },
  { tag: "impulse",  icon: "⚡", label: "Impulse"  },
  { tag: "happy",    icon: "😄", label: "Happy"    },
  { tag: "stressed", icon: "😰", label: "Stressed" },
  { tag: "regret",   icon: "😔", label: "Regret"   },
];

// ─────────────────────────────────────────────────────────────────────────────
// Date picker modal (inline, no library)
// ─────────────────────────────────────────────────────────────────────────────
function DatePickerModal({
  visible,
  date,
  onChange,
  onClose,
}: {
  visible: boolean;
  date: Date;
  onChange: (d: Date) => void;
  onClose: () => void;
}) {
  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const days   = Array.from({ length: 31 }, (_, i) => i + 1);
  const now    = new Date();
  const years  = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  const [d, setD] = useState(date.getDate());
  const [m, setM] = useState(date.getMonth());
  const [y, setY] = useState(date.getFullYear());

  useEffect(() => {
    if (visible) { setD(date.getDate()); setM(date.getMonth()); setY(date.getFullYear()); }
  }, [visible]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableOpacity style={dp.overlay} activeOpacity={1} onPress={onClose}>
        <TouchableOpacity style={dp.sheet} activeOpacity={1} onPress={() => {}}>
          <Text style={dp.title}>Select date</Text>
          <View style={dp.cols}>
            {/* Day */}
            <View style={dp.col}>
              <Text style={dp.colLabel}>Day</Text>
              <ScrollView style={dp.scroll} showsVerticalScrollIndicator={false}>
                {days.map((n) => (
                  <TouchableOpacity key={n} style={[dp.opt, d === n && dp.optOn]} onPress={() => setD(n)}>
                    <Text style={[dp.optTxt, d === n && dp.optTxtOn]}>{n}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            {/* Month */}
            <View style={dp.col}>
              <Text style={dp.colLabel}>Month</Text>
              <ScrollView style={dp.scroll} showsVerticalScrollIndicator={false}>
                {MONTHS.map((mn, i) => (
                  <TouchableOpacity key={mn} style={[dp.opt, m === i && dp.optOn]} onPress={() => setM(i)}>
                    <Text style={[dp.optTxt, m === i && dp.optTxtOn]}>{mn}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
            {/* Year */}
            <View style={dp.col}>
              <Text style={dp.colLabel}>Year</Text>
              <ScrollView style={dp.scroll} showsVerticalScrollIndicator={false}>
                {years.map((yr) => (
                  <TouchableOpacity key={yr} style={[dp.opt, y === yr && dp.optOn]} onPress={() => setY(yr)}>
                    <Text style={[dp.optTxt, y === yr && dp.optTxtOn]}>{yr}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
          <TouchableOpacity style={dp.confirm} onPress={() => { onChange(new Date(y, m, d)); onClose(); }}>
            <Text style={dp.confirmTxt}>Confirm</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const dp = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: "rgba(28,25,23,0.5)", justifyContent: "center", alignItems: "center" },
  sheet:   { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.xl, width: "85%", gap: spacing.md },
  title:   { fontSize: fontSize.lg, fontWeight: "700", color: colors.text, letterSpacing: -0.3 },
  cols:    { flexDirection: "row", gap: spacing.sm },
  col:     { flex: 1, gap: spacing.xs },
  colLabel:{ fontSize: fontSize.xs, fontWeight: "700", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5, textAlign: "center" },
  scroll:  { maxHeight: 180 },
  opt:     { paddingVertical: 9, borderRadius: radius.sm, alignItems: "center" },
  optOn:   { backgroundColor: colors.primaryMuted },
  optTxt:  { fontSize: fontSize.sm, color: colors.textSecondary, fontWeight: "500", textAlign: "center" },
  optTxtOn:{ color: colors.primary, fontWeight: "700" },
  confirm: { backgroundColor: colors.primary, borderRadius: radius.full, height: 48, alignItems: "center", justifyContent: "center" },
  confirmTxt:{ fontSize: fontSize.md, fontWeight: "700", color: colors.white },
});

// ─────────────────────────────────────────────────────────────────────────────
// Voice Logger view  (Image 3 — wireframe)
// ─────────────────────────────────────────────────────────────────────────────
interface VoiceResult { amount: number; merchant: string; category: string; date: string; type: string }

function VoiceLogger({ onConfirm, onCancel }: { onConfirm: (r: VoiceResult) => void; onCancel: () => void }) {
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [parsed, setParsed]         = useState<VoiceResult | null>(null);
  const [loading, setLoading]       = useState(false);
  const pulseAnim                   = useRef(new Animated.Value(1)).current;

  // Pulse ring animation while recording
  useEffect(() => {
    if (!recording) { pulseAnim.setValue(1); return; }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.18, duration: 700, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1,    duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [recording]);

  async function handleMicPress() {
    if (parsed) return; // already parsed — ignore
    if (!recording) {
      setRecording(true);
      // Simulate live transcript
      const demo = '"I just spent three hundred forty dirhams at Marjane on groceries"';
      let i = 0;
      const iv = setInterval(() => {
        i += 3;
        setTranscript(demo.slice(0, i));
        if (i >= demo.length) clearInterval(iv);
      }, 40);
    } else {
      // Stop recording — send to backend
      setRecording(false);
      setLoading(true);
      try {
        // Real call: POST /transactions/voice with audio
        // For now we resolve with demo data
        await new Promise((r) => setTimeout(r, 1200));
        setParsed({ amount: 340, merchant: "Marjane", category: "Groceries", date: "Today, Mar 16", type: "Expense" });
      } catch {
        Alert.alert("Error", "Could not parse voice. Try again.");
      } finally {
        setLoading(false);
      }
    }
  }

  // ── Confirmation state (right phone in wireframe) ─────────────────────
  if (parsed) {
    return (
      <View style={vl.container}>
        <Text style={vl.confirmTitle}>Confirm transaction</Text>
        <Text style={vl.confirmSub}>AI extracted · tap any field to edit</Text>
        <View style={vl.confirmCard}>
          {(Object.entries(parsed) as [string, any][]).map(([k, v]) => (
            <View key={k} style={vl.confirmRow}>
              <Text style={vl.confirmLabel}>{k.charAt(0).toUpperCase() + k.slice(1)}</Text>
              <Text style={vl.confirmVal}>{k === "amount" ? `${v} MAD` : String(v)}</Text>
            </View>
          ))}
        </View>
        <View style={vl.confirmBtns}>
          <TouchableOpacity style={vl.rerecordBtn} onPress={() => { setParsed(null); setTranscript(""); }}>
            <Text style={vl.rerecordTxt}>Re-record</Text>
          </TouchableOpacity>
          <TouchableOpacity style={vl.saveBtn} onPress={() => onConfirm(parsed)}>
            <Text style={vl.saveTxt}>Save ✓</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ── Recording state (left phone in wireframe) ─────────────────────────
  return (
    <View style={vl.container}>
      <Text style={vl.title}>Voice Logger</Text>
      <Text style={vl.langs}>AR · FR · EN</Text>

      {/* Mic circle with pulse ring */}
      <TouchableOpacity onPress={handleMicPress} activeOpacity={0.85} disabled={loading}>
        <View style={vl.micWrap}>
          <Animated.View style={[vl.pulse, { transform: [{ scale: pulseAnim }] }]} />
          <View style={[vl.micCircle, recording && vl.micCircleActive]}>
            {loading ? (
              <ActivityIndicator size="large" color={colors.primary} />
            ) : (
              <Text style={vl.micEmoji}>🎤</Text>
            )}
          </View>
        </View>
      </TouchableOpacity>

      <Text style={[vl.status, recording && { color: colors.primary }]}>
        {loading ? "Processing…" : recording ? "Recording… release to stop" : "Tap mic to start"}
      </Text>

      {/* Live transcript box */}
      {(transcript.length > 0 || recording) && (
        <View style={vl.transcriptBox}>
          <Text style={vl.transcriptLabel}>LIVE TRANSCRIPTION</Text>
          <Text style={vl.transcriptText}>{transcript || "Listening…"}</Text>
        </View>
      )}

      <TouchableOpacity style={vl.cancelLink} onPress={onCancel}>
        <Text style={vl.cancelTxt}>← Back to manual</Text>
      </TouchableOpacity>
    </View>
  );
}

const vl = StyleSheet.create({
  container:    { flex: 1, alignItems: "center", paddingTop: spacing.md, gap: spacing.lg, backgroundColor: colors.surface, overflow: "hidden" },
  title:        { fontSize: fontSize.xl, fontWeight: "700", color: colors.text, letterSpacing: -0.3 },
  langs:        { fontSize: fontSize.xs, color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.8, marginTop: -spacing.sm },
  micWrap:      { alignItems: "center", justifyContent: "center", width: 140, height: 140 },
  pulse:        { position: "absolute", width: 130, height: 130, borderRadius: 65, borderWidth: 1.5, borderColor: `${colors.primary}44` },
  micCircle:    { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.primaryMuted, borderWidth: 2, borderColor: colors.primary, alignItems: "center", justifyContent: "center" },
  micCircleActive:{ backgroundColor: colors.primaryMuted },
  micEmoji:     { fontSize: 40 },
  status:       { fontSize: fontSize.md, fontWeight: "600", color: colors.textMuted },
  transcriptBox:{ backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md, width: "90%", gap: 6 },
  transcriptLabel:{ fontSize: 9, fontWeight: "700", color: colors.textMuted, textTransform: "uppercase", letterSpacing: 0.7 },
  transcriptText: { fontSize: fontSize.sm, color: colors.text, fontStyle: "italic", lineHeight: 22 },
  cancelLink:   { marginTop: spacing.sm },
  cancelTxt:    { fontSize: fontSize.sm, color: colors.textMuted, fontWeight: "500" },

  // Confirmation state
  confirmTitle: { fontSize: fontSize.xl, fontWeight: "700", color: colors.text, letterSpacing: -0.3, alignSelf: "flex-start", paddingHorizontal: spacing.lg },
  confirmSub:   { fontSize: fontSize.sm, color: colors.textMuted, alignSelf: "flex-start", paddingHorizontal: spacing.lg, marginTop: -spacing.sm },
  confirmCard:  { width: "100%", backgroundColor: colors.surfaceAlt, borderRadius: radius.md, overflow: "hidden", paddingHorizontal: spacing.lg },
  confirmRow:   { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: colors.border },
  confirmLabel: { fontSize: fontSize.sm, color: colors.textMuted },
  confirmVal:   { fontSize: fontSize.sm, fontWeight: "700", color: colors.primary, fontVariant: ["tabular-nums"] },
  confirmBtns:  { flexDirection: "row", gap: spacing.md, paddingHorizontal: spacing.lg, width: "100%" },
  rerecordBtn:  { flex: 1, height: 48, backgroundColor: colors.surfaceAlt, borderRadius: radius.full, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  rerecordTxt:  { fontSize: fontSize.sm, fontWeight: "600", color: colors.textMuted },
  saveBtn:      { flex: 2, height: 48, backgroundColor: colors.primary, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
  saveTxt:      { fontSize: fontSize.md, fontWeight: "700", color: colors.white },
});

// ─────────────────────────────────────────────────────────────────────────────
// Receipt OCR view  (Image 4 — wireframe)
// ─────────────────────────────────────────────────────────────────────────────
interface OCRResult { merchant: string; total: number; date: string; category: string; items: string }

function ReceiptScanner({ onConfirm, onCancel }: { onConfirm: (r: OCRResult) => void; onCancel: () => void }) {
  const [phase, setPhase]   = useState<"camera" | "parsed">("camera");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<OCRResult | null>(null);

  async function handleCapture() {
    setLoading(true);
    try {
      // Real call: POST /transactions/ocr with image
      await new Promise((r) => setTimeout(r, 1400));
      setResult({ merchant: "Marjane — Casablanca", total: 340, date: "Mar 16, 2026", category: "Groceries", items: "12 line items" });
      setPhase("parsed");
    } catch {
      Alert.alert("Error", "Could not read receipt. Try better lighting.");
    } finally {
      setLoading(false);
    }
  }

  // ── Camera viewfinder ────────────────────────────────────────────────
  if (phase === "camera") {
    return (
      <View style={ocr.camera}>
        {/* Dark background */}
        <View style={ocr.cameraBody}>
          {/* Corner-frame overlay */}
          <View style={ocr.frame}>
            {/* Corners */}
            {[["top","left"],["top","right"],["bottom","left"],["bottom","right"]].map(([v,h]) => (
              <View key={`${v}${h}`} style={[ocr.corner, { [v]: -2, [h]: -2 }]}>
                <View style={[ocr.cornerH, h === "right" && { right: 0 }]} />
                <View style={[ocr.cornerV, v === "bottom" && { bottom: 0 }]} />
              </View>
            ))}
            <Text style={ocr.frameHint}>Align receipt within frame</Text>
          </View>
        </View>

        {/* Capture button */}
        <TouchableOpacity style={ocr.captureBtn} onPress={handleCapture} disabled={loading} activeOpacity={0.85}>
          {loading ? <ActivityIndicator color={colors.text} /> : <Text style={ocr.captureIcon}>📷</Text>}
        </TouchableOpacity>

        <TouchableOpacity style={ocr.cancelLink} onPress={onCancel}>
          <Text style={ocr.cancelTxt}>← Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // ── Parsed result (right phone in wireframe) ──────────────────────────
  const CONF_BADGES: Record<string, string> = {
    merchant: "high", total: "high", date: "high", category: "AI", items: "—",
  };

  function BadgeColor(conf: string) {
    if (conf === "high") return { bg: colors.primaryMuted, text: colors.primary };
    if (conf === "AI")   return { bg: colors.primaryMuted, text: colors.primary };
    return { bg: colors.surfaceAlt, text: colors.textMuted };
  }

  return (
    <ScrollView contentContainerStyle={ocr.parsedContainer} showsVerticalScrollIndicator={false}>
      <Text style={ocr.parsedTitle}>Receipt scanned</Text>
      <Text style={ocr.parsedSub}>AI extracted these details</Text>

      <View style={ocr.parsedCard}>
        {result && Object.entries(result).map(([k, v]) => {
          const conf = CONF_BADGES[k] ?? "—";
          const bc   = BadgeColor(conf);
          return (
            <View key={k} style={ocr.parsedRow}>
              <Text style={ocr.parsedLabel}>{k.charAt(0).toUpperCase() + k.slice(1)}</Text>
              <View style={ocr.parsedRight}>
                <Text style={ocr.parsedVal}>{k === "total" ? `${v} MAD` : String(v)}</Text>
                {conf !== "—" && (
                  <View style={[ocr.confBadge, { backgroundColor: bc.bg }]}>
                    <Text style={[ocr.confTxt, { color: bc.text }]}>{conf}</Text>
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </View>

      <View style={ocr.parsedBtns}>
        <TouchableOpacity style={ocr.retakeBtn} onPress={() => { setPhase("camera"); setResult(null); }}>
          <Text style={ocr.retakeTxt}>Retake</Text>
        </TouchableOpacity>
        <TouchableOpacity style={ocr.saveBtn} onPress={() => result && onConfirm(result)}>
          <Text style={ocr.saveTxt}>Save ✓</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const ocr = StyleSheet.create({
  // Camera
  camera:       { flex: 1, backgroundColor: "#111", alignItems: "center", overflow: "hidden" },
  cameraBody:   { flex: 1, alignItems: "center", justifyContent: "center", width: "100%" },
  frame: {
    width: 260, height: 170,
    borderWidth: 1.5, borderColor: "rgba(255,255,255,0.5)", borderRadius: 6,
    alignItems: "center", justifyContent: "center",
    position: "relative",
  },
  corner:     { position: "absolute", width: 22, height: 22 },
  cornerH:    { position: "absolute", top: 0, left: 0, width: 20, height: 2, backgroundColor: colors.white },
  cornerV:    { position: "absolute", top: 0, left: 0, width: 2, height: 20, backgroundColor: colors.white },
  frameHint:  { fontSize: fontSize.xs, color: "rgba(255,255,255,0.5)", textAlign: "center" },
  captureBtn: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.white, alignItems: "center", justifyContent: "center", marginBottom: spacing.lg },
  captureIcon:{ fontSize: 26 },
  cancelLink: { paddingBottom: spacing.lg },
  cancelTxt:  { fontSize: fontSize.sm, color: "rgba(255,255,255,0.6)", fontWeight: "500" },

  // Parsed result
  parsedContainer:{ padding: spacing.lg, gap: spacing.md, backgroundColor: colors.surface, flexGrow: 1 },
  parsedTitle:    { fontSize: fontSize.xl, fontWeight: "700", color: colors.text, letterSpacing: -0.3 },
  parsedSub:      { fontSize: fontSize.sm, color: colors.textMuted, marginTop: -spacing.sm },
  parsedCard:     { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, overflow: "hidden" },
  parsedRow:      { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: spacing.md, paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: colors.border },
  parsedLabel:    { fontSize: fontSize.sm, color: colors.textMuted },
  parsedRight:    { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  parsedVal:      { fontSize: fontSize.sm, fontWeight: "600", color: colors.text },
  confBadge:      { paddingHorizontal: 7, paddingVertical: 2, borderRadius: radius.full },
  confTxt:        { fontSize: 9, fontWeight: "700" },
  parsedBtns:     { flexDirection: "row", gap: spacing.md },
  retakeBtn:      { flex: 1, height: 48, backgroundColor: colors.surfaceAlt, borderRadius: radius.full, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.border },
  retakeTxt:      { fontSize: fontSize.sm, fontWeight: "600", color: colors.textMuted },
  saveBtn:        { flex: 2, height: 48, backgroundColor: colors.primary, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
  saveTxt:        { fontSize: fontSize.md, fontWeight: "700", color: colors.white },
});

// ─────────────────────────────────────────────────────────────────────────────
// Manual form
// ─────────────────────────────────────────────────────────────────────────────
function ManualForm({
  currency,
  onSaved,
  allCategories,
  catsLoading,
  isUsingFallback,
  onRefresh,
}: {
  currency: string;
  onSaved: () => void;
  allCategories: Category[];
  catsLoading: boolean;
  isUsingFallback: boolean;
  onRefresh: () => void;
}) {
  const [txType, setTxType]     = useState<TxType>("expense");
  const [amountRaw, setAmount]  = useState("");
  const [merchant, setMerchant] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate]         = useState(new Date());
  const [emotion, setEmotion]   = useState<EmotionTag>(null);
  const [isRecurring, setIsRecurring] = useState(false);
  const [frequency, setFrequency]     = useState<"daily" | "weekly" | "monthly" | "yearly" | "custom">("monthly");
  const [interval, setIntervalVal]    = useState("1");
  const [loading, setLoading]   = useState(false);
  const [dateOpen, setDateOpen] = useState(false);

  // ── Auto-categorization
  const [catSug, setCatSug]         = useState<{ category: string; confidence: number } | null>(null);
  const [catLoading, setCatLoading] = useState(false);

  useEffect(() => { setCategory(""); setCatSug(null); }, [txType]);

  const onMerchantBlur = useCallback(async () => {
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
  }, [merchant]);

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

  async function handleSave() {
    const amt = parseFloat(amountRaw.replace(",", "."));
    if (!amountRaw || isNaN(amt) || amt <= 0) return Alert.alert("Invalid amount", "Please enter a valid amount.");
    if (!merchant.trim()) return Alert.alert("Missing merchant", "Please enter a merchant name.");
    if (!category)        return Alert.alert("Missing category", "Please select a category.");
    setLoading(true);
    try {
      await transactionsApi.create({
        amount_centimes: Math.round(amt * 100),
        currency,
        type: txType,
        category,
        merchant_name: merchant.trim(),
        date: date.toISOString(),
        emotion_tag: emotion ?? undefined,
        is_recurring: isRecurring,
        frequency: isRecurring ? frequency : undefined,
        interval: isRecurring && frequency === "custom" ? parseInt(interval) || 1 : undefined,
      });
      onSaved();
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail ?? "Could not save transaction.");
    } finally { setLoading(false); }
  }

  // Filter categories by txType:
  //   - "expense" mode shows expense + both categories
  //   - "income" mode shows income + both categories
  const catList = allCategories.filter(
    (c) => !c.type || c.type === "both" || c.type === txType
  );
  const dateLabel = date.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={s.form}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Expense / Income toggle */}
        <View style={s.typeToggle}>
          <TouchableOpacity style={[s.typeOpt, txType === "expense" && s.typeOptExp]} onPress={() => setTxType("expense")}>
            <Text style={[s.typeOptTxt, txType === "expense" && { color: colors.danger }]}>Expense</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[s.typeOpt, txType === "income" && s.typeOptInc]} onPress={() => setTxType("income")}>
            <Text style={[s.typeOptTxt, txType === "income" && { color: colors.success }]}>Income</Text>
          </TouchableOpacity>
        </View>

        {/* Amount — wireframe: large JetBrains Mono dominant field */}
        <Text style={s.fieldLabel}>Amount</Text>
        <View style={s.amtRow}>
          <TextInput
            style={s.amtInput}
            value={amountRaw}
            onChangeText={setAmount}
            placeholder="0"
            placeholderTextColor={colors.textFaint}
            keyboardType="decimal-pad"
            returnKeyType="next"
          />
          <Text style={s.amtCurrency}>.00 {currency}</Text>
        </View>

        {/* Merchant */}
        <Text style={s.fieldLabel}>{txType === "income" ? "Source" : "Merchant"}</Text>
        <TextInput
          style={s.input}
          value={merchant}
          onChangeText={(v) => { setMerchant(v); setCatSug(null); }}
          placeholder={txType === "income" ? "e.g. Company name" : "e.g. McDonald's"}
          placeholderTextColor={colors.textFaint}
          returnKeyType="next"
          onBlur={onMerchantBlur}
        />

        {/* ── Auto-categorization (Image 2 wireframe) ── */}
        <View style={s.catHeader}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={s.fieldLabel}>Category</Text>
            {isUsingFallback && (
              <View style={s.fallbackBadge}>
                <Text style={s.fallbackBadgeTxt}>Offline Mode</Text>
              </View>
            )}
          </View>
          {catLoading && <ActivityIndicator size="small" color={colors.primary} style={{ marginLeft: spacing.sm }} />}
          {catSug && !catLoading && (() => {
            const cs = confColors(catSug.confidence);
            return (
              <View style={[s.confBadge, { backgroundColor: cs.bg }]}>
                <Text style={[s.confBadgeTxt, { color: cs.text }]}>{confLabel(catSug.confidence)}</Text>
              </View>
            );
          })()}
        </View>

        {/* High confidence: sage hint block */}
        {catSug && catSug.confidence >= 0.85 && (() => {
          const matched = allCategories.find(c =>
            c.id === catSug.category ||
            c.name.toLowerCase() === catSug.category.toLowerCase()
          );
          return (
            <View style={s.highConfHint}>
              <Text style={s.highConfTxt}>
                Based on similar transactions labeled "{matched?.name ?? catSug.category}" in the training dataset.
              </Text>
            </View>
          );
        })()}
        {/* Low confidence: amber warning */}
        {catSug && catSug.confidence < 0.6 && (
          <View style={s.lowConfHint}>
            <Text style={s.lowConfTxt}>Low confidence — please select the correct category below.</Text>
          </View>
        )}

        {/* Category chips — fetched live from backend, + Category navigates to Categories page */}
        <View style={s.catGrid}>
          {catsLoading && allCategories.length === 0 ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: spacing.sm }} />
          ) : (
            catList.map((c) => (
              <TouchableOpacity
                key={c.id}
                style={[s.catChip, category === c.name.toLowerCase() && s.catChipOn]}
                onPress={() => setCategory(c.name.toLowerCase())}
                activeOpacity={0.75}
              >
                <Text style={[s.catChipTxt, category === c.name.toLowerCase() && s.catChipTxtOn]}>
                  {c.icon ? `${c.icon} ${c.name}` : c.name}
                </Text>
              </TouchableOpacity>
            ))
          )}
          {isUsingFallback && (
            <TouchableOpacity style={s.catChipRefresh} onPress={onRefresh}>
              <Text style={s.catChipRefreshTxt}>Retry Sync 🔄</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={s.catChipAdd}
            onPress={() => router.push("/categories")}
          >
            <Text style={s.catChipAddTxt}>+ Category</Text>
          </TouchableOpacity>
        </View>

        {/* ── Recurring options ── */}
        <View style={s.recurringRow}>
          <View style={s.recurringLabelWrap}>
            <Text style={s.fieldLabel}>Repeat this transaction</Text>
            <Text style={s.subLabel}>Set as a regular expense or income</Text>
          </View>
          <TouchableOpacity 
            onPress={() => setIsRecurring(!isRecurring)}
            style={[s.switchBase, isRecurring && s.switchOn]}
            activeOpacity={0.8}
          >
            <View style={[s.switchThumb, isRecurring && s.switchThumbOn]} />
          </TouchableOpacity>
        </View>

        {isRecurring && (
          <View style={s.recurringBox}>
            <View style={s.catGrid}>
              {(["daily", "weekly", "monthly", "yearly", "custom"] as const).map((f) => (
                <TouchableOpacity
                  key={f}
                  style={[s.catChip, frequency === f && s.catChipOn]}
                  onPress={() => setFrequency(f)}
                  activeOpacity={0.75}
                >
                  <Text style={[s.catChipTxt, frequency === f && s.catChipTxtOn]}>
                    {f.charAt(0).toUpperCase() + f.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            
            {frequency === "custom" && (
              <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
                <Text style={s.fieldLabel}>Every (number of days)</Text>
                <TextInput
                  style={s.input}
                  value={interval}
                  onChangeText={setIntervalVal}
                  keyboardType="number-pad"
                  placeholder="e.g. 2"
                />
              </View>
            )}
          </View>
        )}

        {/* Date — tappable */}
        <Text style={s.fieldLabel}>Date</Text>
        <TouchableOpacity style={s.input} onPress={() => setDateOpen(true)} activeOpacity={0.7}>
          <Text style={{ fontSize: fontSize.md, color: colors.text }}>{dateLabel}</Text>
        </TouchableOpacity>

        {/* ── Emotion tagging (Image 1 wireframe) ── */}
        <Text style={s.fieldLabel}>
          How did this feel? <Text style={s.optional}>(optional)</Text>
        </Text>
        <View style={s.emotionRow}>
          {EMOTIONS.map((e) => (
            <TouchableOpacity
              key={e.tag}
              style={[s.emotionBtn, emotion === e.tag && s.emotionBtnOn]}
              onPress={() => setEmotion(emotion === e.tag ? null : e.tag)}
              activeOpacity={0.8}
            >
              <Text style={s.emotionIcon}>{e.icon}</Text>
              <Text style={[s.emotionLabel, emotion === e.tag && s.emotionLabelOn]}>{e.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Emotion pattern insight (Image 1 wireframe — pink left-border block) */}
        {emotion === "impulse" && (
          <View style={s.emotionInsight}>
            <Text style={s.emotionInsightTxt}>
              <Text style={{ fontWeight: "700" }}>Insight: </Text>
              72% of your Impulse-tagged purchases happen on Fridays and Saturdays. Average impulse spend: 640 MAD — 3.2× your planned average.
            </Text>
          </View>
        )}

        {/* Save */}
        <TouchableOpacity
          style={[s.saveBtn, loading && { opacity: 0.55 }]}
          onPress={handleSave}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading
            ? <ActivityIndicator color={colors.white} />
            : <Text style={s.saveTxt}>Save transaction</Text>
          }
        </TouchableOpacity>

        <View style={{ height: spacing.xxl }} />
      </ScrollView>

      <DatePickerModal
        visible={dateOpen}
        date={date}
        onChange={setDate}
        onClose={() => setDateOpen(false)}
      />
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Root screen
// ─────────────────────────────────────────────────────────────────────────────
export default function AddTransactionScreen() {
  const { user } = useAuthStore();
  const currency = user?.currency ?? "MAD";
  const [mode, setMode] = useState<InputMode>("manual");

  // ── Category data (lifted for persistence) ──────────────────────────────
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
      console.warn("[Categories/Parent] Failed sync:", err);
      setIsFallback(true);
      setAllCategories((prev) => (prev.length === 0 ? FALLBACK_CATS : prev));
    } finally {
      setCatsLoading(false);
    }
  }, []); // Fully stable dependency

  // Initial load
  useEffect(() => { loadCategories(); }, []);

  // Refresh on focus (returning from Categories screen)
  useFocusEffect(
    useCallback(() => { loadCategories(); }, [loadCategories])
  );

  function handleBack() { router.back(); }

  function handleVoiceConfirm(r: VoiceResult) {
    // Pre-fill manual form then navigate back with data — for now just go back
    router.back();
  }

  function handleOCRConfirm(r: OCRResult) {
    router.back();
  }

  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>

        {/* ── Header ── */}
        <View style={s.header}>
          <TouchableOpacity onPress={handleBack} style={s.cancelWrap}>
            <Text style={s.cancelTxt}>Cancel</Text>
          </TouchableOpacity>
          <Text style={s.title}>Add transaction</Text>
          <View style={{ width: 60 }} />
        </View>

        {/* ── Mode toggle: Manual / Voice / Scan ── */}
        <View style={s.modeToggle}>
          {(["manual","voice","scan"] as InputMode[]).map((m) => (
            <TouchableOpacity
              key={m}
              style={[s.modeOpt, mode === m && s.modeOptOn]}
              onPress={() => setMode(m)}
            >
              <Text style={[s.modeOptTxt, mode === m && s.modeOptTxtOn]}>
                {m === "manual" ? "Manual" : m === "voice" ? "🎤 Voice" : "📷 Scan"}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Content per mode — each fills remaining space ── */}
        <View style={{ flex: 1 }}>
          {mode === "manual" && (
            <ManualForm 
              currency={currency} 
              onSaved={handleBack}
              allCategories={allCategories}
              catsLoading={catsLoading}
              isUsingFallback={isUsingFallback}
              onRefresh={loadCategories}
            />
          )}

          {mode === "voice" && (
            <VoiceLogger
              onConfirm={handleVoiceConfirm}
              onCancel={() => setMode("manual")}
            />
          )}

          {mode === "scan" && (
            <ReceiptScanner
              onConfirm={handleOCRConfirm}
              onCancel={() => setMode("manual")}
            />
          )}
        </View>

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles (shared between header + mode toggle + ManualForm)
// ─────────────────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },

  header:     { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  cancelWrap: { width: 60 },
  cancelTxt:  { fontSize: fontSize.md, color: colors.textMuted, fontWeight: "500" },
  title:      { fontSize: fontSize.lg, fontWeight: "700", color: colors.text, letterSpacing: -0.3 },

  modeToggle: { flexDirection: "row", margin: spacing.lg, backgroundColor: colors.surfaceAlt, borderRadius: radius.full, padding: 3, borderWidth: 1, borderColor: colors.border },
  modeOpt:    { flex: 1, paddingVertical: 9, borderRadius: radius.full, alignItems: "center" },
  modeOptOn:  { backgroundColor: colors.surface, shadowColor: "#000", shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  modeOptTxt: { fontSize: fontSize.sm, fontWeight: "600", color: colors.textMuted },
  modeOptTxtOn:{ color: colors.text },

  // ManualForm scrollview
  form: { paddingHorizontal: spacing.lg, gap: spacing.md, paddingBottom: 20 },

  typeToggle:  { flexDirection: "row", backgroundColor: colors.surfaceAlt, borderRadius: radius.full, padding: 3, borderWidth: 1, borderColor: colors.border },
  typeOpt:     { flex: 1, paddingVertical: 9, borderRadius: radius.full, alignItems: "center" },
  typeOptExp:  { backgroundColor: colors.dangerLight },
  typeOptInc:  { backgroundColor: colors.primaryMuted },
  typeOptTxt:  { fontSize: fontSize.sm, fontWeight: "700", color: colors.textMuted },

  fieldLabel: { fontSize: fontSize.sm, fontWeight: "700", color: colors.textSecondary, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: -spacing.xs },
  optional:   { fontWeight: "400", color: colors.textMuted, textTransform: "none", letterSpacing: 0 },

  amtRow:      { flexDirection: "row", alignItems: "flex-end", gap: spacing.sm },
  amtInput:    { fontSize: 40, fontWeight: "700", color: colors.text, fontVariant: ["tabular-nums"], minWidth: 80 },
  amtCurrency: { fontSize: fontSize.lg, color: colors.textMuted, fontWeight: "500", paddingBottom: 6 },

  input: {
    backgroundColor: colors.background,
    borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 48,
    fontSize: fontSize.md, color: colors.text,
    justifyContent: "center",
  },

  // ── Auto-categorization (Image 2) ──
  catHeader:    { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing.sm, marginBottom: -spacing.xs },
  fallbackBadge: { backgroundColor: colors.warningLight, paddingHorizontal: 6, paddingVertical: 2, borderRadius: radius.sm, borderWidth: 0.5, borderColor: colors.warning },
  fallbackBadgeTxt: { fontSize: 8, fontWeight: "700", color: colors.warning, textTransform: "uppercase", letterSpacing: 0.4 },
  confBadge:    { paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.full },
  confBadgeTxt: { fontSize: 10, fontWeight: "700" },
  highConfHint: { backgroundColor: colors.primaryMuted, borderRadius: radius.sm, padding: spacing.sm, borderLeftWidth: 2, borderLeftColor: colors.primary },
  highConfTxt:  { fontSize: fontSize.xs, color: colors.primary, lineHeight: 18 },
  lowConfHint:  { backgroundColor: colors.dangerLight, borderRadius: radius.sm, padding: spacing.sm, borderLeftWidth: 2, borderLeftColor: colors.danger },
  lowConfTxt:   { fontSize: fontSize.xs, color: colors.danger, lineHeight: 18 },

  catGrid:        { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  catChip:        { paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radius.full, backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border },
  catChipOn:      { backgroundColor: colors.primaryMuted, borderColor: colors.primary },
  catChipTxt:     { fontSize: fontSize.sm, fontWeight: "600", color: colors.textMuted },
  catChipTxtOn:   { color: colors.primary },
  catChipAdd:     { paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radius.full, backgroundColor: colors.primaryMuted, borderWidth: 1, borderColor: colors.primary, borderStyle: "dashed" },
  catChipAddTxt:  { fontSize: fontSize.sm, fontWeight: "700", color: colors.primary },
  catChipRefresh:    { paddingHorizontal: spacing.md, paddingVertical: 7, borderRadius: radius.full, backgroundColor: colors.warningLight, borderWidth: 1, borderColor: colors.warning, borderStyle: "dashed" },
  catChipRefreshTxt: { fontSize: fontSize.sm, fontWeight: "700", color: colors.warning },

  // Recurring
  recurringRow:       { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: spacing.xs, paddingVertical: 4 },
  recurringLabelWrap: { gap: 2 },
  subLabel:           { fontSize: 10, color: colors.textMuted },
  recurringBox:       { backgroundColor: colors.surfaceAlt, borderRadius: radius.md, padding: spacing.md, gap: spacing.md, borderWidth: 1, borderColor: colors.border },
  switchBase:         { width: 44, height: 24, borderRadius: 12, backgroundColor: colors.border, padding: 2 },
  switchOn:           { backgroundColor: colors.primary },
  switchThumb:        { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.white, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 2, elevation: 2 },
  switchThumbOn:      { transform: [{ translateX: 20 }] },

  // ── Emotion tagging (Image 1) ──
  emotionRow:    { flexDirection: "row", gap: spacing.sm },
  emotionBtn:    { flex: 1, alignItems: "center", gap: 4, paddingVertical: spacing.sm, backgroundColor: colors.surfaceAlt, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border },
  emotionBtnOn:  { backgroundColor: colors.primaryMuted, borderColor: colors.primary },
  emotionIcon:   { fontSize: 22 },
  emotionLabel:  { fontSize: 9, fontWeight: "600", color: colors.textMuted },
  emotionLabelOn:{ color: colors.primary },

  // Emotion insight block — pink/coral left border (Image 1)
  emotionInsight: {
    backgroundColor: "#FDF0F4",
    borderRadius: radius.md,
    borderLeftWidth: 3,
    borderLeftColor: "#B5456A",
    padding: spacing.md,
  },
  emotionInsightTxt: { fontSize: fontSize.sm, color: "#B5456A", lineHeight: 20 },

  // Save button
  saveBtn: { backgroundColor: colors.primary, borderRadius: radius.full, height: 52, alignItems: "center", justifyContent: "center" },
  saveTxt: { fontSize: fontSize.md, fontWeight: "700", color: colors.white, letterSpacing: 0.1 },
});