import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import Button from "../components/Button";
import { API_URL } from "../config";
import { useAuth } from "../context/AuthContext";
import { colors, radius } from "../theme";

// "Budi Santoso" -> "BS"
function initials(name) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

export default function AccountScreen() {
  const { user, logout } = useAuth();

  function confirmLogout() {
    Alert.alert("Keluar", "Keluar dari akun ini?", [
      { text: "Batal", style: "cancel" },
      { text: "Keluar", style: "destructive", onPress: logout },
    ]);
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.profile}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials(user.name)}</Text>
        </View>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.muted}>@{user.username} · Akun pembeli</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Terhubung ke server</Text>
        <Text style={styles.value} selectable>
          {API_URL}
        </Text>
      </View>

      <Button title="Keluar" variant="secondary" onPress={confirmLogout} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.ivory },
  content: { padding: 16, gap: 16 },
  profile: { alignItems: "center", paddingVertical: 24, gap: 4 },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.forest,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  avatarText: { color: colors.ivory, fontSize: 24, fontWeight: "800" },
  name: { fontSize: 20, fontWeight: "800", color: colors.ink },
  muted: { fontSize: 14, color: colors.muted },
  card: { backgroundColor: colors.white, borderRadius: radius.card, borderWidth: 1, borderColor: colors.border, padding: 14, gap: 4 },
  label: { fontSize: 12, fontWeight: "700", color: colors.muted },
  value: { fontSize: 14, color: colors.inkSoft },
});
