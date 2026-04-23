import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  RefreshControl,
  Alert,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useState, useCallback, useEffect } from "react";
import { router, useFocusEffect } from "expo-router";
import { categoriesApi, Category, CategoryType } from "@/src/api/categories.api";
import { colors, spacing, fontSize, radius } from "@/src/theme";

// ── Default categories — shown as fallback ──────────
const DEFAULTS: Category[] = [
  { id: "food",          name: "Food",          icon: "🍔", color: "#F59E0B", type: "expense", created_at: "", updated_at: "", user_id: "" },
  { id: "transport",     name: "Transport",     icon: "🚗", color: "#3B82F6", type: "expense", created_at: "", updated_at: "", user_id: "" },
  { id: "shopping",      name: "Shopping",      icon: "🛍️", color: "#EC4899", type: "expense", created_at: "", updated_at: "", user_id: "" },
  { id: "bills",         name: "Bills",         icon: "💡", color: "#6366F1", type: "expense", created_at: "", updated_at: "", user_id: "" },
  { id: "health",        name: "Health",        icon: "🏥", color: "#10B981", type: "expense", created_at: "", updated_at: "", user_id: "" },
  { id: "entertainment", name: "Entertainment", icon: "🎉", color: "#F97316", type: "expense", created_at: "", updated_at: "", user_id: "" },
  { id: "education",     name: "Education",     icon: "📚", color: "#8B5CF6", type: "expense", created_at: "", updated_at: "", user_id: "" },
  { id: "travel",        name: "Travel",        icon: "✈️", color: "#06B6D4", type: "expense", created_at: "", updated_at: "", user_id: "" },
  { id: "other",         name: "Other",         icon: "🗂️", color: "#9CA3AF", type: "expense", created_at: "", updated_at: "", user_id: "" },
  { id: "salary",        name: "Salary",        icon: "💰", color: "#10B981", type: "income",  created_at: "", updated_at: "", user_id: "" },
  { id: "freelance",     name: "Freelance",     icon: "💼", color: "#3B82F6", type: "income",  created_at: "", updated_at: "", user_id: "" },
  { id: "investment",    name: "Investment",    icon: "📈", color: "#6366F1", type: "income",  created_at: "", updated_at: "", user_id: "" },
  { id: "gift",          name: "Gift",          icon: "🎁", color: "#F97316", type: "income",  created_at: "", updated_at: "", user_id: "" },
  { id: "rental",        name: "Rental",        icon: "🏠", color: "#8B5CF6", type: "income",  created_at: "", updated_at: "", user_id: "" },
];

const EMOJI_OPTS = [
  "🎯",
  "🎸",
  "🐶",
  "🏋️",
  "💊",
  "🍕",
  "☕",
  "🎮",
  "🏠",
  "💼",
  "🚀",
  "🎨",
  "🧘",
  "🛒",
  "💰",
  "📱",
  "🎁",
  "🌿",
];
const COLOR_OPTS = [
  "#F59E0B",
  "#3B82F6",
  "#EC4899",
  "#6366F1",
  "#10B981",
  "#F97316",
  "#8B5CF6",
  "#06B6D4",
  "#EF4444",
  "#14B8A6",
  "#A855F7",
  "#F43F5E",
];

// ── Wireframe: Category tile ──────────────────────────────────────────────
const TYPE_BADGE: Record<string, { label: string; bg: string; text: string }> = {
  expense: { label: "Expense", bg: "#FEF2F2", text: "#EF4444" },
  income:  { label: "Income",  bg: "#F0FDF4", text: "#10B981" },
  both:    { label: "Both",    bg: "#F5F3FF", text: "#8B5CF6" },
};

