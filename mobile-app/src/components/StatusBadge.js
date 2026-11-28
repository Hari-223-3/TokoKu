import { StyleSheet, Text, View } from "react-native";
import { STATUS_COLORS } from "../constants";
import { colors, radius } from "../theme";

export default function StatusBadge({ status }) {
  const color = STATUS_COLORS[status] ?? { background: colors.ivoryAlt, text: colors.muted };
  return (
    <View style={[styles.badge, { backgroundColor: color.background }]}>
      <Text style={[styles.text, { color: color.text }]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, alignSelf: "flex-start" },
  text: { fontSize: 11, fontWeight: "700" },
});
