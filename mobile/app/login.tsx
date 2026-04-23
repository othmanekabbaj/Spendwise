import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  SafeAreaView,
  StatusBar,
  Image,
} from "react-native";
import { router } from "expo-router";
import { useState } from "react";
import { useAuthStore } from "@/src/store/auth.store";
import { authApi } from "@/src/api/auth.api";

// ─── Design tokens — exact match to Speny wireframes ─────────────────────────
const t = {
  bg:         "#FAF9F7",
  surf:       "#FFFFFF",
  surf2:      "#F5F3F0",
  surf3:      "#EDEBE7",
  ink:        "#1C1917",
  ink2:       "#44403C",
  ink3:       "#78716C",
  ink4:       "#A8A29E",
  sage:       "#4A7C59",
  sageFaint:  "rgba(74,124,89,0.09)",
  coral:      "#C25C3E",
  coralFaint: "rgba(194,92,62,0.09)",
  border:     "#E7E5E0",
  border2:    "#D4D0CA",
};

// ─── Logo — uses the actual startup asset, with View fallback ─────────────────
function Logo() {
  const [imgFailed, setImgFailed] = useState(false);

  if (!imgFailed) {
    return (
      <View style={s.logoWrap}>
        <Image
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          source={require("@/assets/images/logo.png")}
          style={s.logoImg}
          resizeMode="contain"
          onError={() => setImgFailed(true)}
        />
      </View>
    );
  }

  // Fallback: pure-View coin mark
  return (
    <View style={s.logoWrap}>
      <View style={s.logoRing} />
      <View style={[s.logoBar, { width: 18, top: 22 }]} />
      <View style={[s.logoBar, { width: 12, top: 29 }]} />
    </View>
  );
}

// ─── Input field atom ─────────────────────────────────────────────────────────
function Field({
  label,
  value,
  onChangeText,
  error,
  placeholder,
  secure,
  keyboardType,
  returnKeyType,
  onSubmitEditing,
  autoCapitalize,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  error?: string;
  placeholder?: string;
  secure?: boolean;
  keyboardType?: any;
  returnKeyType?: any;
  onSubmitEditing?: () => void;
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={s.fieldGroup}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        style={[
          s.input,
          focused && !error && s.inputFocused,
          !!error && s.inputError,
        ]}
        placeholder={placeholder}
        placeholderTextColor={t.ink4}
        secureTextEntry={secure}
        keyboardType={keyboardType}
        returnKeyType={returnKeyType ?? "next"}
        autoCapitalize={autoCapitalize ?? "none"}
        autoCorrect={false}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={onSubmitEditing}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      {error ? <Text style={s.errorText}>{error}</Text> : null}
    </View>
  );
}

