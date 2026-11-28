import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { colors, radius } from "../theme";
import Button from "./Button";

// Layar penuh berisi spinner, dipakai selama data pertama kali dimuat
export function LoadingView({ text = "Memuat..." }) {
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={colors.coral} />
      <Text style={styles.muted}>{text}</Text>
    </View>
  );
}

// Kotak pesan error dari server, dengan tombol "Coba lagi" jika onRetry diisi
export function ErrorBox({ message, onRetry }) {
  if (!message) return null;
  return (
    <View style={styles.errorBox} accessibilityRole="alert">
      <View style={styles.errorRow}>
        <Ionicons name="alert-circle-outline" size={18} color={colors.errorText} />
        <Text style={styles.errorText}>{message}</Text>
      </View>
      {onRetry ? <Button title="Coba lagi" variant="secondary" onPress={onRetry} style={styles.retry} /> : null}
    </View>
  );
}

export function EmptyState({ icon = "cube-outline", title, text }) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={40} color={colors.muted} />
      <Text style={styles.emptyTitle}>{title}</Text>
      {text ? <Text style={styles.muted}>{text}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12, backgroundColor: colors.ivory },
  muted: { color: colors.muted, fontSize: 14, textAlign: "center" },
  errorBox: { backgroundColor: colors.errorBg, borderRadius: radius.input, padding: 14, marginBottom: 14 },
  errorRow: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  errorText: { color: colors.errorText, fontSize: 14, flex: 1 },
  retry: { marginTop: 10, minHeight: 40 },
  empty: { alignItems: "center", paddingVertical: 48, paddingHorizontal: 24, gap: 8 },
  emptyTitle: { fontSize: 16, fontWeight: "700", color: colors.ink, textAlign: "center" },
});
