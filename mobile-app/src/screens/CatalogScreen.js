import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { api } from "../api/client";
import Chip from "../components/Chip";
import { EmptyState, ErrorBox, LoadingView } from "../components/Feedback";
import ProductCard from "../components/ProductCard";
import { CATEGORIES } from "../constants";
import { colors, radius } from "../theme";

export default function CatalogScreen({ navigation }) {
  const [products, setProducts] = useState(null); // null = belum pernah dimuat
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");

  const load = useCallback(async () => {
    try {
      setProducts(await api("/products"));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // Dimuat ulang setiap kali layar dibuka lagi, supaya stok selalu terbaru (mis. setelah memesan)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (products === null && !error) return <LoadingView text="Memuat katalog..." />;

  const keyword = query.trim().toLowerCase();
  const visible = (products ?? []).filter(
    (p) => (!category || p.category === category) && (!keyword || p.name.toLowerCase().includes(keyword))
  );
  // jumlah ganjil -> tambah sel kosong agar kartu terakhir tidak melebar selebar layar
  const cells = visible.length % 2 ? [...visible, { id: "spacer", spacer: true }] : visible;

  const header = (
    <View>
      <View style={styles.search}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Cari produk..."
          placeholderTextColor={colors.muted}
          style={styles.searchInput}
          accessibilityLabel="Cari produk"
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        <Chip label="Semua" selected={!category} onPress={() => setCategory("")} />
        {CATEGORIES.map((c) => (
          <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
        ))}
      </ScrollView>
      <ErrorBox message={error} onRetry={products === null ? load : undefined} />
    </View>
  );

  return (
    <FlatList
      data={cells}
      keyExtractor={(p) => String(p.id)}
      numColumns={2}
      ListHeaderComponent={header}
      ListEmptyComponent={
        products ? <EmptyState icon="search" title="Produk tidak ditemukan" text="Coba kata kunci atau kategori lain." /> : null
      }
      renderItem={({ item }) =>
        item.spacer ? (
          <View style={styles.spacer} />
        ) : (
          <ProductCard product={item} onPress={() => navigation.navigate("ProductDetail", { product: item })} />
        )
      }
      columnWrapperStyle={styles.row}
      contentContainerStyle={styles.list}
      style={styles.screen}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.coral} />}
    />
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.ivory },
  list: { padding: 16, gap: 12 },
  row: { gap: 12 },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
  },
  searchInput: { flex: 1, paddingVertical: 11, fontSize: 15, color: colors.ink },
  chips: { gap: 8, paddingVertical: 14 },
  spacer: { flex: 1 },
});
