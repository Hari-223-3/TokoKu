import { useState } from "react";

// Komponen admin untuk permintaan pembatalan dari klien: menampilkan alasan, lalu tombol Setujui / Tolak
// dengan konfirmasi satu langkah. Hanya muncul jika order.cancelRequest === "requested"
// (untuk pesanan yang sudah dibatalkan, hanya menampilkan alasannya bila ada).
//
// Props:
//   order      : objek pesanan dari GET /orders (admin)
//   onApprove  : async (orderId) => void   -> PATCH /orders/:id/cancel/approve
//   onReject   : async (orderId) => void   -> PATCH /orders/:id/cancel/reject
//   Keduanya harus melempar Error(message) jika gagal; pesannya ditampilkan di sini. Setelah berhasil,
//   perbarui pesanan di parent dengan data terbaru dari API; blok ini otomatis hilang.
//
// Contoh pemakaian di baris/kartu pesanan admin:
//   <CancelRequestActions order={order} onApprove={handleApprove} onReject={handleReject} />
//
// Selama permintaan menunggu, dropdown status pesanan itu sebaiknya dinonaktifkan
// (backend juga menolaknya dengan 409): disabled={order.cancelRequest === "requested" || order.status === "Dibatalkan"}

const CONFIRM_TEXT = {
  approve: "Pesanan akan menjadi Dibatalkan dan stok produk dikembalikan.",
  reject: "Pesanan dilanjutkan seperti biasa dan pelanggan akan melihat bahwa permintaannya ditolak.",
};

export default function CancelRequestActions({ order, onApprove, onReject }) {
  const [confirming, setConfirming] = useState(null); // null | "approve" | "reject"
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (order.status === "Dibatalkan") {
    return order.cancelReason ? (
      <p className="text-sm text-gray-500">Alasan pembatalan: {order.cancelReason}</p>
    ) : null;
  }
  if (order.cancelRequest !== "requested") return null;

  async function run() {
    setBusy(true);
    setError("");
    try {
      await (confirming === "approve" ? onApprove : onReject)(order.id);
      setConfirming(null);
    } catch (err) {
      setError(err?.message || "Gagal memproses permintaan. Coba lagi.");
    }
    setBusy(false);
  }

  return (
    <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
      <p className="text-sm font-semibold text-amber-900">Pelanggan mengajukan pembatalan</p>
      <p className="text-sm text-amber-800">Alasan: {order.cancelReason || "Tidak ada alasan yang ditulis"}</p>

      {confirming ? (
        <div className="space-y-2">
          <p className="text-sm text-gray-700">{CONFIRM_TEXT[confirming]}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={run}
              disabled={busy}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60 ${
                confirming === "approve" ? "bg-red-600 hover:bg-red-700" : "bg-gray-700 hover:bg-gray-800"
              }`}
            >
              {busy ? "Memproses..." : confirming === "approve" ? "Ya, Setujui" : "Ya, Tolak"}
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirming(null);
                setError("");
              }}
              disabled={busy}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Batal
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setConfirming("approve")}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700"
          >
            Setujui Pembatalan
          </button>
          <button
            type="button"
            onClick={() => setConfirming("reject")}
            className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Tolak
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
