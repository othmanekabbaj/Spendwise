import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { colors, radius, spacing } from '../../theme';

export default function RegisterScreen({ navigation }: any) {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    return (
        <View style={styles.container}>
            <Text style={styles.logo}>💰 SpendWise</Text>
            <Text style={styles.title}>Créer un compte</Text>
            <Text style={styles.subtitle}>Rejoins SpendWise gratuitement</Text>

            <TextInput style={styles.input} placeholder="Nom complet"
                value={name} onChangeText={setName} />

            <TextInput style={styles.input} placeholder="Email"
                value={email} onChangeText={setEmail}
                keyboardType="email-address" autoCapitalize="none" />

            <TextInput style={styles.input} placeholder="Mot de passe"
                value={password} onChangeText={setPassword} secureTextEntry />

            <TouchableOpacity style={styles.button} onPress={() => Alert.alert('Compte créé!')}>
                <Text style={styles.buttonText}>Créer mon compte</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.link}>Déjà un compte ? Se connecter</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, padding: spacing.lg, justifyContent: 'center', backgroundColor: colors.background },
    logo: { fontSize: 40, textAlign: 'center', marginBottom: spacing.md },
    title: { fontSize: 28, fontWeight: '700', color: colors.text, textAlign: 'center' },
    subtitle: { fontSize: 15, color: colors.textMuted, textAlign: 'center', marginBottom: spacing.xl },
    input: {
        borderWidth: 0.5, borderColor: colors.border, borderRadius: radius.md,
        padding: 14, fontSize: 15, marginBottom: 12, backgroundColor: colors.surface
    },
    button: {
        backgroundColor: colors.primary, padding: 16, borderRadius: radius.md,
        alignItems: 'center', marginBottom: 16
    },
    buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
    link: { color: colors.primary, textAlign: 'center', fontSize: 14 },
});