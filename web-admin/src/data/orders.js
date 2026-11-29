// Urutan status yang valid — sama dengan CHECK constraint tabel orders di backend/db.js
export const ORDER_STATUSES = ["Pending", "Dibayar", "Diproses", "Dikirim", "Selesai"];

// Status akhir untuk pesanan yang dibatalkan. Sengaja tidak masuk ORDER_STATUSES (sama dengan backend/db.js):
// admin tidak memilihnya dari dropdown, tetapi lewat Setujui Pembatalan.
export const CANCELLED_STATUS = "Dibatalkan";

export const SHIPPING_METHODS = ["JNE Reguler", "JNE Express", "J&T", "SiCepat"];

// Pesanan sekarang diambil dari backend (GET /api/orders atau /api/orders/mine), lihat context/DataContext.jsx.
