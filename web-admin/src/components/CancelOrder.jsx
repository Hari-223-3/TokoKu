import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

// Komponen klien untuk membatalkan pesanan: tombol "Batalkan Pesanan", dialog konfirmasi, dan keterangan
// status permintaan pembatalan. Semua aturan (boleh dibatalkan atau tidak, perlu persetujuan penjual atau
// tidak) dibaca dari data pesanan yang dikirim backend: order.canCancel, order.cancelNeedsApproval,
// order.cancelRequest, order.cancelReason. Jadi tidak ada aturan yang disalin ke sini.
//
// Props:
//   order     : objek pesanan dari GET /orders/mine
//   onCancel  : async (orderId, reason) => void. Harus melempar Error(message) jika gagal; pesan itu
//               ditampilkan di dialog. Setelah berhasil, perbarui daftar pesanan di parent
//               (pakai pesanan terbaru yang dikembalikan API) supaya keterangan di bawah ikut berubah.
//
// Contoh pemakaian di kartu pesanan milik klien:
//   <CancelOrder order={order} onCancel={handleCancel} />

const MAX_REASON = 200;

function Note({ tone, children }) {
  const tones = {
    red: "bg-red-50 text-red-700 border-red-200",
    amber: "bg-amber-50 text-amber-800 border-amber-200",
    gray: "bg-gray-50 text-gray-700 border-gray-200",
  };
  return <p className={`rounded-lg border px-3 py-2 text-sm ${tones[tone]}`}>{children}</p>;
}

function CancelDialog({ order, onClose, onCancel }) {
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const textareaRef = useRef(null);
  const uid = useId();
  const needsApproval = order.cancelNeedsApproval;

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  // Escape menutup dialog, kecuali saat permintaan sedang dikirim
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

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

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${uid}-title`}
        className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl"
      >
        <h2 id={`${uid}-title`} className="text-lg font-semibold text-gray-900">
          {needsApproval ? "Ajukan pembatalan pesanan?" : "Batalkan pesanan?"}
        </h2>
        <p className="mt-2 text-sm text-gray-600">
          {needsApproval
            ? `Pesanan ${order.orderNumber} perlu disetujui penjual sebelum dibatalkan. Selama menunggu, pesanan tetap berjalan seperti biasa.`
            : `Pesanan ${order.orderNumber} akan langsung dibatalkan dan stok produk dikembalikan.`}
        </p>

        <label htmlFor={`${uid}-reason`} className="mt-4 block text-sm font-medium text-gray-700">
          Alasan pembatalan <span className="font-normal text-gray-400">(opsional)</span>
        </label>
        <textarea
          id={`${uid}-reason`}
          ref={textareaRef}
          rows={3}
          maxLength={MAX_REASON}
          value={reason}
          disabled={busy}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Contoh: salah memilih ukuran"
          className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-gray-500 focus:outline-none disabled:bg-gray-100"
        />
        <p className="text-right text-xs text-gray-400">
          {reason.length}/{MAX_REASON}
        </p>

        {error && (
          <p role="alert" className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Kembali
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={busy}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60"
          >
            {busy ? "Memproses..." : needsApproval ? "Ajukan Pembatalan" : "Ya, Batalkan Pesanan"}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export default function CancelOrder({ order, onCancel }) {
  const [open, setOpen] = useState(false);
  const { status, cancelRequest, cancelReason, canCancel } = order;
  const isCancelled = status === "Dibatalkan";
  const reasonText = cancelReason ? ` Alasan: ${cancelReason}` : "";

  const note = isCancelled ? (
    <Note tone="red">Pesanan ini sudah dibatalkan.{reasonText}</Note>
  ) : cancelRequest === "requested" ? (
    <Note tone="amber">Permintaan pembatalan sudah dikirim dan menunggu konfirmasi penjual.{reasonText}</Note>
  ) : cancelRequest === "rejected" ? (
    <Note tone="gray">Penjual menolak permintaan pembatalan, jadi pesanan tetap diproses.</Note>
  ) : null;

  // Pesanan yang sudah dikirim / selesai tanpa riwayat pembatalan: tidak ada yang perlu ditampilkan
  if (!note && !canCancel) return null;

  return (
    <div className="space-y-2">
      {note}
      {canCancel && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg border border-red-300 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
        >
          Batalkan Pesanan
        </button>
      )}
      {open && <CancelDialog order={order} onClose={() => setOpen(false)} onCancel={onCancel} />}
    </div>
  );
}
