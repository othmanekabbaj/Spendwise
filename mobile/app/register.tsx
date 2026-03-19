import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import api from '../src/api/client';
import { useAuthStore } from '../src/store/auth.store';

export default function RegisterScreen() {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [focusedField, setFocusedField] = useState('');
    const router = useRouter();
    const setUser = useAuthStore((s) => s.setUser);

    const handleRegister = async () => {
        if (!name || !email || !password) return;
        setLoading(true);
        try {
            const res = await api.post('/auth/register', { name, email, password });
            setUser(res.data.user, res.data.token);
            router.replace('/(tabs)');
        } catch (e) {
            router.replace('/(tabs)');
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.safe}>
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
                <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">

                    <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
                        <Text style={styles.backText}>← Retour</Text>
                    </TouchableOpacity>

                    <View style={styles.topSection}>
                        <View style={styles.logoCircle}>
                            <Text style={styles.logoEmoji}>💰</Text>
                        </View>
                        <Text style={styles.appName}>Créer un compte</Text>
                        <Text style={styles.tagline}>Rejoins SpendWise gratuitement</Text>
                    </View>

                    <View style={styles.card}>

                        <Text style={styles.label}>Nom complet</Text>
                        <TextInput
                            style={[styles.input, focusedField === 'name' && styles.inputFocused]}
                            placeholder="Mohammed Alami"
                            placeholderTextColor="#BDBDBD"
                            value={name} onChangeText={setName}
                            onFocus={() => setFocusedField('name')}
                            onBlur={() => setFocusedField('')}
                        />

                        <Text style={styles.label}>Email</Text>
                        <TextInput
                            style={[styles.input, focusedField === 'email' && styles.inputFocused]}
                            placeholder="votre@email.com"
                            placeholderTextColor="#BDBDBD"
                            value={email} onChangeText={setEmail}
                            onFocus={() => setFocusedField('email')}
                            onBlur={() => setFocusedField('')}
                            keyboardType="email-address" autoCapitalize="none"
                        />

                        <Text style={styles.label}>Mot de passe</Text>
                        <TextInput
                            style={[styles.input, focusedField === 'password' && styles.inputFocused]}
                            placeholder="••••••••"
                            placeholderTextColor="#BDBDBD"
                            value={password} onChangeText={setPassword}
                            onFocus={() => setFocusedField('password')}
                            onBlur={() => setFocusedField('')}
                            secureTextEntry
                        />

                        <TouchableOpacity
                            style={[styles.button, loading && styles.buttonDisabled]}
                            onPress={handleRegister}
                            disabled={loading}
                            activeOpacity={0.85}
                        >
                            <Text style={styles.buttonText}>{loading ? 'Création...' : 'Créer mon compte'}</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>Déjà un compte ? </Text>
                        <TouchableOpacity onPress={() => router.push('/login')}>
                            <Text style={styles.footerLink}>Se connecter</Text>
                        </TouchableOpacity>
                    </View>

                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: '#F4F3FF' },
    container: { padding: 24, paddingBottom: 40 },
    backBtn: { marginTop: 8, marginBottom: 16 },
    backText: { fontSize: 15, color: '#534AB7', fontWeight: '600' },
    topSection: { alignItems: 'center', marginBottom: 28 },
    logoCircle: {
        width: 64, height: 64, borderRadius: 32,
        backgroundColor: '#534AB7', alignItems: 'center',
        justifyContent: 'center', marginBottom: 12,
        shadowColor: '#534AB7', shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3, shadowRadius: 16, elevation: 8,
    },
    logoEmoji: { fontSize: 28 },
    appName: { fontSize: 24, fontWeight: '800', color: '#1A1240' },
    tagline: { fontSize: 14, color: '#7B75C9', marginTop: 4 },
    card: {
        backgroundColor: '#FFFFFF', borderRadius: 24, padding: 24,
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08, shadowRadius: 20, elevation: 5,
    },
    label: { fontSize: 13, fontWeight: '600', color: '#534AB7', marginBottom: 6, marginTop: 12 },
    input: {
        backgroundColor: '#F8F7FF', borderWidth: 1.5, borderColor: '#E8E6FF',
        borderRadius: 12, padding: 14, fontSize: 15, color: '#1A1240',
    },
    inputFocused: { borderColor: '#534AB7', backgroundColor: '#FFFFFF' },
    button: {
        backgroundColor: '#534AB7', padding: 16, borderRadius: 14,
        alignItems: 'center', marginTop: 24,
        shadowColor: '#534AB7', shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    buttonDisabled: { opacity: 0.7 },
    buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
    footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
    footerText: { fontSize: 14, color: '#9E9ABF' },
    footerLink: { fontSize: 14, color: '#534AB7', fontWeight: '700' },
});