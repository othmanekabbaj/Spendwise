import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ListRenderItemInfo,
  ActivityIndicator,
} from "react-native";
import { useState, useRef, useCallback } from "react";
import { useAuthStore } from "@/src/store/auth.store";
import { colors, spacing, fontSize, radius } from "@/src/theme";
import apiClient from "@/src/api/client";

// ── Message type ──────────────────────────────────────────────────────────
interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  citation?: string;   // e.g. "12 transactions · Budget+Goal+Advice"
  loading?: boolean;
}

// ── Suggested queries ─────────────────────────────────────────────────────
const SUGGESTIONS = [
  "Biggest expense?",
  "Am I saving enough?",
  "Cut dining 20%?",
];

// ── AI message — sage left-border accent block ────────────────────────────
function AIMessage({ msg }: { msg: Message }) {
  return (
    <View style={styles.aiWrap}>
      {/* Avatar */}
      <View style={styles.aiAvatar}>
        <Text style={styles.aiAvatarTxt}>AI</Text>
      </View>
      {/* Content */}
      <View style={styles.aiContent}>
        {msg.loading ? (
          <View style={styles.aiBlock}>
            <ActivityIndicator size="small" color={colors.primary} />
          </View>
        ) : (
          <View style={styles.aiBlock}>
            <Text style={styles.aiText}>{msg.text}</Text>
          </View>
        )}
        {/* Citation chip */}
        {msg.citation && !msg.loading && (
          <View style={styles.citationChip}>
            <Text style={styles.citationText}>{msg.citation}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

// ── User message — ink dark bubble, right-aligned ─────────────────────────
function UserMessage({ msg }: { msg: Message }) {
  return (
    <View style={styles.userWrap}>
      <View style={styles.userBubble}>
        <Text style={styles.userText}>{msg.text}</Text>
      </View>
    </View>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────
let msgCounter = 0;
function nextId() { return `msg-${++msgCounter}`; }

export default function AdvisorScreen() {
  const { user } = useAuthStore();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: nextId(),
      role: "assistant",
      text: `Hello ${user?.display_name?.split(" ")[0] ?? "there"}. I have full context on your transactions. Ask me anything about your finances.`,
      citation: undefined,
    },
  ]);
  const [input, setInput]       = useState("");
  const [loading, setLoading]   = useState(false);
  const flatRef                 = useRef<FlatList>(null);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => flatRef.current?.scrollToEnd({ animated: true }), 100);
  }, []);

  async function sendMessage(text: string) {
    if (!text.trim() || loading) return;
    const userMsg: Message = { id: nextId(), role: "user", text: text.trim() };
    const loadingMsg: Message = { id: nextId(), role: "assistant", text: "", loading: true };

    setMessages((prev) => [...prev, userMsg, loadingMsg]);
    setInput("");
    scrollToBottom();
    setLoading(true);

    try {
      const { data } = await apiClient.post<{ reply: string; citation?: string }>(
        "/chat/message",
        { message: text.trim() }
      );
      setMessages((prev) =>
        prev.map((m) =>
          m.id === loadingMsg.id
            ? {
                ...m,
                text: data.reply,
                citation: data.citation ?? "Transactions retrieved · Budget+Goal+Advice",
                loading: false,
              }
            : m
        )
      );
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === loadingMsg.id
            ? { ...m, text: "Something went wrong. Please try again.", loading: false }
            : m
        )
      );
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  }

  function renderItem({ item }: ListRenderItemInfo<Message>) {
    if (item.role === "user") return <UserMessage msg={item} />;
    return <AIMessage msg={item} />;
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={90}
      >
        {/* ── Screen header ── */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Advisor</Text>
          {/* RAG label — muted uppercase mono */}
          <Text style={styles.ragLabel}>RAG · LangGraph multi-agent</Text>
        </View>

        {/* ── Message list ── */}
        <FlatList
          ref={flatRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={scrollToBottom}
        />

        {/* ── Suggestion chips ── */}
        <View style={styles.suggestions}>
          {SUGGESTIONS.map((s) => (
            <TouchableOpacity
              key={s}
              style={styles.suggestionChip}
              onPress={() => sendMessage(s)}
              activeOpacity={0.75}
            >
              <Text style={styles.suggestionText}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Input bar ── */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.inputField}
            placeholder="Ask about your finances…"
            placeholderTextColor={colors.textFaint}
            value={input}
            onChangeText={setInput}
            returnKeyType="send"
            onSubmitEditing={() => sendMessage(input)}
            multiline={false}
          />
          {/* Microphone icon */}
          <TouchableOpacity style={styles.micBtn} activeOpacity={0.75}>
            <Text style={styles.micIcon}>🎤</Text>
          </TouchableOpacity>
          {/* Send button — sage, rounded-8px */}
          <TouchableOpacity
            style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
            onPress={() => sendMessage(input)}
            disabled={!input.trim() || loading}
            activeOpacity={0.85}
          >
            <Text style={styles.sendIcon}>→</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },

  header: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    alignItems: "center",
    gap: 4,
  },
  headerTitle: { fontSize: fontSize.lg, fontWeight: "700", color: colors.text, letterSpacing: -0.3 },
  // Muted uppercase mono — centered at top of chat
  ragLabel: {
    fontSize: 9,
    fontWeight: "600",
    color: colors.textFaint,
    textTransform: "uppercase",
    letterSpacing: 0.7,
  },

  listContent: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm, gap: spacing.md },

  // ── AI message ────────────────────────────────────────────────────────────
  aiWrap:      { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  aiAvatar:    { width: 26, height: 26, borderRadius: 8, backgroundColor: colors.primaryMuted, alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: 2 },
  aiAvatarTxt: { fontSize: 9, fontWeight: "800", color: colors.primary },
  aiContent:   { flex: 1, gap: 6 },
  // Sage left-border accent block — no bubble background (very subtle)
  aiBlock: {
    borderLeftWidth: 2,
    borderLeftColor: colors.primary,
    paddingLeft: spacing.sm,
    paddingVertical: 2,
  },
  aiText: { fontSize: fontSize.sm, color: colors.text, lineHeight: 22 },

  // Citation chip below AI response
  citationChip: {
    alignSelf: "flex-start",
    backgroundColor: colors.primaryMuted,
    borderRadius: radius.full,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    marginLeft: spacing.sm + 2, // align with text (after left-border)
  },
  citationText: { fontSize: 9, fontWeight: "700", color: colors.primary },

  // ── User message ──────────────────────────────────────────────────────────
  userWrap:   { alignItems: "flex-end" },
  userBubble: {
    backgroundColor: colors.cardDark,
    borderRadius: 12,
    borderBottomRightRadius: 3,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    maxWidth: "82%",
  },
  userText: { fontSize: fontSize.sm, color: colors.white, lineHeight: 22 },

  // ── Suggestion chips ──────────────────────────────────────────────────────
  suggestions: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexWrap: "wrap",
  },
  suggestionChip: {
    backgroundColor: colors.primaryMuted,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderWidth: 0.5,
    borderColor: colors.primaryLight,
  },
  suggestionText: { fontSize: fontSize.sm, fontWeight: "600", color: colors.primary },

  // ── Input bar ─────────────────────────────────────────────────────────────
  inputBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  inputField: {
    flex: 1,
    height: 42,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    fontSize: fontSize.md,
    color: colors.text,
  },
  micBtn:  { padding: spacing.xs },
  micIcon: { fontSize: 20 },
  // Send button — sage, rounded-8px
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: { opacity: 0.35 },
  sendIcon: { fontSize: 16, color: colors.white, fontWeight: "700" },
});