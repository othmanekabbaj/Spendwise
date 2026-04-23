import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Switch,
} from "react-native";
import { useState } from "react";
import { router } from "expo-router";
import { useAuthStore } from "@/src/store/auth.store";
import { colors, spacing, fontSize, radius } from "@/src/theme";

// ── Reusable rows ─────────────────────────────────────────────────────────

function SectionLabel({ text }: { text: string }) {
  return <Text style={styles.sectionLabel}>{text}</Text>;
}

function Divider() {
  return <View style={styles.divider} />;
}

function ToggleRow({
  icon,
  label,
  value,
  onToggle,
}: {
  icon: string;
  label: string;
  value: boolean;
  onToggle: (v: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowIcon}>{icon}</Text>
      <Text style={styles.rowLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={colors.white}
        ios_backgroundColor={colors.border}
      />
    </View>
  );
}

function PrefRow({
  icon,
  label,
  value,
  onPress,
}: {
  icon: string;
  label: string;
  value: string;
  onPress?: () => void;
}) {
  return (
    <TouchableOpacity style={styles.row} onPress={onPress} activeOpacity={0.7}>
      <Text style={styles.rowIcon}>{icon}</Text>
      <Text style={styles.rowLabel}>{label}</Text>
      {/* Value in sage JetBrains Mono on the right */}
      <Text style={styles.prefValue}>{value}</Text>
      <Text style={styles.rowArrow}>›</Text>
    </TouchableOpacity>
  );
}

function ReportRow({
  month,
  date,
  summary,
}: {
  month: string;
  date: string;
  summary: string;
}) {
  return (
    <TouchableOpacity style={styles.reportRow} activeOpacity={0.7}>
      <View style={styles.reportIcon}>
        <Text style={{ fontSize: 18 }}>📄</Text>
      </View>
      <View style={styles.reportMeta}>
        <Text style={styles.reportMonth}>{month}</Text>
        <Text style={styles.reportDate}>{date}</Text>
        <Text style={styles.reportSummary}>{summary}</Text>
      </View>
      {/* Sky "↓ PDF ready" link */}
      <Text style={styles.pdfLink}>↓ PDF</Text>
    </TouchableOpacity>
  );
}

// ── Screen ────────────────────────────────────────────────────────────────
export default function ProfileScreen() {
  const { user, clearAuth } = useAuthStore();

  const firstName = user?.display_name?.split(" ")[0] ?? "User";
  const initials  = (user?.display_name ?? "U")
    .split(" ")
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase()
    .slice(0, 2);

  // Notification toggles
  const [weeklyDigest,  setWeeklyDigest]  = useState(true);
  const [budgetAlerts,  setBudgetAlerts]  = useState(true);
  const [anomalyAlerts, setAnomalyAlerts] = useState(true);
  const [goalMilestone, setGoalMilestone] = useState(false);

  function handleSignOut() {
    clearAuth();
    router.replace("/login");
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* ── Ink hero header ── */}
        <View style={styles.hero}>
          {/* Sage rounded-square avatar with initials */}
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.heroText}>
            <Text style={styles.heroName}>{user?.display_name ?? "Your Name"}</Text>
            <Text style={styles.heroEmail}>{user?.email ?? ""}</Text>
          </View>
        </View>

        {/* ── (1) Notifications ── */}
        <SectionLabel text="NOTIFICATIONS" />
        <View style={styles.card}>
          <ToggleRow icon="📬" label="Weekly digest"  value={weeklyDigest}  onToggle={setWeeklyDigest}  />
          <Divider />
          <ToggleRow icon="⚠️" label="Budget alerts"  value={budgetAlerts}  onToggle={setBudgetAlerts}  />
          <Divider />
          <ToggleRow icon="🔔" label="Anomaly alerts" value={anomalyAlerts} onToggle={setAnomalyAlerts} />
          <Divider />
          <ToggleRow icon="🏁" label="Goal milestones" value={goalMilestone} onToggle={setGoalMilestone} />
        </View>

        {/* ── (2) Preferences ── */}
        <SectionLabel text="PREFERENCES" />
        <View style={styles.card}>
          <PrefRow icon="💱" label="Currency" value={user?.currency ?? "MAD"} />
          <Divider />
          <PrefRow icon="🌐" label="Language" value="AR / FR" />
          <Divider />
          <PrefRow icon="☀️" label="Theme"    value="Warm light" />
        </View>

        {/* ── (3) Reports ── */}
        <SectionLabel text="REPORTS" />
        <View style={styles.card}>
          <ReportRow
            month="February 2026"
            date="Feb 1 – Feb 28"
            summary="Saved 2,340 MAD · 87 transactions"
          />
          <Divider />
          <ReportRow
            month="January 2026"
            date="Jan 1 – Jan 31"
            summary="Saved 1,890 MAD · 74 transactions"
          />
          <Divider />
          <ReportRow
            month="December 2025"
            date="Dec 1 – Dec 31"
            summary="Saved 1,100 MAD · 92 transactions"
          />
        </View>

        {/* ── Sign out ── */}
        <TouchableOpacity style={styles.signOut} onPress={handleSignOut}>
          <Text style={styles.signOutText}>Sign out</Text>
        </TouchableOpacity>

        <Text style={styles.version}>SpendWise · v1.0.0</Text>

        {/* NO FAB on this screen */}
      </ScrollView>
    </SafeAreaView>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe:    { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: spacing.xxl, gap: 0 },

  // Ink hero header
  hero: {
    backgroundColor: colors.cardDark,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  // Sage rounded-square avatar
  avatar: {
    width: 52,
    height: 52,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  avatarText: { fontSize: fontSize.lg, fontWeight: "800", color: colors.white },
  heroText:   { flex: 1 },
  heroName:   { fontSize: fontSize.lg, fontWeight: "700", color: colors.white, letterSpacing: -0.3 },
  heroEmail:  { fontSize: fontSize.sm, color: "rgba(255,255,255,0.45)", marginTop: 2 },

  // Section label
  sectionLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: colors.textMuted,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.xs,
    marginTop: spacing.lg,
  },

  // Card
  card: {
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 0.5,
    borderColor: colors.border,
    overflow: "hidden",
  },

  // Generic row
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    gap: spacing.md,
  },
  rowIcon:  { fontSize: 18, width: 26, textAlign: "center" },
  rowLabel: { flex: 1, fontSize: fontSize.md, fontWeight: "500", color: colors.text },
  rowArrow: { fontSize: 20, color: colors.textMuted },

  // Preference value — sage JetBrains Mono
  prefValue: {
    fontSize: fontSize.sm,
    fontWeight: "700",
    color: colors.primary,
    fontVariant: ["tabular-nums"],
  },

  // Report row
  reportRow:    { flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.md, paddingVertical: 14, gap: spacing.md },
  reportIcon:   { width: 40, height: 40, borderRadius: radius.md, backgroundColor: colors.dangerLight, alignItems: "center", justifyContent: "center", flexShrink: 0 },
  reportMeta:   { flex: 1, gap: 2 },
  reportMonth:  { fontSize: fontSize.sm, fontWeight: "600", color: colors.text },
  reportDate:   { fontSize: fontSize.xs, color: colors.textMuted },
  reportSummary:{ fontSize: fontSize.xs, color: colors.textSecondary },
  // Sky PDF link
  pdfLink:      { fontSize: fontSize.sm, fontWeight: "700", color: colors.info },

  divider: { height: 0.5, backgroundColor: colors.border, marginLeft: 26 + spacing.md * 2 },

  // Centered coral sign out
  signOut: { alignItems: "center", paddingVertical: spacing.xl, marginTop: spacing.lg },
  signOutText: { fontSize: fontSize.md, fontWeight: "600", color: colors.danger },

  version: { fontSize: fontSize.xs, color: colors.textFaint, textAlign: "center", paddingBottom: spacing.xl },
});