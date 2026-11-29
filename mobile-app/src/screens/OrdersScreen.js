import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, Text, View } from "react-native";
import { api } from "../api/client";
import CancelOrderSection, { CancelledBadge } from "../components/CancelOrderSection";
import { EmptyState, ErrorBox, LoadingView } from "../components/Feedback";
import StatusBadge from "../components/StatusBadge";
import { CANCELLED_STATUS, ORDER_STATUSES } from "../constants";
import { colors, radius } from "../theme";
import { formatDate, formatRupiah } from "../utils/format";

// Pesanan milik client yang sedang login (GET /api/orders/mine), terbaru di atas
export default function OrdersScreen() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setOrders(await api("/orders/mine"));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // dimuat ulang setiap kali tab dibuka, agar status yang diubah admin langsung terlihat
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  // Batalkan / ajukan pembatalan. Server mengembalikan pesanan terbaru, jadi cukup ganti kartu itu.
  // Error dilempar lagi supaya pesannya tampil di dialog CancelOrderSection.
  const cancelOrder = useCallback(async (orderId, reason) => {
    const updated = await api(`/orders/${orderId}/cancel`, { method: "PATCH", body: { reason } });
    setOrders((list) => list.map((o) => (o.id === updated.id ? updated : o)));
  }, []);

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  if (orders === null && !error) return <LoadingView text="Memuat pesanan..." />;

  return (
    <FlatList
      data={orders ?? []}
      keyExtractor={(o) => String(o.id)}
      ListHeaderComponent={<ErrorBox message={error} onRetry={orders === null ? load : undefined} />}
      ListEmptyComponent={
        orders ? (
          <EmptyState icon="receipt-outline" title="Belum ada pesanan" text="Pesanan yang kamu buat akan muncul di sini." />
        ) : null
      }
      renderItem={({ item }) => <OrderCard order={item} onCancel={cancelOrder} />}
      contentContainerStyle={styles.list}
      style={styles.screen}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.coral} />}
    />
  );
}

function OrderCard({ order, onCancel }) {
  const cancelled = order.status === CANCELLED_STATUS;
  const step = ORDER_STATUSES.indexOf(order.status);
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.flex}>
          <Text style={styles.number}>{order.orderNumber}</Text>
          <Text style={styles.muted}>Dipesan {formatDate(order.createdAt)}</Text>
        </View>
        {cancelled ? <CancelledBadge /> : <StatusBadge status={order.status} />}
      </View>

      {/* Progres status: Pending -> Dibayar -> Diproses -> Dikirim -> Selesai (disembunyikan jika dibatalkan) */}
      {!cancelled && (
        <View style={styles.progress} accessibilityLabel={`Status ${step + 1} dari ${ORDER_STATUSES.length}: ${order.status}`}>
          {ORDER_STATUSES.map((s, i) => (
            <View key={s} style={[styles.segment, i <= step && styles.segmentDone]} />
          ))}
        </View>
      )}

      {order.items.map((item) => (
        <View key={item.productId} style={styles.itemRow}>
          <Text style={styles.itemName} numberOfLines={1}>
            {item.qty}× {item.productName}
          </Text>
          <Text style={styles.itemPrice}>{formatRupiah(item.priceAtPurchase * item.qty)}</Text>
        </View>
      ))}

      <View style={styles.footer}>
        <Text style={styles.muted}>
          {order.shippingMethod}
          {cancelled ? "" : ` · tiba ${formatDate(order.estimatedArrival)}`}
        </Text>
        <Text style={styles.total}>{formatRupiah(order.totalAmount)}</Text>
      </View>

      <CancelOrderSection order={order} onCancel={onCancel} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: colors.ivory },
  list: { padding: 16, gap: 12, flexGrow: 1 },
  flex: { flex: 1 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 8,
  },
  header: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  number: { fontSize: 15, fontWeight: "800", color: colors.ink },
  muted: { fontSize: 12, color: colors.muted },
  progress: { flexDirection: "row", gap: 4, marginVertical: 4 },
  segment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.ivoryAlt },
  segmentDone: { backgroundColor: colors.forest },
  itemRow: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  itemName: { fontSize: 14, color: colors.inkSoft, flex: 1 },
  itemPrice: { fontSize: 14, color: colors.inkSoft },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: colors.ivoryAlt,
    paddingTop: 10,
    marginTop: 4,
    gap: 12,
  },
  total: { fontSize: 16, fontWeight: "800", color: colors.ink },
});
