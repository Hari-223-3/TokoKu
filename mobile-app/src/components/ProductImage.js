import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Image, StyleSheet, View } from "react-native";
import { imageUri } from "../config";
import { colors } from "../theme";

// Foto produk; jika tidak ada atau gagal dimuat, tampilkan ikon pengganti
export default function ProductImage({ product, style }) {
  const [broken, setBroken] = useState(false);
  const uri = imageUri(product.imageUrl);

  if (!uri || broken) {
    return (
      <View style={[styles.placeholder, style]}>
        <Ionicons name="image-outline" size={32} color={colors.muted} />
      </View>
    );
  }
  return (
    <Image
      source={{ uri }}
      style={[styles.image, style]}
      resizeMode="cover"
      accessibilityLabel={product.name}
      onError={() => setBroken(true)}
    />
  );
}

const styles = StyleSheet.create({
  image: { backgroundColor: colors.white },
  placeholder: { backgroundColor: colors.ivoryAlt, alignItems: "center", justifyContent: "center" },
});
