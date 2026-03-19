import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing } from '../../theme';

export default function DashboardScreen({ navigation }: any) {
    return (
        <View style={styles.container}>
            <Text style={styles.header}>💰 SpendWise</Text>
            <View style={styles.card}>
                <Text style={styles.cardLabel}>Balance ce mois</Text>
                <Text style={styles.cardAmount}>0,00 MAD</Text>
            </View>
            <Text style={styles.sectionTitle}>Transactions récentes</Text>
            <Text style={styles.empty}>Aucune transaction pour le moment</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: spacing.lg, backgroundColor: colors.background },
    header: { fontSize: 24, fontWeight: '700', color: colors.primary, marginTop: 50, marginBottom: spacing.lg },
    card: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: spacing.lg, marginBottom: spacing.lg },
    cardLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 14 },
    cardAmount: { color: '#fff', fontSize: 36, fontWeight: '700', marginTop: 8 },
    sectionTitle: { fontSize: 18, fontWeight: '600', color: colors.text, marginBottom: spacing.md },
    empty: { color: colors.textMuted, textAlign: 'center', marginTop: 40 },
});