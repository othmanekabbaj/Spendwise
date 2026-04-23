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
  ScrollView,
  SafeAreaView,
  StatusBar,
  Image,
  Modal,
  FlatList,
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
  amber:      "#B5621E",
  amberFaint: "rgba(181,98,30,0.09)",
  border:     "#E7E5E0",
  border2:    "#D4D0CA",
};

// ─── Supported currencies ─────────────────────────────────────────────────────
const CURRENCIES = [
  { code: "USD", symbol: "$",  name: "US Dollar" },
  { code: "EUR", symbol: "€",  name: "Euro" },
  { code: "GBP", symbol: "£",  name: "British Pound" },
  { code: "MAD", symbol: "د.م", name: "Moroccan Dirham" },
  { code: "DZD", symbol: "دج", name: "Algerian Dinar" },
  { code: "TND", symbol: "DT", name: "Tunisian Dinar" },
  { code: "SAR", symbol: "﷼",  name: "Saudi Riyal" },
  { code: "AED", symbol: "د.إ", name: "UAE Dirham" },
  { code: "EGP", symbol: "E£", name: "Egyptian Pound" },
  { code: "CAD", symbol: "C$", name: "Canadian Dollar" },
  { code: "CHF", symbol: "Fr", name: "Swiss Franc" },
  { code: "JPY", symbol: "¥",  name: "Japanese Yen" },
  { code: "CNY", symbol: "¥",  name: "Chinese Yuan" },
  { code: "INR", symbol: "₹",  name: "Indian Rupee" },
  { code: "BRL", symbol: "R$", name: "Brazilian Real" },
];

// ─── Logo — tries the real asset, falls back to View mark ────────────────────
function Logo({ size = 64 }: { size?: number }) {
  const [failed, setFailed] = useState(false);
  const br = Math.round(size * 0.28);
  const imgSize = Math.round(size * 0.66);

  return (
    <View
      style={[
        s.logoWrap,
        { width: size, height: size, borderRadius: br },
      ]}
    >
      {!failed ? (
        <Image
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          source={require("@/assets/images/logo.png")}
          style={{ width: imgSize, height: imgSize }}
          resizeMode="contain"
          onError={() => setFailed(true)}
        />
      ) : (
        /* Fallback: coin / wallet mark */
        <>
          <View style={[s.fbRing, {
            width: size * 0.44, height: size * 0.44,
            borderRadius: size * 0.22,
          }]} />
          <View style={[s.fbBar, { width: size * 0.28, top: size * 0.36 }]} />
          <View style={[s.fbBar, { width: size * 0.20, top: size * 0.47 }]} />
        </>
      )}
    </View>
  );
}

