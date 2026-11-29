// Nilai yang valid — sama dengan backend/db.js dan web-admin/src/data/
export const CATEGORIES = ["Pakaian Pria", "Pakaian Wanita", "Sepatu", "Tas", "Aksesoris"];

export const SHIPPING_METHODS = ["JNE Reguler", "JNE Express", "J&T", "SiCepat"];

export const ORDER_STATUSES = ["Pending", "Dibayar", "Diproses", "Dikirim", "Selesai"];

// Status akhir untuk pesanan yang dibatalkan (tidak termasuk alur ORDER_STATUSES, sama dengan backend/db.js)
export const CANCELLED_STATUS = "Dibatalkan";

// Warna status sama dengan StatusBadge di web-admin
export const STATUS_COLORS = {
  Pending: { background: "#EAE5D9", text: "#57534A" },
  Dibayar: { background: "#F5E6D3", text: "#7A5B1E" },
  Diproses: { background: "#FBE3DC", text: "#A83A21" },
  Dikirim: { background: "#E1EAE5", text: "#2F5D50" },
  Selesai: { background: "#2F5D50", text: "#F6F2EA" },
};

// Contoh permintaan untuk layar Asisten AI
export const ASSISTANT_EXAMPLES = [
  "Outfit kondangan, budget 500 ribu",
  "Hadiah ulang tahun untuk ibu",
  "Sepatu nyaman untuk kerja kantoran",
];
