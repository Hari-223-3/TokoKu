// Pemanggil endpoint pembatalan pesanan. Alamat API dibaca dari VITE_API_URL (sama dengan README).
//
// Argumen pertama `token` adalah JWT hasil login. Ambil dari tempat aplikasi kalian menyimpannya
// (mis. dari context login). Kalau proyek sudah punya helper fetch sendiri yang menambahkan header
// Authorization, file ini boleh dihapus dan tiga fungsi di bawah dibuat memakai helper itu.
//
// Setiap fungsi mengembalikan pesanan terbaru, atau melempar Error(message) dengan pesan berbahasa
// Indonesia dari backend (mis. "Pesanan berstatus Dikirim sudah diserahkan ke kurir...").

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";

async function patch(path, token, body) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body ?? {}),
    });
  } catch {
    throw new Error("Tidak dapat terhubung ke server");
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Terjadi kesalahan pada server");
  return data;
}

// Klien: PATCH /orders/:id/cancel
// Pesanan Pending langsung Dibatalkan; pesanan Dibayar/Diproses menjadi cancelRequest "requested".
export const cancelOrder = (token, orderId, reason = "") => patch(`/orders/${orderId}/cancel`, token, { reason });

// Admin: setujui permintaan -> status Dibatalkan, stok kembali
export const approveCancel = (token, orderId) => patch(`/orders/${orderId}/cancel/approve`, token);

// Admin: tolak permintaan -> pesanan lanjut seperti biasa
export const rejectCancel = (token, orderId) => patch(`/orders/${orderId}/cancel/reject`, token);
