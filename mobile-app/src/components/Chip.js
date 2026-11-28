import { Pressable, StyleSheet, Text } from "react-native";
import { colors, radius } from "../theme";

// Tombol pilihan berbentuk pil (filter kategori, kurir, contoh pertanyaan AI)
export default function Chip({ label, selected = false, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.selected, pressed && styles.pressed]}
    >
      <Text style={[styles.text, selected && styles.selectedText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  selected: { backgroundColor: colors.ink, borderColor: colors.ink },
  pressed: { opacity: 0.7 },
  text: { fontSize: 13, fontWeight: "600", color: colors.inkSoft },
  selectedText: { color: colors.ivory },
});
