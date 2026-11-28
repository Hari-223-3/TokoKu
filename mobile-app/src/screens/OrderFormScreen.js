import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import KeyboardAvoider from "../components/KeyboardAvoider";
import { SafeAreaView } from "react-native-safe-area-context";
import { api } from "../api/client";
import Button from "../components/Button";
import Chip from "../components/Chip";
import { ErrorBox } from "../components/Feedback";
import ProductImage from "../components/ProductImage";
import StatusBadge from "../components/StatusBadge";
import TextField from "../components/TextField";
import { SHIPPING_METHODS } from "../constants";
import { colors, radius } from "../theme";
import { formatDate, formatRupiah } from "../utils/format";

function validate({ shippingAddress, shippingMethod }) {
  const errors = {};
  if (!shippingAddress.trim()) errors.shippingAddress = "Alamat pengiriman wajib diisi";
  if (!shippingMethod) errors.shippingMethod = "Metode pengiriman wajib dipilih";
  return errors;
}

// Form pesanan untuk satu produk. Harga, total, nomor invoice, dan estimasi tiba dihitung oleh server.
export default function OrderFormScreen({ navigation, route }) {
  const { product } = route.params;
  const [qty, setQty] = useState(1);
  const [values, setValues] = useState({ shippingAddress: "", shippingMethod: "", notes: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);

  // alamat dari pesanan terakhir dipakai sebagai isian awal (sama seperti di web)
  useEffect(() => {
    api("/orders/mine")
      .then((orders) => {
        const lastAddress = orders[0]?.shippingAddress;
        if (lastAddress) setValues((v) => (v.shippingAddress ? v : { ...v, shippingAddress: lastAddress }));
      })
      .catch(() => {}); // tidak wajib, form tetap bisa diisi manual
  }, []);

  const setField = (field) => (value) => setValues((v) => ({ ...v, [field]: value }));

  async function handleSubmit() {
    const errors = validate(values);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    setError("");
    try {
      const order = await api("/orders", {
        method: "POST",
        body: {
          items: [{ productId: product.id, qty }],
          shippingMethod: values.shippingMethod,
          shippingAddress: values.shippingAddress.trim(),
          notes: values.notes.trim(),
        },
      });
      setCreatedOrder(order);
    } catch (err) {
      // mis. "Stok ... tidak mencukupi (sisa 2)" dari server
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (createdOrder) {
    return (
      <SafeAreaView style={styles.safe} edges={["bottom"]}>
        <ScrollView contentContainerStyle={styles.success}>
          <Ionicons name="checkmark-circle" size={64} color={colors.forest} />
          <Text style={styles.successTitle}>Pesanan berhasil dibuat</Text>
          <Text style={styles.successText}>Admin TokoKu akan memproses pesananmu.</Text>
          <View style={styles.card}>
            <SummaryRow label="Nomor pesanan" value={createdOrder.orderNumber} />
            <SummaryRow label="Total" value={formatRupiah(createdOrder.totalAmount)} bold />
            <SummaryRow label="Kurir" value={createdOrder.shippingMethod} />
            <SummaryRow label="Estimasi tiba" value={formatDate(createdOrder.estimatedArrival)} />
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Status</Text>
              <StatusBadge status={createdOrder.status} />
            </View>
          </View>
          <Button
            title="Lihat Pesanan Saya"
            onPress={() => navigation.navigate("Main", { screen: "Orders" })}
            style={styles.fullWidth}
          />
          <Button
            title="Belanja Lagi"
            variant="secondary"
            onPress={() => navigation.popToTop()}
            style={[styles.fullWidth, styles.gapTop]}
          />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <KeyboardAvoider>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={[styles.card, styles.productRow]}>
            <ProductImage product={product} style={styles.thumb} />
            <View style={styles.flex}>
              <Text style={styles.productName} numberOfLines={2}>
                {product.name}
              </Text>
              <Text style={styles.productPrice}>{formatRupiah(product.price)}</Text>
              <Text style={styles.muted}>Stok tersedia: {product.stock}</Text>
            </View>
          </View>

          <Text style={styles.sectionLabel}>Jumlah</Text>
          <View style={styles.stepper}>
            <StepButton icon="remove" label="Kurangi jumlah" disabled={qty <= 1} onPress={() => setQty(qty - 1)} />
            <Text style={styles.qty} accessibilityLabel={`Jumlah ${qty}`}>
              {qty}
            </Text>
            <StepButton icon="add" label="Tambah jumlah" disabled={qty >= product.stock} onPress={() => setQty(qty + 1)} />
          </View>

          <Text style={styles.sectionLabel}>Kurir</Text>
          <View style={styles.chips}>
            {SHIPPING_METHODS.map((m) => (
              <Chip key={m} label={m} selected={values.shippingMethod === m} onPress={() => setField("shippingMethod")(m)} />
            ))}
          </View>
          {fieldErrors.shippingMethod ? <Text style={styles.fieldError}>{fieldErrors.shippingMethod}</Text> : null}

          <TextField
            label="Alamat pengiriman"
            value={values.shippingAddress}
            onChangeText={setField("shippingAddress")}
            error={fieldErrors.shippingAddress}
            multiline
            placeholder="Nama jalan, nomor rumah, kota, kode pos"
            style={styles.gapTop}
          />
          <TextField
            label="Catatan (opsional)"
            value={values.notes}
            onChangeText={setField("notes")}
            placeholder="mis. warna cadangan, titip ke satpam"
          />

          <View style={styles.card}>
            <SummaryRow label={`Total (${qty} × ${formatRupiah(product.price)})`} value={formatRupiah(product.price * qty)} bold />
            <Text style={styles.muted}>Total akhir dan estimasi tiba dihitung server saat pesanan dibuat.</Text>
          </View>

          <ErrorBox message={error} />
          <Button title="Buat Pesanan" onPress={handleSubmit} loading={saving} />
        </ScrollView>
      </KeyboardAvoider>
    </SafeAreaView>
  );
}

function StepButton({ icon, label, disabled, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.stepButton, (pressed || disabled) && styles.dimmed]}
    >
      <Ionicons name={icon} size={20} color={colors.ink} />
    </Pressable>
  );
}

function SummaryRow({ label, value, bold }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, bold && styles.bold]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.ivory },
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 16,
    gap: 6,
    alignSelf: "stretch",
  },
  productRow: { flexDirection: "row", gap: 12, alignItems: "center" },
  thumb: { width: 72, height: 72, borderRadius: 12 },
  productName: { fontSize: 15, fontWeight: "700", color: colors.ink },
  productPrice: { fontSize: 15, fontWeight: "800", color: colors.forest, marginVertical: 2 },
  muted: { fontSize: 12, color: colors.muted },
  sectionLabel: { fontSize: 13, fontWeight: "700", color: colors.inkSoft, marginBottom: 8 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 16, marginBottom: 18 },
  stepButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  dimmed: { opacity: 0.4 },
  qty: { fontSize: 20, fontWeight: "800", color: colors.ink, minWidth: 32, textAlign: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  fieldError: { color: colors.errorText, fontSize: 12, marginTop: 6 },
  gapTop: { marginTop: 16 },
  fullWidth: { alignSelf: "stretch" },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 12 },
  summaryLabel: { fontSize: 14, color: colors.inkSoft, flexShrink: 1 },
  summaryValue: { fontSize: 14, color: colors.ink, fontWeight: "600" },
  bold: { fontSize: 16, fontWeight: "800" },
  success: { padding: 24, alignItems: "center", gap: 8 },
  successTitle: { fontSize: 22, fontWeight: "800", color: colors.ink, marginTop: 8 },
  successText: { fontSize: 14, color: colors.muted, marginBottom: 16, textAlign: "center" },
});
