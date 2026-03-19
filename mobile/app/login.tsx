import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, SafeAreaView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import api from '../src/api/client';
import { useAuthStore } from '../src/store/auth.store';

export default function LoginScreen() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [focusedField, setFocusedField] = useState('');
    const router = useRouter();
    const setUser = useAuthStore((s) => s.setUser);

    const handleLogin = async () => {
        if (!email || !password) return;
        setLoading(true);
        try {
            const res = await api.post('/auth/login', { email, password });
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
            <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.kav}>
                <View style={styles.container}>

                    <View style={styles.topSection}>
                        <View style={styles.logoCircle}>
                            <Text style={styles.logoEmoji}>💰</Text>
                        </View>
                        <Text style={styles.appName}>SpendWise</Text>
                        <Text style={styles.tagline}>Gérez vos finances intelligemment</Text>
                    </View>

                    <View style={styles.card}>
                        <Text style={styles.cardTitle}>Connexion</Text>

                        <Text style={styles.label}>Email</Text>
                        <TextInput
                            style={[styles.input, focusedField === 'email' && styles.inputFocused]}
                            placeholder="votre@email.com"
                            placeholderTextColor="#BDBDBD"
                            value={email}
                            onChangeText={setEmail}
                            onFocus={() => setFocusedField('email')}
                            onBlur={() => setFocusedField('')}
                            keyboardType="email-address"
                            autoCapitalize="none"
                        />

                        <Text style={styles.label}>Mot de passe</Text>
                        <TextInput
                            style={[styles.input, focusedField === 'password' && styles.inputFocused]}
                            placeholder="••••••••"
                            placeholderTextColor="#BDBDBD"
                            value={password}
                            onChangeText={setPassword}
                            onFocus={() => setFocusedField('password')}
                            onBlur={() => setFocusedField('')}
                            secureTextEntry
                        />

                        <TouchableOpacity style={styles.forgotBtn}>
                            <Text style={styles.forgotText}>Mot de passe oublié ?</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[styles.button, loading && styles.buttonDisabled]}
                            onPress={handleLogin}
                            disabled={loading}
                            activeOpacity={0.85}
                        >
                            <Text style={styles.buttonText}>{loading ? 'Connexion...' : 'Se connecter'}</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.footer}>
                        <Text style={styles.footerText}>Pas encore de compte ? </Text>
                        <TouchableOpacity onPress={() => router.push('/register')}>
                            <Text style={styles.footerLink}>Créer un compte</Text>
                        </TouchableOpacity>
                    </View>

                </View>
            </KeyboardAvoidingView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: '#F4F3FF' },
    kav: { flex: 1 },
    container: { flex: 1, padding: 24, justifyContent: 'center' },
    topSection: { alignItems: 'center', marginBottom: 32 },
    logoCircle: {
        width: 72, height: 72, borderRadius: 36,
        backgroundColor: '#534AB7', alignItems: 'center',
        justifyContent: 'center', marginBottom: 12,
        shadowColor: '#534AB7', shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3, shadowRadius: 16, elevation: 8,
    },
    logoEmoji: { fontSize: 32 },
    appName: { fontSize: 28, fontWeight: '800', color: '#1A1240', letterSpacing: -0.5 },
    tagline: { fontSize: 14, color: '#7B75C9', marginTop: 4 },
    card: {
        backgroundColor: '#FFFFFF', borderRadius: 24, padding: 24,
        shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08, shadowRadius: 20, elevation: 5,
    },
    cardTitle: { fontSize: 22, fontWeight: '700', color: '#1A1240', marginBottom: 24 },
    label: { fontSize: 13, fontWeight: '600', color: '#534AB7', marginBottom: 6, marginTop: 4 },
    input: {
        backgroundColor: '#F8F7FF', borderWidth: 1.5, borderColor: '#E8E6FF',
        borderRadius: 12, padding: 14, fontSize: 15, color: '#1A1240', marginBottom: 4,
    },
    inputFocused: { borderColor: '#534AB7', backgroundColor: '#FFFFFF' },
    forgotBtn: { alignSelf: 'flex-end', marginBottom: 20, marginTop: 8 },
    forgotText: { fontSize: 13, color: '#534AB7', fontWeight: '500' },
    button: {
        backgroundColor: '#534AB7', padding: 16, borderRadius: 14,
        alignItems: 'center',
        shadowColor: '#534AB7', shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
    },
    buttonDisabled: { opacity: 0.7 },
    buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
    footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
    footerText: { fontSize: 14, color: '#9E9ABF' },
    footerLink: { fontSize: 14, color: '#534AB7', fontWeight: '700' },
});