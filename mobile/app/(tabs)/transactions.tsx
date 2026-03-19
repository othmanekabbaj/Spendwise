import React, { useState } from 'react';
import {
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';

const FILTERS = ['All', 'Expenses', 'Income', 'Food', 'Transport'];

const ALL_TRANSACTIONS = [
  {
    date: 'TODAY',
    total: -405,
    items: [
      { id: 1, emoji: '🍔', bg: '#F5F0E8', label: "McDonald's", sub: 'Food', amount: -85 },
      { id: 2, emoji: '💊', bg: '#F5F0E8', label: 'Pharmacie', sub: 'Health', amount: -320 },
    ],
  },
  {
    date: 'MAR 15',
    total: -680,
    items: [
      { id: 3, emoji: '🛍️', bg: '#F5F0E8', label: 'Zara', sub: 'Shopping', amount: -480 },
      { id: 4, emoji: '🛒', bg: '#F5F0E8', label: 'Marjane', sub: 'Groceries', amount: -200 },
    ],
  },
  {
    date: 'MAR 14',
    total: 8500,
    items: [
      { id: 5, emoji: '💰', bg: '#F5F0E8', label: 'Salary', sub: 'Income', amount: 8500 },
    ],
  },
];

export default function TransactionsScreen() {
  const [activeFilter, setActiveFilter] = useState('All');
  const [search, setSearch] = useState('');

  const filteredGroups = ALL_TRANSACTIONS.map(group => ({
    ...group,
    items: group.items.filter(item => {
      const matchSearch = item.label.toLowerCase().includes(search.toLowerCase());
      if (activeFilter === 'All') return matchSearch;
      if (activeFilter === 'Expenses') return item.amount < 0 && matchSearch;
      if (activeFilter === 'Income') return item.amount > 0 && matchSearch;
      return item.sub === activeFilter && matchSearch;
    }),
  })).filter(group => group.items.length > 0);

  return (
    <SafeAreaView style={styles.safe}>

      {/* Search */}
      <View style={styles.searchWrapper}>
        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search transactions..."
            placeholderTextColor="#BDBDBD"
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      {/* Filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filtersScroll}
        contentContainerStyle={styles.filtersContent}
      >
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.chip, activeFilter === f && styles.chipActive]}
            onPress={() => setActiveFilter(f)}
          >
            <Text style={[styles.chipText, activeFilter === f && styles.chipTextActive]}>
              {f}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Transaction list */}
      <ScrollView showsVerticalScrollIndicator={false} style={styles.list}>
        {filteredGroups.map((group) => (
          <View key={group.date} style={styles.group}>

            {/* Date header */}
            <View style={styles.groupHeader}>
              <Text style={styles.groupDate}>{group.date}</Text>
              <Text style={[
                styles.groupTotal,
                group.total > 0 ? styles.amountPos : styles.amountNeg
              ]}>
                {group.total > 0 ? '+' : ''}{group.total.toLocaleString()} MAD
              </Text>
            </View>

            {/* Items */}
            <View style={styles.groupCard}>
              {group.items.map((item, index) => (
                <View key={item.id}>
                  <TouchableOpacity style={styles.txRow} activeOpacity={0.7}>
                    <View style={[styles.txIconBg, { backgroundColor: item.bg }]}>
                      <Text style={styles.txEmoji}>{item.emoji}</Text>
                    </View>
                    <View style={styles.txInfo}>
                      <Text style={styles.txLabel}>{item.label}</Text>
                      <Text style={styles.txSub}>{item.sub}</Text>
                    </View>
                    <Text style={[
                      styles.txAmount,
                      item.amount > 0 ? styles.amountPos : styles.amountNeg
                    ]}>
                      {item.amount > 0 ? '+' : ''}{item.amount.toLocaleString()} MAD
                    </Text>
                  </TouchableOpacity>
                  {index < group.items.length - 1 && <View style={styles.divider} />}
                </View>
              ))}
            </View>

          </View>
        ))}
        <View style={{ height: 32 }} />
      </ScrollView>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F2F0EB' },

  // Search
  searchWrapper: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  searchBar: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#FFFFFF', borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 10,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 1,
  },
  searchIcon: { fontSize: 16, marginRight: 8 },
  searchInput: { flex: 1, fontSize: 15, color: '#1A1A1A' },

  // Filters
  filtersScroll: { maxHeight: 44 },
  filtersContent: { paddingHorizontal: 16, gap: 8, alignItems: 'center' },
  chip: {
    paddingHorizontal: 16, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1.5, borderColor: '#D0CEC8',
    backgroundColor: 'transparent',
  },
  chipActive: { backgroundColor: '#1A1A1A', borderColor: '#1A1A1A' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#888' },
  chipTextActive: { color: '#FFFFFF' },

  // List
  list: { flex: 1, paddingHorizontal: 16, marginTop: 12 },
  group: { marginBottom: 20 },

  // Group header
  groupHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 8, paddingHorizontal: 2,
  },
  groupDate: { fontSize: 11, fontWeight: '700', color: '#999', letterSpacing: 1 },
  groupTotal: { fontSize: 12, fontWeight: '600' },

  // Group card
  groupCard: {
    backgroundColor: '#FFFFFF', borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 6, elevation: 1,
  },
  txRow: {
    flexDirection: 'row', alignItems: 'center',
    padding: 14,
  },
  txIconBg: {
    width: 44, height: 44, borderRadius: 12,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  txEmoji: { fontSize: 22 },
  txInfo: { flex: 1 },
  txLabel: { fontSize: 15, fontWeight: '700', color: '#1A1A1A' },
  txSub: { fontSize: 12, color: '#999', marginTop: 2 },
  txAmount: { fontSize: 15, fontWeight: '700' },
  amountPos: { color: '#3D7A5A' },
  amountNeg: { color: '#C0392B' },
  divider: { height: 0.5, backgroundColor: '#F0EEE9', marginHorizontal: 14 },
});