function CategoryTile({
  cat,
  onPress,
}: {
  cat: Category;
  onPress: () => void;
}) {
  const badge = TYPE_BADGE[cat.type ?? "both"];
  return (
    <TouchableOpacity
      style={styles.tile}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <Text style={styles.tileEmoji}>{cat.icon || "📁"}</Text>
      <Text style={styles.tileName} numberOfLines={1}>
        {cat.name}
      </Text>
      <View style={[styles.tileBadge, { backgroundColor: badge.bg }]}>
        <Text style={[styles.tileBadgeTxt, { color: badge.text }]}>{badge.label}</Text>
      </View>
      <View style={[styles.tileDot, { backgroundColor: cat.color }]} />
    </TouchableOpacity>
  );
}

// ── Wireframe: Dashed "+" add tile ────────────────────────────────────────
function AddTile({ onPress }: { onPress: () => void }) {
  return (
    <TouchableOpacity
      style={styles.addTile}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <Text style={styles.addTileIcon}>+</Text>
    </TouchableOpacity>
  );
}

// ── Edit / Create modal ───────────────────────────────────────────────────
function CatModal({
  visible,
  cat,
  defaultType,
  onClose,
  onSaved,
}: {
  visible: boolean;
  cat: Category | null;
  defaultType?: CategoryType;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("🎯");
  const [color, setColor] = useState(COLOR_OPTS[0]);
  const [catType, setCatType] = useState<CategoryType>("expense");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setName(cat?.name ?? "");
    setIcon(cat?.icon ?? "🎯");
    setColor(cat?.color ?? COLOR_OPTS[0]);
    setCatType((cat?.type as CategoryType) ?? defaultType ?? "expense");
  }, [cat, visible, defaultType]);

  async function save() {
    if (!name.trim())
      return Alert.alert("Missing name", "Enter a category name.");
    setLoading(true);
    try {
      const payload = { name: name.trim(), icon, color, type: catType };
      if (cat) {
        await categoriesApi.update(cat.id, payload);
      } else {
        await categoriesApi.create(payload);
      }
      onSaved();
      onClose();
    } catch (e: any) {
      Alert.alert("Error", e?.response?.data?.detail ?? "Could not save.");
    } finally {
      setLoading(false);
    }
  }

  async function del() {
    if (!cat) return;
    Alert.alert("Delete category", `Remove "${cat.name}"?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await categoriesApi.delete(cat.id);
            onSaved();
            onClose();
          } catch {
            Alert.alert("Error", "Could not delete.");
          }
        },
      },
    ]);
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <SafeAreaView style={styles.mSafe}>
          <ScrollView
            contentContainerStyle={styles.mContent}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.mHandle} />

            {/* Live preview */}
            <View style={styles.preview}>
              <View
                style={[
                  styles.previewCircle,
                  { backgroundColor: color + "22" },
                ]}
              >
                <Text style={styles.previewEmoji}>{icon}</Text>
              </View>
              <Text style={[styles.previewName, { color }]}>
                {name || "Category name"}
              </Text>
            </View>

            <Text style={styles.mTitle}>
              {cat ? "Edit category" : "New category"}
            </Text>

            {/* Type selector */}
            <Text style={styles.mLabel}>Type</Text>
            <View style={styles.typeRow}>
              {(["expense", "income", "both"] as CategoryType[]).map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[
                    styles.typeOpt,
                    catType === t && styles.typeOptOn,
                    catType === t && { borderColor: TYPE_BADGE[t].text },
                  ]}
                  onPress={() => setCatType(t)}
                >
                  <Text
                    style={[
                      styles.typeOptTxt,
                      catType === t && { color: TYPE_BADGE[t].text, fontWeight: "700" },
                    ]}
                  >
                    {t === "expense" ? "💸 Expense" : t === "income" ? "💰 Income" : "🔄 Both"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.mLabel}>Name</Text>
            <TextInput
              style={styles.mInput}
              value={name}
              onChangeText={setName}
              placeholder="Category name"
              placeholderTextColor={colors.textFaint}
            />

            <Text style={styles.mLabel}>Icon</Text>
            <View style={styles.emojiGrid}>
              {EMOJI_OPTS.map((e) => (
                <TouchableOpacity
                  key={e}
                  style={[styles.emojiOpt, icon === e && styles.emojiOptOn]}
                  onPress={() => setIcon(e)}
                >
                  <Text style={styles.emojiOptTxt}>{e}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.mLabel}>Color</Text>
            <View style={styles.colorGrid}>
              {COLOR_OPTS.map((c) => (
                <TouchableOpacity
                  key={c}
                  style={[
                    styles.colorOpt,
                    { backgroundColor: c },
                    color === c && styles.colorOptOn,
                  ]}
                  onPress={() => setColor(c)}
                />
              ))}
            </View>

            <TouchableOpacity
              style={[styles.saveBtn, loading && { opacity: 0.55 }]}
              onPress={save}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.saveTxt}>
                  {cat ? "Update category" : "Create category"}
                </Text>
              )}
            </TouchableOpacity>

            {cat && (
              <TouchableOpacity style={styles.delBtn} onPress={del}>
                <Text style={styles.delTxt}>Delete category</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <Text style={styles.closeTxt}>Close</Text>
            </TouchableOpacity>
          </ScrollView>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────
export default function CategoriesScreen() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModal] = useState(false);
  const [editCat, setEditCat] = useState<Category | null>(null);
  const [viewType, setViewType] = useState<"expense" | "income">("expense");

  const load = useCallback(async () => {
    try {
      const data = await categoriesApi.list();
      setCategories(data || []);
    } catch {
      // Show fallbacks only if data is empty
      setCategories((prev) => (prev.length === 0 ? DEFAULTS : prev));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []); // Stable dependency

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.page}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={styles.back}>← Back</Text>
          </TouchableOpacity>
          <View style={styles.titleBlock}>
            <Text style={styles.title}>Categories</Text>
          </View>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => {
              setEditCat(null);
              setModal(true);
            }}
          >
            <Text style={styles.addTxt}>+ Add</Text>
          </TouchableOpacity>
        </View>

        {/* Type Tabs */}
        <View style={styles.tabs}>
          {(["expense", "income"] as const).map((t) => (
            <TouchableOpacity
              key={t}
              style={[styles.tab, viewType === t && styles.tabOn]}
              onPress={() => setViewType(t)}
            >
              <Text style={[styles.tabTxt, viewType === t && styles.tabTxtOn]}>
                {t === "expense" ? "💸 Expenses" : "💰 Income"}
              </Text>
              {viewType === t && <View style={styles.tabLine} />}
            </TouchableOpacity>
          ))}
        </View>

        {loading && categories.length === 0 ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
        ) : (
          <View style={styles.grid}>
            {categories
              .filter((c) => c.type === "both" || c.type === viewType)
              .map((cat) => (
                <CategoryTile
                  key={cat.id}
                  cat={cat}
                  onPress={() => {
                    setEditCat(cat);
                    setModal(true);
                  }}
                />
              ))}
            <AddTile
              onPress={() => {
                setEditCat(null);
                setModal(true);
              }}
            />
          </View>
        )}
      </ScrollView>

      <CatModal
        visible={modalOpen}
        cat={editCat}
        defaultType={viewType}
        onClose={() => setModal(false)}
        onSaved={load}
      />
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  page: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },

  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  back: {
    fontSize: fontSize.md,
    color: colors.primary,
    fontWeight: "600",
    width: 60,
  },
  titleBlock: { alignItems: "center" },
  title: {
    fontSize: fontSize.xl,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.4,
  },
  sub: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 },
  addBtn: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.full,
    width: 60,
    alignItems: "flex-end",
  },
  addTxt: { fontSize: fontSize.sm, fontWeight: "700", color: colors.primary },

  // Wireframe: 3-column grid
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },

  // Wireframe tile: centered emoji (large), name, txn count, colored dot
  tile: {
    // (screen_width - 2*20 padding - 2*10 gaps) / 3
    width: "30.5%",
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 0.5,
    borderColor: colors.border,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: "center",
    gap: 4,
  },
  tileEmoji: { fontSize: 26 },
  tileName: {
    fontSize: fontSize.sm,
    fontWeight: "600",
    color: colors.text,
    textAlign: "center",
  },
  tileTxns: { fontSize: fontSize.xs, color: colors.textMuted },
  tileBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.full,
    marginTop: 2,
  },
  tileBadgeTxt: { fontSize: 9, fontWeight: "700" },
  tileDot: { width: 7, height: 7, borderRadius: 3.5, marginTop: 2 },

  // Wireframe: dashed "+" tile — same dimensions as category tile
  addTile: {
    width: "30.5%",
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderStyle: "dashed",
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 100,
  },
  addTileIcon: { fontSize: 26, color: colors.textMuted },

  // Modal
  mSafe: { flex: 1, backgroundColor: colors.surface },
  mContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 60,
    gap: spacing.md,
  },
  mHandle: {
    width: 36,
    height: 4,
    backgroundColor: colors.borderStrong,
    borderRadius: 99,
    alignSelf: "center",
    marginBottom: spacing.sm,
  },
  mTitle: {
    fontSize: fontSize.xl,
    fontWeight: "700",
    color: colors.text,
    letterSpacing: -0.3,
  },
  mLabel: {
    fontSize: fontSize.sm,
    fontWeight: "700",
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: -spacing.xs,
  },
  mInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    height: 48,
    fontSize: fontSize.md,
    color: colors.text,
  },
  mInputOff: { backgroundColor: colors.surfaceAlt, color: colors.textMuted },

  preview: {
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  previewCircle: {
    width: 72,
    height: 72,
    borderRadius: radius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  previewEmoji: { fontSize: 36 },
  previewName: { fontSize: fontSize.lg, fontWeight: "700" },

  defaultNote: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  defaultNoteTxt: {
    fontSize: fontSize.sm,
    color: colors.textMuted,
    lineHeight: 20,
  },

  emojiGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  emojiOpt: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  emojiOptOn: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
  },
  emojiOptTxt: { fontSize: 22 },

  colorGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  colorOpt: { width: 36, height: 36, borderRadius: 18 },
  colorOptOn: { borderWidth: 3, borderColor: colors.text },

  saveBtn: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    height: 52,
    alignItems: "center",
    justifyContent: "center",
  },
  saveTxt: { fontSize: fontSize.md, fontWeight: "700", color: colors.white },
  delBtn: { alignItems: "center", paddingVertical: spacing.md },
  delTxt: { fontSize: fontSize.md, fontWeight: "600", color: colors.danger },
  closeBtn: { alignItems: "center", paddingVertical: spacing.md },
  closeTxt: { fontSize: fontSize.md, color: colors.textMuted },

  // Type selector
  typeRow: { flexDirection: "row", gap: spacing.sm },
  typeOpt: {
    flex: 1,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  typeOptOn: { backgroundColor: colors.surface },
  typeOptTxt: { fontSize: fontSize.sm, fontWeight: "500", color: colors.textSecondary },

  // Tabs
  tabs: {
    flexDirection: "row",
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: 4,
    marginBottom: spacing.md,
  },
  tab: {
    flex: 1,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.sm,
    position: "relative",
  },
  tabOn: {
    backgroundColor: colors.surface,
    elevation: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  tabTxt: {
    fontSize: fontSize.sm,
    fontWeight: "600",
    color: colors.textMuted,
  },
  tabTxtOn: {
    color: colors.primary,
  },
  tabLine: {
    position: "absolute",
    bottom: -6,
    width: 20,
    height: 3,
    backgroundColor: colors.primary,
    borderRadius: 2,
    display: "none", // Using background instead of underline for better look
  },
});
