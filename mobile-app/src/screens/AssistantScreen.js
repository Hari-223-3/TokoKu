import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { api } from "../api/client";
import Chip from "../components/Chip";
import { ErrorBox } from "../components/Feedback";
import KeyboardAvoider from "../components/KeyboardAvoider";
import ProductImage from "../components/ProductImage";
import { ASSISTANT_EXAMPLES } from "../constants";
import { colors, radius } from "../theme";
import { formatRupiah } from "../utils/format";

const MAX_LENGTH = 300; // sama dengan batas di backend/routes/ai.js

// Asisten belanja AI: client menulis kebutuhannya, backend meminta model AI (lewat OpenRouter) memilih produk dari katalog
export default function AssistantScreen({ navigation }) {
  const [query, setQuery] = useState("");
  const [result, setResult] = useState(null); // { question, reply, recommendations }
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function ask(text) {
    const question = text.trim();
    if (!question || loading) return;
    setQuery(question);
    setLoading(true);
    setError("");
    try {
      const data = await api("/ai/recommend", { method: "POST", body: { query: question } });
      setResult({ question, ...data });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    // KeyboardAvoider: kolom tulis di bawah ikut naik di atas keyboard (iOS & Android)
    <KeyboardAvoider style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.intro}>
          <Ionicons name="sparkles" size={22} color={colors.coral} />
          <Text style={styles.introText}>
            Ceritakan acara, gaya, atau budget-mu. Asisten AI akan memilihkan produk TokoKu yang cocok.
          </Text>
        </View>

        {!result && !loading ? (
          <View style={styles.examples}>
            <Text style={styles.label}>Contoh permintaan</Text>
            {ASSISTANT_EXAMPLES.map((example) => (
              <Chip key={example} label={example} onPress={() => ask(example)} />
            ))}
          </View>
        ) : null}

        <ErrorBox message={error} />

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.coral} />
            <Text style={styles.muted}>Asisten sedang memilih produk...</Text>
          </View>
        ) : null}

        {result && !loading ? (
          <View>
            <Text style={styles.question}>“{result.question}”</Text>
            <View style={styles.reply}>
              <Text style={styles.replyText}>{result.reply}</Text>
            </View>
            {result.recommendations.map(({ product, reason }) => (
              <Pressable
                key={product.id}
                accessibilityRole="button"
                accessibilityLabel={`${product.name}, ${formatRupiah(product.price)}`}
                onPress={() => navigation.navigate("ProductDetail", { product })}
                style={({ pressed }) => [styles.card, pressed && styles.pressed]}
              >
                <ProductImage product={product} style={styles.thumb} />
                <View style={styles.cardBody}>
                  <Text style={styles.name} numberOfLines={2}>
                    {product.name}
                  </Text>
                  <Text style={styles.price}>{formatRupiah(product.price)}</Text>
                  <Text style={styles.reason}>{reason}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Pressable>
            ))}
            <Text style={styles.disclaimer}>Saran dibuat oleh AI. Cek kembali detail produk sebelum memesan.</Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.inputBar}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="mis. outfit kondangan, budget 500 ribu"
          placeholderTextColor={colors.muted}
          style={styles.input}
          maxLength={MAX_LENGTH}
          multiline
          accessibilityLabel="Tulis permintaan untuk asisten AI"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kirim"
          onPress={() => ask(query)}
          disabled={loading || !query.trim()}
          style={({ pressed }) => [styles.send, (pressed || loading || !query.trim()) && styles.dimmed]}
        >
          <Ionicons name="send" size={18} color={colors.white} />
        </Pressable>
      </View>
    </KeyboardAvoider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.ivory },
  content: { padding: 16, paddingBottom: 24 },
  intro: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: colors.ivorySoft,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.card,
    padding: 14,
    marginBottom: 16,
  },
  introText: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.inkSoft },
  examples: { gap: 8, alignItems: "flex-start", marginBottom: 16 },
  label: { fontSize: 13, fontWeight: "700", color: colors.inkSoft },
  loading: { alignItems: "center", gap: 8, paddingVertical: 32 },
  muted: { fontSize: 14, color: colors.muted },
  question: { fontSize: 14, color: colors.muted, fontStyle: "italic", marginBottom: 8 },
  reply: { backgroundColor: colors.white, borderRadius: radius.card, padding: 14, marginBottom: 12 },
  replyText: { fontSize: 15, lineHeight: 22, color: colors.ink },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 10,
  },
  pressed: { opacity: 0.8 },
  thumb: { width: 76, height: 76, borderRadius: 12 },
  cardBody: { flex: 1, gap: 2 },
  name: { fontSize: 14, fontWeight: "700", color: colors.ink },
  price: { fontSize: 14, fontWeight: "800", color: colors.forest },
  reason: { fontSize: 13, lineHeight: 18, color: colors.inkSoft },
  disclaimer: { fontSize: 12, color: colors.muted, textAlign: "center", marginTop: 4 },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    padding: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.ivorySoft,
  },
  input: {
    flex: 1,
    maxHeight: 100,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.input,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.ink,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.coral,
    alignItems: "center",
    justifyContent: "center",
  },
  dimmed: { opacity: 0.5 },
});
