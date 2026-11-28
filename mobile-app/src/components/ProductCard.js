import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius } from "../theme";
import { formatRupiah } from "../utils/format";
import ProductImage from "./ProductImage";

// Kartu produk di katalog (2 kolom)
export default function ProductCard({ product, onPress }) {
  const soldOut = product.stock === 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${product.name}, ${formatRupiah(product.price)}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View>
        <ProductImage product={product} style={styles.image} />
        {soldOut ? (
          <View style={styles.soldOut}>
            <Text style={styles.soldOutText}>Stok habis</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.body}>
        <Text style={styles.category}>{product.category}</Text>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>
        <Text style={styles.price}>{formatRupiah(product.price)}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  pressed: { opacity: 0.8 },
  image: { width: "100%", aspectRatio: 1 },
  soldOut: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: colors.ink,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  soldOutText: { color: colors.ivory, fontSize: 11, fontWeight: "700" },
  body: { padding: 12, gap: 4 },
  category: { fontSize: 11, color: colors.muted, fontWeight: "600" },
  name: { fontSize: 14, fontWeight: "700", color: colors.ink, minHeight: 36 },
  price: { fontSize: 14, fontWeight: "800", color: colors.forest },
});
