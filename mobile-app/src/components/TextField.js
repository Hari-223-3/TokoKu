import { StyleSheet, Text, TextInput, View } from "react-native";
import { colors, radius } from "../theme";

// Input dengan label dan pesan error di bawahnya. Prop lain diteruskan ke TextInput.
export default function TextField({ label, error, multiline, style, ...inputProps }) {
  return (
    <View style={[styles.field, style]}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        multiline={multiline}
        style={[styles.input, multiline && styles.multiline, error && styles.inputError]}
        {...inputProps}
      />
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: "700", color: colors.inkSoft, marginBottom: 6 },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.ink,
  },
  multiline: { minHeight: 88, textAlignVertical: "top" },
  inputError: { borderColor: colors.errorText },
  error: { color: colors.errorText, fontSize: 12, marginTop: 4 },
});