// ─── Input field atom ─────────────────────────────────────────────────────────
function Field({
  label, value, onChangeText, error, placeholder,
  secure, keyboardType, returnKeyType, onSubmitEditing, autoCapitalize,
}: {
  label: string; value: string; onChangeText: (v: string) => void;
  error?: string; placeholder?: string; secure?: boolean;
  keyboardType?: any; returnKeyType?: any; onSubmitEditing?: () => void;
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

// ─── Section divider ─────────────────────────────────────────────────────────
function Divider({ label }: { label: string }) {
  return (
    <View style={s.dividerRow}>
      <View style={s.dividerLine} />
      <Text style={s.dividerLabel}>{label}</Text>
      <View style={s.dividerLine} />
    </View>
  );
}

// ─── Currency picker ─────────────────────────────────────────────────────────
function CurrencyPicker({
  value,
  onSelect,
  error,
}: {
  value: string;
  onSelect: (code: string) => void;
  error?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = CURRENCIES.find((c) => c.code === value);

  return (
    <View style={s.fieldGroup}>
      <Text style={s.label}>CURRENCY</Text>

      <TouchableOpacity
        style={[s.pickerBtn, !!error && s.inputError]}
        onPress={() => setOpen(true)}
        activeOpacity={0.75}
      >
        {selected ? (
          <View style={s.pickerSelected}>
            <View style={s.pickerSymbolBadge}>
              <Text style={s.pickerSymbol}>{selected.symbol}</Text>
            </View>
            <View>
              <Text style={s.pickerCode}>{selected.code}</Text>
              <Text style={s.pickerName}>{selected.name}</Text>
            </View>
          </View>
        ) : (
          <Text style={s.pickerPlaceholder}>Select your currency…</Text>
        )}
        <Text style={s.pickerChevron}>›</Text>
      </TouchableOpacity>

      {error ? <Text style={s.errorText}>{error}</Text> : null}

      {/* Modal sheet */}
      <Modal visible={open} animationType="slide" transparent>
        <View style={s.modalOverlay}>
          <View style={s.modalSheet}>
            <View style={s.modalHandle} />
            <Text style={s.modalTitle}>Select Currency</Text>

            <FlatList
              data={CURRENCIES}
              keyExtractor={(item) => item.code}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => {
                const active = item.code === value;
                return (
                  <TouchableOpacity
                    style={[s.currencyRow, active && s.currencyRowActive]}
                    onPress={() => {
                      onSelect(item.code);
                      setOpen(false);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={[s.currencySymbolBadge, active && s.currencySymbolBadgeActive]}>
                      <Text style={[s.currencySymbol, active && s.currencySymbolActive]}>
                        {item.symbol}
                      </Text>
                    </View>
                    <View style={s.currencyInfo}>
                      <Text style={[s.currencyCode, active && s.currencyCodeActive]}>
                        {item.code}
                      </Text>
                      <Text style={s.currencyFullName}>{item.name}</Text>
                    </View>
                    {active && <View style={s.currencyCheck} />}
                  </TouchableOpacity>
                );
              }}
            />

            <TouchableOpacity style={s.modalClose} onPress={() => setOpen(false)}>
              <Text style={s.modalCloseText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function RegisterScreen() {
  const { setAuth } = useAuthStore();

  const [firstName,       setFirstName]       = useState("");
  const [lastName,        setLastName]        = useState("");
  const [city,            setCity]            = useState("");
  const [country,         setCountry]         = useState("");
  const [email,           setEmail]           = useState("");
  const [currency,        setCurrency]        = useState("USD");
  const [password,        setPassword]        = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading,         setLoading]         = useState(false);

  const [errors, setErrors] = useState<{
    firstName?: string;
    lastName?: string;
    city?: string;
    country?: string;
    email?: string;
    currency?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  function validate() {
    const next: typeof errors = {};
    if (!firstName.trim())   next.firstName   = "First name is required.";
    if (!lastName.trim())    next.lastName    = "Last name is required.";
    if (!city.trim())        next.city        = "City is required.";
    if (!country.trim())     next.country     = "Country is required.";
    if (!email.trim())       next.email       = "Email is required.";
    else if (!/\S+@\S+\.\S+/.test(email)) next.email = "Enter a valid email.";
    if (!currency)           next.currency    = "Please select a currency.";
    if (!password)           next.password    = "Password is required.";
    else if (password.length < 8) next.password = "Must be at least 8 characters.";
    if (!confirmPassword)    next.confirmPassword = "Please confirm your password.";
    else if (password !== confirmPassword)
      next.confirmPassword = "Passwords do not match.";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleRegister() {
    if (!validate()) return;
    setLoading(true);
    try {
      const { data } = await authApi.register({
        email: email.trim().toLowerCase(),
        password,
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        city: city.trim(),
        country: country.trim(),
        currency,
      });
      setAuth(data.user, data.access_token, data.refresh_token);
      // Navigate to the 3-step onboarding (budget → goal)
      router.replace("/onboarding" as any);
    } catch (err: any) {
      console.error("Registration Error:", err);
      if (err.response) {
        console.error("Server Responded:", err.response.data);
      }
      const msg =
        err?.response?.data?.detail ?? "Could not connect to the server. Please check your internet connection and backend URL.";
      Alert.alert("Registration failed", msg);
    } finally {
      setLoading(false);
    }
  }

  const isReady = !!(firstName && lastName && city && country && email && currency && password && confirmPassword);

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar barStyle="dark-content" backgroundColor={t.bg} />
      <KeyboardAvoidingView
        style={s.root}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={s.inner}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >

          {/* ── Brand ── */}
          <View style={s.brand}>
            <Logo size={64} />
            <Text style={s.wordmark}>Speny</Text>
            <Text style={s.tagline}>Smart spending starts here</Text>
          </View>

          {/* ── Card ── */}
          <View style={s.card}>

            <View style={s.cardHeader}>
              <Text style={s.cardTitle}>Create your account</Text>
              <Text style={s.cardSub}>Fill in your details to get started</Text>
            </View>

            <View style={s.fields}>

              {/* ── Personal info ── */}
              <View style={{ flexDirection: "row", gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Field
                    label="FIRST NAME"
                    value={firstName}
                    autoCapitalize="words"
                    onChangeText={(v) => {
                      setFirstName(v);
                      if (errors.firstName)
                        setErrors((e) => ({ ...e, firstName: undefined }));
                    }}
                    error={errors.firstName}
                    placeholder="Jane"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Field
                    label="LAST NAME"
                    value={lastName}
                    autoCapitalize="words"
                    onChangeText={(v) => {
                      setLastName(v);
                      if (errors.lastName)
                        setErrors((e) => ({ ...e, lastName: undefined }));
                    }}
                    error={errors.lastName}
                    placeholder="Smith"
                  />
                </View>
              </View>

              <View style={{ flexDirection: "row", gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Field
                    label="CITY"
                    value={city}
                    autoCapitalize="words"
                    onChangeText={(v) => {
                      setCity(v);
                      if (errors.city)
                        setErrors((e) => ({ ...e, city: undefined }));
                    }}
                    error={errors.city}
                    placeholder="Casablanca"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Field
                    label="COUNTRY"
                    value={country}
                    autoCapitalize="words"
                    onChangeText={(v) => {
                      setCountry(v);
                      if (errors.country)
                        setErrors((e) => ({ ...e, country: undefined }));
                    }}
                    error={errors.country}
                    placeholder="Morocco"
                  />
                </View>
              </View>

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

              {/* ── Currency — collected at registration so all amounts display correctly ── */}
              <CurrencyPicker
                value={currency}
                onSelect={(code) => {
                  setCurrency(code);
                  if (errors.currency)
                    setErrors((e) => ({ ...e, currency: undefined }));
                }}
                error={errors.currency}
              />

              <Divider label="SECURE YOUR ACCOUNT" />

              <Field
                label="PASSWORD"
                value={password}
                onChangeText={(v) => {
                  setPassword(v);
                  if (errors.password)
                    setErrors((e) => ({ ...e, password: undefined }));
                }}
                error={errors.password}
                placeholder="Minimum 8 characters"
                secure
              />

              <Field
                label="CONFIRM PASSWORD"
                value={confirmPassword}
                onChangeText={(v) => {
                  setConfirmPassword(v);
                  if (errors.confirmPassword)
                    setErrors((e) => ({ ...e, confirmPassword: undefined }));
                }}
                error={errors.confirmPassword}
                placeholder="Repeat your password"
                secure
                returnKeyType="done"
                onSubmitEditing={handleRegister}
              />
            </View>


            {/* CTA */}
            <TouchableOpacity
              style={[s.btn, (!isReady || loading) && s.btnDisabled]}
              onPress={handleRegister}
              disabled={!isReady || loading}
              activeOpacity={0.82}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={s.btnText}>Create account →</Text>
              )}
            </TouchableOpacity>

            {/* Terms */}
            <Text style={s.termsText}>
              By continuing you agree to our{" "}
              <Text style={s.termsLink}>Terms of Service</Text>
              {" "}and{" "}
              <Text style={s.termsLink}>Privacy Policy</Text>.
            </Text>
          </View>

          {/* ── Footer ── */}
          <View style={s.footer}>
            <Text style={s.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.back()}>
              <Text style={s.footerLink}>Sign in</Text>
            </TouchableOpacity>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  safe:  { flex: 1, backgroundColor: t.bg },
  root:  { flex: 1 },
  inner: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 22,
    paddingVertical: 32,
    gap: 18,
  },

  // Brand
  brand: { alignItems: "center", gap: 6 },
  logoWrap: {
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
  // Fallback logo
  fbRing: {
    position: "absolute",
    borderWidth: 2.5,
    borderColor: "rgba(255,255,255,0.9)",
  },
  fbBar: {
    position: "absolute",
    height: 2.5,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.9)",
  },
  wordmark: { fontSize: 24, fontWeight: "800", color: t.ink, letterSpacing: -0.5 },
  tagline:  { fontSize: 12, color: t.ink3 },

  // Card
  card: {
    backgroundColor: t.surf,
    borderRadius: 16,
    borderWidth: 0.5,
    borderColor: t.border,
    padding: 20,
    gap: 14,
    shadowColor: t.ink,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  cardHeader: { gap: 3 },
  cardTitle:  { fontSize: 18, fontWeight: "700", color: t.ink, letterSpacing: -0.3 },
  cardSub:    { fontSize: 12, color: t.ink3 },

  // Step indicator
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingBottom: 2,
  },
  stepActive: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: t.sage,
    alignItems: "center", justifyContent: "center",
  },
  stepActiveText: { fontSize: 10, fontWeight: "800", color: "#fff" },
  stepLine: { flex: 1, height: 1.5, backgroundColor: t.border },
  stepDot: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: t.surf3,
    alignItems: "center", justifyContent: "center",
  },
  stepDotText: { fontSize: 10, fontWeight: "700", color: t.ink4 },
  stepLabel: {
    fontSize: 9, color: t.ink4, fontWeight: "600",
    letterSpacing: 0.3, marginLeft: 4,
  },

  // Fields
  fields:    { gap: 12 },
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

  // Divider
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  dividerLine:  { flex: 1, height: 0.5, backgroundColor: t.border },
  dividerLabel: {
    fontSize: 9, fontWeight: "700", color: t.ink4,
    letterSpacing: 0.9, textTransform: "uppercase",
  },

  // Currency picker trigger
  pickerBtn: {
    height: 46, borderWidth: 0.5, borderColor: t.border,
    borderRadius: 10, paddingHorizontal: 13,
    backgroundColor: t.surf2,
    flexDirection: "row", alignItems: "center",
    justifyContent: "space-between",
  },
  pickerSelected: { flexDirection: "row", alignItems: "center", gap: 9, flex: 1 },
  pickerSymbolBadge: {
    width: 28, height: 28, borderRadius: 8,
    backgroundColor: t.sageFaint,
    borderWidth: 0.5, borderColor: "rgba(74,124,89,0.2)",
    alignItems: "center", justifyContent: "center",
  },
  pickerSymbol:    { fontSize: 12, fontWeight: "700", color: t.sage },
  pickerCode:      { fontSize: 13, fontWeight: "700", color: t.ink },
  pickerName:      { fontSize: 10, color: t.ink4 },
  pickerPlaceholder:{ fontSize: 13, color: t.ink4, flex: 1 },
  pickerChevron:   { fontSize: 18, color: t.ink4, fontWeight: "300" },

  // Currency modal
  modalOverlay: {
    flex: 1, backgroundColor: "rgba(28,25,23,0.5)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: t.surf,
    borderTopLeftRadius: 24, borderTopRightRadius: 24,
    paddingBottom: 34,
    maxHeight: "75%",
  },
  modalHandle: {
    width: 36, height: 4, borderRadius: 999,
    backgroundColor: t.border2,
    alignSelf: "center", marginTop: 10, marginBottom: 8,
  },
  modalTitle: {
    fontSize: 15, fontWeight: "700", color: t.ink,
    paddingHorizontal: 20, paddingBottom: 10,
  },
  currencyRow: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 20, paddingVertical: 11,
    gap: 11,
    borderBottomWidth: 0.5, borderBottomColor: t.border,
  },
  currencyRowActive: { backgroundColor: t.sageFaint },
  currencySymbolBadge: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: t.surf2,
    borderWidth: 0.5, borderColor: t.border,
    alignItems: "center", justifyContent: "center",
  },
  currencySymbolBadgeActive: {
    backgroundColor: t.sageFaint,
    borderColor: "rgba(74,124,89,0.3)",
  },
  currencySymbol:       { fontSize: 14, fontWeight: "700", color: t.ink3 },
  currencySymbolActive: { color: t.sage },
  currencyInfo:         { flex: 1 },
  currencyCode:         { fontSize: 13, fontWeight: "700", color: t.ink },
  currencyCodeActive:   { color: t.sage },
  currencyFullName:     { fontSize: 11, color: t.ink4, marginTop: 1 },
  currencyCheck: {
    width: 9, height: 9, borderRadius: 5,
    backgroundColor: t.sage,
  },
  modalClose: {
    marginTop: 6, marginHorizontal: 20,
    height: 44, borderRadius: 999,
    backgroundColor: t.surf2,
    borderWidth: 0.5, borderColor: t.border,
    alignItems: "center", justifyContent: "center",
  },
  modalCloseText: { fontSize: 13, fontWeight: "600", color: t.ink3 },

  // Hint
  hintRow: {
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: t.sageFaint,
    borderRadius: 9, padding: 10,
    borderWidth: 0.5, borderColor: "rgba(74,124,89,0.2)",
    borderLeftWidth: 2.5, borderLeftColor: t.sage,
  },
  hintDot:  { width: 5, height: 5, borderRadius: 3, backgroundColor: t.sage },
  hintText: { fontSize: 11, color: t.sage, fontWeight: "500", flex: 1, lineHeight: 16 },

  // CTA
  btn: {
    height: 50, backgroundColor: t.sage,
    borderRadius: 999, alignItems: "center", justifyContent: "center",
    shadowColor: t.sage, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28, shadowRadius: 10, elevation: 5,
  },
  btnDisabled: { opacity: 0.45 },
  btnText:     { fontSize: 14, fontWeight: "700", color: "#fff", letterSpacing: 0.1 },

  // Terms
  termsText: { fontSize: 10, color: t.ink4, textAlign: "center", lineHeight: 16 },
  termsLink: { color: t.sage, fontWeight: "600" },

  // Footer
  footer:    { flexDirection: "row", justifyContent: "center" },
  footerText:{ fontSize: 13, color: t.ink3 },
  footerLink:{ fontSize: 13, fontWeight: "700", color: t.sage },
});