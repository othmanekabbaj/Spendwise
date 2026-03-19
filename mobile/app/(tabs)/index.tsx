import { useRouter } from 'expo-router';
import React from 'react';
import {
  Dimensions,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from 'react-native';
import { useAuthStore } from '../../src/store/auth.store';

const { width } = Dimensions.get('window');

const BAR_DATA = [
  { label: 'Food', value: 85, color: '#888' },
  { label: 'Trans', value: 60, color: '#888' },
  { label: 'Shop', value: 40, color: '#888' },
  { label: 'Bills', value: 75, color: '#555' },
  { label: 'Ent', value: 30, color: '#888' },
  { label: 'Other', value: 50, color: '#888' },
];

const TRANSACTIONS = [
  { id: 1, emoji: '🍔', bg: '#FFF3E0', label: "McDonald's", sub: 'Food · Today', amount: -85 },
  { id: 2, emoji: '💰', bg: '#E8F5E9', label: 'Salary', sub: 'Income', amount: +8500 },
  { id: 3, emoji: '⛽', bg: '#FFEBEE', label: 'Total Energies', sub: 'Transport', amount: -320 },
];

export default function DashboardScreen() {
  const logout = useAuthStore((s) => s.logout);
  const router = useRouter();
  const maxVal = Math.max(...BAR_DATA.map(b => b.value));

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView showsVerticalScrollIndicator={false}>

        {/* ── DARK HEADER ── */}
        <View style={styles.header}>
          <Text style={styles.headerLabel}>NET BALANCE · MARCH 2026</Text>
          <Text style={styles.headerAmount}>12,450 <Text style={styles.headerCurrency}>MAD</Text></Text>
          <View style={styles.headerSubRow}>
            <Text style={styles.headerDown}>↓340 MAD vs Feb</Text>
            <Text style={styles.headerGoal}>  Goal on track ✓</Text>
          </View>
        </View>

        <View style={styles.body}>

          {/* ── STAT CARDS ── */}
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statAmount}>4,820</Text>
              <Text style={styles.statLabel}>EXPENSES</Text>
              <Text style={styles.statBadgeRed}>↑8%</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statAmount}>2,100</Text>
              <Text style={styles.statLabel}>SAVED</Text>
              <Text style={styles.statBadgeGreen}>✓ on track</Text>
            </View>
          </View>

          {/* ── BAR CHART ── */}
          <Text style={styles.sectionTitle}>THIS MONTH</Text>
          <View style={styles.chartCard}>
            <View style={styles.chartBars}>
              {BAR_DATA.map((b) => (
                <View key={b.label} style={styles.barWrapper}>
                  <View style={styles.barTrack}>
                    <View style={[
                      styles.barFill,
                      { height: `${(b.value / maxVal) * 100}%`, backgroundColor: b.color }
                    ]} />
                  </View>
                  <Text style={styles.barLabel}>{b.label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* ── RECENT TRANSACTIONS ── */}
          <Text style={styles.sectionTitle}>RECENT</Text>
          <View style={styles.txList}>
            {TRANSACTIONS.map((t) => (
              <TouchableOpacity key={t.id} style={styles.txItem} activeOpacity={0.7}>
                <View style={[styles.txIconBg, { backgroundColor: t.bg }]}>
                  <Text style={styles.txEmoji}>{t.emoji}</Text>
                </View>
                <View style={styles.txInfo}>
                  <Text style={styles.txLabel}>{t.label}</Text>
                  <Text style={styles.txSub}>{t.sub}</Text>
                </View>
                <Text style={[styles.txAmount, t.amount > 0 ? styles.txPos : styles.txNeg]}>
                  {t.amount > 0 ? `+${t.amount.toLocaleString()}` : t.amount.toLocaleString()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── AI INSIGHT ── */}
          <View style={styles.aiCard}>
            <Text style={styles.aiTitle}>AI INSIGHT</Text>
            <Text style={styles.aiText}>
              Tu dépenses en moyenne 4,7x plus les weekends. Tes principales catégories ce mois : Food (34%) et Transport (22%).
            </Text>
            <TouchableOpacity style={styles.aiBtn}>
              <Text style={styles.aiBtnText}>Demander au conseiller →</Text>
            </TouchableOpacity>
          </View>

        </View>
      </ScrollView>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F2F0EB' },

  // Header
  header: {
    backgroundColor: '#1A1A1A',
    paddingTop: 24, paddingBottom: 28,
    paddingHorizontal: 20,
  },
  headerLabel: { color: '#888', fontSize: 11, fontWeight: '600', letterSpacing: 1.2, marginBottom: 6 },
  headerAmount: { color: '#FFFFFF', fontSize: 44, fontWeight: '800', letterSpacing: -1 },
  headerCurrency: { fontSize: 28, fontWeight: '600' },
  headerSubRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  headerDown: { color: '#E57373', fontSize: 13, fontWeight: '500' },
  headerGoal: { color: '#66BB6A', fontSize: 13, fontWeight: '500' },

  body: { padding: 16 },

  // Stat cards
  statsRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  statCard: {
    flex: 1, backgroundColor: '#FFFFFF',
    borderRadius: 16, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  statAmount: { fontSize: 28, fontWeight: '800', color: '#1A1A1A', letterSpacing: -0.5 },
  statLabel: { fontSize: 11, color: '#999', fontWeight: '600', letterSpacing: 0.8, marginTop: 4 },
  statBadgeRed: { fontSize: 13, color: '#E57373', fontWeight: '600', marginTop: 6 },
  statBadgeGreen: { fontSize: 13, color: '#66BB6A', fontWeight: '600', marginTop: 6 },

  // Section title
  sectionTitle: {
    fontSize: 11, fontWeight: '700', color: '#999',
    letterSpacing: 1.2, marginBottom: 10,
  },

  // Bar chart
  chartCard: {
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16,
    marginBottom: 24,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  chartBars: { flexDirection: 'row', alignItems: 'flex-end', height: 100, gap: 8 },
  barWrapper: { flex: 1, alignItems: 'center' },
  barTrack: { flex: 1, width: '100%', justifyContent: 'flex-end' },
  barFill: { width: '100%', borderRadius: 4 },
  barLabel: { fontSize: 10, color: '#999', marginTop: 6, fontWeight: '500' },

  // Transactions
  txList: { marginBottom: 24, gap: 10 },
  txItem: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 14,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  txIconBg: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  txEmoji: { fontSize: 22 },
  txInfo: { flex: 1 },
  txLabel: { fontSize: 15, fontWeight: '700', color: '#1A1A1A' },
  txSub: { fontSize: 12, color: '#999', marginTop: 2 },
  txAmount: { fontSize: 16, fontWeight: '700' },
  txPos: { color: '#66BB6A' },
  txNeg: { color: '#E57373' },

  // AI Insight
  aiCard: {
    backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16,
    borderLeftWidth: 3, borderLeftColor: '#66BB6A',
    marginBottom: 24,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 6, elevation: 2,
  },
  aiTitle: { fontSize: 11, fontWeight: '700', color: '#999', letterSpacing: 1.2, marginBottom: 8 },
  aiText: { fontSize: 14, color: '#444', lineHeight: 20 },
  aiBtn: { marginTop: 12 },
  aiBtnText: { fontSize: 13, color: '#66BB6A', fontWeight: '700' },

  // Tab bar
  tabBar: {
    flexDirection: 'row', backgroundColor: '#FFFFFF',
    borderTopWidth: 0.5, borderTopColor: '#E0E0E0',
    paddingVertical: 8, paddingBottom: 16,
  },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: 4 },
  tabIcon: { fontSize: 20, color: '#999' },
  tabIconActive: { color: '#1A1A1A' },
  tabLabel: { fontSize: 10, color: '#999', marginTop: 3, fontWeight: '500' },
  tabLabelActive: { color: '#1A1A1A', fontWeight: '700' },
});