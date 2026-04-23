import { colors } from "../theme";

export type TxMode = "manual" | "voice" | "scan";
export type TxType = "expense" | "income";
export type TxFrequency = "daily" | "weekly" | "monthly" | "yearly" | "custom";
export type EmotionTag = "planned" | "impulse" | "happy" | "stressed" | "regret" | null;

export const EMOTIONS = [
  { tag: "planned" as EmotionTag, icon: "😊", label: "Planned" },
  { tag: "impulse" as EmotionTag, icon: "⚡", label: "Impulse" },
  { tag: "happy" as EmotionTag, icon: "😄", label: "Happy" },
  { tag: "stressed" as EmotionTag, icon: "😰", label: "Stressed" },
  { tag: "regret" as EmotionTag, icon: "😔", label: "Regret" },
];

export const CAT_CONFIG: Record<string, { color: string; bg: string; bar: string }> = {
  food:          { color: "#B45309", bg: "#FEF3C7", bar: "#F59E0B" },
  transport:     { color: "#1D4ED8", bg: "#DBEAFE", bar: "#3B82F6" },
  shopping:      { color: "#9D174D", bg: "#FCE7F3", bar: "#EC4899" },
  bills:         { color: "#4338CA", bg: "#EDE9FE", bar: "#6366F1" },
  entertainment: { color: "#C2410C", bg: "#FFEDD5", bar: "#F97316" },
  health:        { color: "#065F46", bg: "#D1FAE5", bar: "#10B981" },
  education:     { color: "#5B21B6", bg: "#EDE9FE", bar: "#8B5CF6" },
  travel:        { color: "#0E7490", bg: "#CFFAFE", bar: "#06B6D4" },
  salary:        { color: "#065F46", bg: "#D1FAE5", bar: "#10B981" },
  freelance:     { color: "#1D4ED8", bg: "#DBEAFE", bar: "#3B82F6" },
  investment:    { color: "#5B21B6", bg: "#EDE9FE", bar: "#8B5CF6" },
  gift:          { color: "#9D174D", bg: "#FCE7F3", bar: "#EC4899" },
  rental:        { color: "#0E7490", bg: "#CFFAFE", bar: "#06B6D4" },
};

export const getCatCfg = (cat: string) =>
  CAT_CONFIG[cat.toLowerCase()] ?? { color: "#44403C", bg: "#F5F3F0", bar: "#9CA3AF" };

export const EXPENSE_CATS = [
  { key: "food",          label: "🍔 Food" },
  { key: "transport",     label: "🚗 Transport" },
  { key: "shopping",      label: "🛍️ Shopping" },
  { key: "bills",         label: "💡 Bills" },
  { key: "health",        label: "🏥 Health" },
  { key: "entertainment", label: "🎉 Entertainment" },
  { key: "education",     label: "📚 Education" },
  { key: "travel",        label: "✈️ Travel" },
];

export const INCOME_CATS = [
  { key: "salary",     label: "💰 Salary" },
  { key: "freelance",  label: "💼 Freelance" },
  { key: "investment", label: "📈 Investment" },
  { key: "gift",       label: "🎁 Gift" },
  { key: "rental",     label: "🏠 Rental" },
];
