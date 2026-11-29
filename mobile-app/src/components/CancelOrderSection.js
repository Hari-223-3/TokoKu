import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

// Bagian "Batalkan pesanan" untuk kartu pesanan di OrdersScreen: tombol, dialog konfirmasi (Modal), dan
// keterangan status permintaan pembatalan. Semua aturan dibaca dari data pesanan yang dikirim backend:
// order.canCancel, order.cancelNeedsApproval, order.cancelRequest, order.cancelReason.
//
// Props:
//   order     : objek pesanan dari GET /orders/mine
//   onCancel  : async (orderId, reason) => void. Harus melempar Error(message) jika gagal; pesannya
//               ditampilkan di dialog. Setelah berhasil, perbarui daftar pesanan (pakai pesanan terbaru
//               dari API atau muat ulang) supaya keterangan di bawah tombol ikut berubah.
//
// Contoh pemakaian di dalam kartu pesanan:
//   <CancelOrderSection order={order} onCancel={handleCancel} />
//
// CancelledBadge: lencana merah "Dibatalkan". Tampilkan di tempat progress status ketika
// order.status === "Dibatalkan", sebagai pengganti langkah-langkah progress.

const MAX_REASON = 200;

export function CancelledBadge() {
  return (
    <View style={styles.badge}>
      <Text style={styles.badgeText}>Dibatalkan</Text>
    </View>
  );
}

function Note({ tone, children }) {
  return (
    <View style={[styles.note, styles[`note_${tone}`]]}>
      <Text style={[styles.noteText, styles[`noteText_${tone}`]]}>{children}</Text>
    </View>
  );
}

function CancelDialog({ order, onClose, onCancel }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const needsApproval = order.cancelNeedsApproval;

  async function submit() {
    setBusy(true);
    setError("");
    try {
      await onCancel(order.id, reason.trim());
      onClose();
    } catch (err) {
      setError(err?.message || "Pesanan gagal dibatalkan. Coba lagi.");
      setBusy(false);
    }
  }

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!busy) onClose();
      }}
    >
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.backdrop}>
        <View style={styles.card}>
          <Text style={styles.title}>{needsApproval ? "Ajukan pembatalan pesanan?" : "Batalkan pesanan?"}</Text>
          <Text style={styles.body}>
            {needsApproval
              ? `Pesanan ${order.orderNumber} perlu disetujui penjual sebelum dibatalkan. Selama menunggu, pesanan tetap berjalan seperti biasa.`
              : `Pesanan ${order.orderNumber} akan langsung dibatalkan dan stok produk dikembalikan.`}
          </Text>

          <Text style={styles.label}>
            Alasan pembatalan <Text style={styles.optional}>(opsional)</Text>
          </Text>
          <TextInput
            style={styles.input}
            value={reason}
            onChangeText={setReason}
            editable={!busy}
            multiline
            numberOfLines={3}
            maxLength={MAX_REASON}
            placeholder="Contoh: salah memilih ukuran"
            textAlignVertical="top"
          />
          <Text style={styles.counter}>
            {reason.length}/{MAX_REASON}
          </Text>

          {error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {error}
            </Text>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              onPress={onClose}
              disabled={busy}
              accessibilityRole="button"
              style={[styles.btn, styles.btnGhost, busy && styles.disabled]}
            >
              <Text style={styles.btnGhostText}>Kembali</Text>
            </Pressable>
            <Pressable
              onPress={submit}
              disabled={busy}
              accessibilityRole="button"
              style={[styles.btn, styles.btnDanger, busy && styles.disabled]}
            >
              {busy ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.btnDangerText}>{needsApproval ? "Ajukan Pembatalan" : "Ya, Batalkan"}</Text>
              )}
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export default function CancelOrderSection({ order, onCancel }) {
  const [open, setOpen] = useState(false);
  const { status, cancelRequest, cancelReason, canCancel } = order;
  const reasonText = cancelReason ? ` Alasan: ${cancelReason}` : "";

  let note = null;
  if (status === "Dibatalkan") {
    note = <Note tone="red">{`Pesanan ini sudah dibatalkan.${reasonText}`}</Note>;
  } else if (cancelRequest === "requested") {
    note = (
      <Note tone="amber">{`Permintaan pembatalan sudah dikirim dan menunggu konfirmasi penjual.${reasonText}`}</Note>
    );
  } else if (cancelRequest === "rejected") {
    note = <Note tone="gray">Penjual menolak permintaan pembatalan, jadi pesanan tetap diproses.</Note>;
  }

  // Pesanan yang sudah dikirim / selesai tanpa riwayat pembatalan: tidak ada yang perlu ditampilkan
  if (!note && !canCancel) return null;

  return (
    <View style={styles.wrap}>
      {note}
      {canCancel ? (
        <Pressable onPress={() => setOpen(true)} accessibilityRole="button" style={styles.cancelBtn}>
          <Text style={styles.cancelBtnText}>Batalkan Pesanan</Text>
        </Pressable>
      ) : null}
      {open ? <CancelDialog order={order} onClose={() => setOpen(false)} onCancel={onCancel} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 12, gap: 8 },

  note: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  noteText: { fontSize: 13, lineHeight: 18 },
  note_red: { backgroundColor: "#FEF2F2", borderColor: "#FECACA" },
  noteText_red: { color: "#B91C1C" },
  note_amber: { backgroundColor: "#FFFBEB", borderColor: "#FDE68A" },
  noteText_amber: { color: "#92400E" },
  note_gray: { backgroundColor: "#F9FAFB", borderColor: "#E5E7EB" },
  noteText_gray: { color: "#374151" },

  cancelBtn: {
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "#FCA5A5",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  cancelBtnText: { color: "#DC2626", fontSize: 14, fontWeight: "600" },

  badge: {
    alignSelf: "flex-start",
    backgroundColor: "#FEE2E2",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  badgeText: { color: "#B91C1C", fontSize: 13, fontWeight: "700" },

  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: 20 },
  card: { backgroundColor: "#fff", borderRadius: 16, padding: 20 },
  title: { fontSize: 18, fontWeight: "700", color: "#111827" },
  body: { marginTop: 8, fontSize: 14, lineHeight: 20, color: "#4B5563" },
  label: { marginTop: 16, fontSize: 14, fontWeight: "600", color: "#374151" },
  optional: { fontWeight: "400", color: "#9CA3AF" },
  input: {
    marginTop: 6,
    minHeight: 80,
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 10,
    padding: 10,
    fontSize: 14,
    color: "#111827",
  },
  counter: { alignSelf: "flex-end", marginTop: 4, fontSize: 12, color: "#9CA3AF" },
  error: {
    marginTop: 8,
    backgroundColor: "#FEF2F2",
    color: "#B91C1C",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
  actions: { marginTop: 16, flexDirection: "row", justifyContent: "flex-end", gap: 8 },
  btn: { borderRadius: 10, paddingHorizontal: 16, paddingVertical: 12, minWidth: 96, alignItems: "center" },
  btnGhost: { borderWidth: 1, borderColor: "#D1D5DB" },
  btnGhostText: { color: "#374151", fontWeight: "600", fontSize: 14 },
  btnDanger: { backgroundColor: "#DC2626" },
  btnDangerText: { color: "#fff", fontWeight: "600", fontSize: 14 },
  disabled: { opacity: 0.6 },
});