// ─── Google OAuth button ──────────────────────────────────────────────────────
function GoogleBtn() {
  return (
    <TouchableOpacity style={s.googleBtn} activeOpacity={0.8}>
      <View style={s.gMark}>
        <Text style={s.gText}>G</Text>
      </View>
      <Text style={s.googleBtnText}>Continue with Google</Text>
    </TouchableOpacity>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function LoginScreen() {
  const { setAuth } = useAuthStore();

  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [loading,  setLoading]  = useState(false);
  const [errors,   setErrors]   = useState<{
    email?: string;
    password?: string;
  }>({});

  function validate() {
    const next: typeof errors = {};
    if (!email.trim())                     next.email    = "Email is required.";
    else if (!/\S+@\S+\.\S+/.test(email)) next.email    = "Enter a valid email.";
    if (!password)                         next.password = "Password is required.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleLogin() {
    if (!validate()) return;
    setLoading(true);
    try {
      const { data } = await authApi.login({
        email: email.trim().toLowerCase(),
        password,
      });
      setAuth(data.user, data.access_token, data.refresh_token);
      router.replace("/(tabs)");
    } catch (err: any) {
      console.error("Login Error:", err);
      if (err.response) {
        console.error("Server Responded:", err.response.data);
      }
      const msg =
        err?.response?.data?.detail ?? "Could not connect to the server. Please check your internet connection and backend URL.";
      Alert.alert("Login failed", msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={t.bg} />
      <KeyboardAvoidingView
        style={s.root}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={s.inner}>

          {/* ── Brand ── */}
          <View style={s.brand}>
            <Logo />
            <Text style={s.wordmark}>Speny</Text>
            <Text style={s.tagline}>Your AI financial companion</Text>
          </View>

          {/* ── Auth card ── */}
          <View style={s.card}>
            <View style={s.cardHeader}>
              <Text style={s.cardTitle}>Welcome back 👋</Text>
              <Text style={s.cardSub}>Sign in to your account</Text>
            </View>

            {/* Google OAuth */}
            <GoogleBtn />

            {/* Divider */}
            <View style={s.divRow}>
              <View style={s.divLine} />
              <Text style={s.divLabel}>or</Text>
              <View style={s.divLine} />
            </View>

            <View style={s.fields}>
              <Field
                label="EMAIL ADDRESS"
                value={email}
                onChangeText={(v) => {
                  setEmail(v);
                  if (errors.email) setErrors((e) => ({ ...e, email: undefined }));
                }}
                error={errors.email}
                placeholder="you@example.com"
                keyboardType="email-address"
              />
              <Field
                label="PASSWORD"
                value={password}
                onChangeText={(v) => {
                  setPassword(v);
                  if (errors.password)
                    setErrors((e) => ({ ...e, password: undefined }));
                }}
                error={errors.password}
                placeholder="Enter your password"
                secure
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />
            </View>

            {/* Forgot password */}
            <TouchableOpacity
              style={s.forgotRow}
              onPress={() => router.push("/forgot-password" as any)}
            >
              <Text style={s.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            {/* CTA */}
            <TouchableOpacity
              style={[s.btn, loading && s.btnDisabled]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.82}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={s.btnText}>Sign in</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* ── AI badge ── */}
          <View style={s.aiBadge}>
            <View style={s.aiBadgeDot} />
            <Text style={s.aiBadgeText}>
              Powered by multi-agent AI · RAG · LangGraph
            </Text>
          </View>

          {/* ── Footer ── */}
          <View style={s.footer}>
            <Text style={s.footerText}>Don't have an account? </Text>
            <TouchableOpacity onPress={() => router.push("/register")}>
              <Text style={s.footerLink}>Create one</Text>
            </TouchableOpacity>
          </View>

        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  safe:  { flex: 1, backgroundColor: t.bg },
  root:  { flex: 1 },
  inner: { flex: 1, justifyContent: "center", paddingHorizontal: 22, gap: 18 },

  // Brand
  brand: { alignItems: "center", gap: 6 },
  logoWrap: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: t.sage,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
    shadowColor: t.sage,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.32,
    shadowRadius: 14,
    elevation: 8,
    overflow: "hidden",
  },
  logoImg: { width: 44, height: 44 },
  // Fallback logo shapes
  logoRing: {
    position: "absolute",
    width: 28, height: 28, borderRadius: 14,
    borderWidth: 2.5, borderColor: "rgba(255,255,255,0.9)",
  },
  logoBar: {
    position: "absolute",
    height: 2.5, borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.9)",
  },
  wordmark: { fontSize: 24, fontWeight: "800", color: t.ink, letterSpacing: -0.5 },
  tagline:  { fontSize: 12, color: t.ink3 },

  // Card
  card: {
    backgroundColor: t.surf,
    borderRadius: 16, borderWidth: 0.5, borderColor: t.border,
    padding: 20, gap: 14,
    shadowColor: t.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06, shadowRadius: 12, elevation: 3,
  },
  cardHeader: { gap: 3 },
  cardTitle:  { fontSize: 18, fontWeight: "700", color: t.ink, letterSpacing: -0.3 },
  cardSub:    { fontSize: 12, color: t.ink3 },

  // Google
  googleBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 9, height: 46,
    backgroundColor: t.surf2,
    borderWidth: 0.5, borderColor: t.border2,
    borderRadius: 10,
  },
  gMark: {
    width: 22, height: 22, borderRadius: 4,
    backgroundColor: "#4285F4",
    alignItems: "center", justifyContent: "center",
  },
  gText:         { fontSize: 12, fontWeight: "800", color: "#fff" },
  googleBtnText: { fontSize: 13, fontWeight: "600", color: t.ink2 },

  // Divider
  divRow:  { flexDirection: "row", alignItems: "center", gap: 10 },
  divLine: { flex: 1, height: 0.5, backgroundColor: t.border },
  divLabel:{ fontSize: 10, color: t.ink4, fontWeight: "600" },

  // Fields
  fields:    { gap: 11 },
  fieldGroup:{ gap: 5 },
  label: {
    fontSize: 9, fontWeight: "700", color: t.ink3,
    letterSpacing: 0.9, textTransform: "uppercase",
  },
  input: {
    height: 46, borderWidth: 0.5, borderColor: t.border,
    borderRadius: 10, paddingHorizontal: 13,
    fontSize: 13, color: t.ink, backgroundColor: t.surf2,
  },
  inputFocused: { borderColor: t.sage, backgroundColor: t.sageFaint },
  inputError:   { borderColor: t.coral, backgroundColor: t.coralFaint },
  errorText:    { fontSize: 10, color: t.coral, fontWeight: "500" },

  // Forgot
  forgotRow:  { alignSelf: "flex-end", marginTop: -4 },
  forgotText: { fontSize: 11, color: t.sage, fontWeight: "600" },

  // CTA
  btn: {
    height: 50, backgroundColor: t.sage,
    borderRadius: 999, alignItems: "center", justifyContent: "center",
    shadowColor: t.sage, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28, shadowRadius: 10, elevation: 5,
  },
  btnDisabled: { opacity: 0.55 },
  btnText:     { fontSize: 14, fontWeight: "700", color: "#fff", letterSpacing: 0.1 },

  // AI badge
  aiBadge: {
    flexDirection: "row", alignItems: "center",
    justifyContent: "center", gap: 6,
  },
  aiBadgeDot: {
    width: 5, height: 5, borderRadius: 3, backgroundColor: t.sage,
  },
  aiBadgeText: { fontSize: 9, color: t.ink4, fontWeight: "600", letterSpacing: 0.3 },

  // Footer
  footer:    { flexDirection: "row", justifyContent: "center" },
  footerText:{ fontSize: 13, color: t.ink3 },
  footerLink:{ fontSize: 13, fontWeight: "700", color: t.sage },
});