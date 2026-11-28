import { useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import KeyboardAvoider from "../components/KeyboardAvoider";
import { SafeAreaView } from "react-native-safe-area-context";
import Button from "../components/Button";
import { ErrorBox } from "../components/Feedback";
import TextField from "../components/TextField";
import { useAuth } from "../context/AuthContext";
import { colors } from "../theme";

// Aturan sama dengan web-admin/src/pages/LoginPage.jsx dan backend/routes/auth.js
function validate({ name, username, password }, isRegister) {
  const errors = {};
  if (isRegister && !name.trim()) errors.name = "Nama wajib diisi";
  if (!username.trim()) errors.username = "Username wajib diisi";
  else if (isRegister && username.trim().length < 3) errors.username = "Username minimal 3 karakter";
  else if (isRegister && !/^[a-zA-Z0-9_.]+$/.test(username.trim())) {
    errors.username = "Hanya huruf, angka, titik, dan garis bawah";
  }
  if (!password) errors.password = "Password wajib diisi";
  else if (isRegister && password.length < 6) errors.password = "Password minimal 6 karakter";
  return errors;
}

// Dipakai untuk dua layar: "Login" dan "Register" (route.params.mode === "register")
export default function LoginScreen({ navigation, route }) {
  const isRegister = route.params?.mode === "register";
  const { login, register, notice } = useAuth();
  const [values, setValues] = useState({ name: "", username: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const setField = (field) => (text) => setValues((v) => ({ ...v, [field]: text }));

  async function handleSubmit() {
    const errors = validate(values, isRegister);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    setError("");
    try {
      if (isRegister) {
        await register({ name: values.name.trim(), username: values.username.trim(), password: values.password });
      } else {
        await login(values.username, values.password);
      }
      // berhasil -> navigator otomatis pindah ke halaman utama karena user sudah terisi
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={isRegister ? ["bottom"] : ["top", "bottom"]}>
      <KeyboardAvoider>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {!isRegister ? (
            <View style={styles.brand}>
              <Image source={require("../../assets/logo-mark.png")} style={styles.logo} accessibilityIgnoresInvertColors />
              <Text style={styles.wordmark}>TokoKu</Text>
              <Text style={styles.tagline}>Fashion pilihan, pesan dari genggaman.</Text>
            </View>
          ) : null}

          <Text style={styles.title}>{isRegister ? "Buat akun baru" : "Masuk"}</Text>
          <Text style={styles.subtitle}>
            {isRegister ? "Daftar untuk mulai memesan produk TokoKu." : "Masuk dengan akun pembeli TokoKu."}
          </Text>

          <ErrorBox message={error || (isRegister ? "" : notice)} />

          {isRegister ? (
            <TextField
              label="Nama lengkap"
              value={values.name}
              onChangeText={setField("name")}
              error={fieldErrors.name}
              autoComplete="name"
              placeholder="mis. Budi Santoso"
            />
          ) : null}
          <TextField
            label="Username"
            value={values.username}
            onChangeText={setField("username")}
            error={fieldErrors.username}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="username"
            placeholder="mis. budi"
          />
          <TextField
            label="Password"
            value={values.password}
            onChangeText={setField("password")}
            error={fieldErrors.password}
            secureTextEntry
            autoComplete={isRegister ? "new-password" : "current-password"}
            placeholder={isRegister ? "Minimal 6 karakter" : "Password"}
            onSubmitEditing={handleSubmit}
          />

          <Button title={isRegister ? "Daftar" : "Masuk"} onPress={handleSubmit} loading={loading} style={styles.submit} />

          <Pressable
            accessibilityRole="link"
            onPress={() => (isRegister ? navigation.goBack() : navigation.navigate("Register"))}
            style={styles.switch}
          >
            <Text style={styles.switchText}>
              {isRegister ? "Sudah punya akun? " : "Belum punya akun? "}
              <Text style={styles.switchLink}>{isRegister ? "Masuk" : "Daftar"}</Text>
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoider>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.ivory },
  content: { padding: 24, paddingTop: 32, flexGrow: 1 },
  brand: { alignItems: "center", marginBottom: 32 },
  logo: { width: 72, height: 72, borderRadius: 18 },
  wordmark: { fontSize: 32, fontWeight: "800", color: colors.ink, marginTop: 10, letterSpacing: -0.5 },
  tagline: { fontSize: 14, color: colors.muted, marginTop: 4 },
  title: { fontSize: 24, fontWeight: "800", color: colors.ink },
  subtitle: { fontSize: 14, color: colors.muted, marginTop: 4, marginBottom: 20 },
  submit: { marginTop: 6 },
  switch: { marginTop: 20, alignItems: "center", padding: 8 },
  switchText: { fontSize: 14, color: colors.inkSoft },
  switchLink: { color: colors.coral, fontWeight: "700" },
});
