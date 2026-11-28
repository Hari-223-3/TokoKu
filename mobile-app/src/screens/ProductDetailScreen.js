import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../api/client";
import Button from "../components/Button";
import { ErrorBox } from "../components/Feedback";
import ProductImage from "../components/ProductImage";
import { colors, radius } from "../theme";
import { formatRupiah } from "../utils/format";

// route.params.product: data dari katalog, langsung ditampilkan lalu diperbarui dari server (stok terbaru)
export default function ProductDetailScreen({ navigation, route }) {
  const [product, setProduct] = useState(route.params.product);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/products/${route.params.product.id}`)
      .then(setProduct)
      .catch((err) => setError(err.message));
  }, [route.params.product.id]);

  const available = product.isActive && product.stock > 0;

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <ProductImage product={product} style={styles.image} />
        <View style={styles.body}>
          <Text style={styles.category}>{product.category}</Text>
          <Text style={styles.name}>{product.name}</Text>
          <Text style={styles.price}>{formatRupiah(product.price)}</Text>

          <ErrorBox message={error} />

          <View style={styles.facts}>
            <View style={styles.fact}>
              <Ionicons name="cube-outline" size={18} color={colors.forest} />
              <Text style={styles.factText}>{product.stock > 0 ? `Stok ${product.stock}` : "Stok habis"}</Text>
            </View>
            <View style={styles.fact}>
              <Ionicons name="time-outline" size={18} color={colors.forest} />
              <Text style={styles.factText}>Tiba ± {product.estimatedDays} hari</Text>
            </View>
          </View>

          {product.description ? <Text style={styles.description}>{product.description}</Text> : null}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          title={available ? "Pesan Sekarang" : "Stok habis"}
          disabled={!available}
          onPress={() => navigation.navigate("OrderForm", { product })}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.ivory },
  content: { paddingBottom: 24 },
  image: { width: "100%", aspectRatio: 1 },
  body: { padding: 20, gap: 6 },
  category: { fontSize: 13, color: colors.muted, fontWeight: "600" },
  name: { fontSize: 22, fontWeight: "800", color: colors.ink },
  price: { fontSize: 20, fontWeight: "800", color: colors.forest, marginBottom: 12 },
  facts: { flexDirection: "row", gap: 10, marginBottom: 12 },
  fact: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  factText: { fontSize: 13, color: colors.inkSoft, fontWeight: "600" },
  description: { fontSize: 15, lineHeight: 22, color: colors.inkSoft },
  footer: { padding: 16, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.ivorySoft },
});
