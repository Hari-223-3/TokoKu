import Database from "better-sqlite3";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Nilai yang valid — dipakai di CHECK constraint dan validasi route (sama dengan web-admin/src/data/)
// ORDER_STATUSES = alur status normal yang boleh dipilih admin lewat PATCH /orders/:id/status.
export const ORDER_STATUSES = ["Pending", "Dibayar", "Diproses", "Dikirim", "Selesai"];
// Status akhir: hanya terjadi lewat alur pembatalan (stok ikut dikembalikan), sengaja TIDAK dimasukkan
// ke ORDER_STATUSES supaya admin tidak bisa memilihnya dari dropdown status.
export const CANCELLED_STATUS = "Dibatalkan";
// Semua nilai yang boleh tersimpan di kolom orders.status
export const ALL_ORDER_STATUSES = [...ORDER_STATUSES, CANCELLED_STATUS];

// --- Aturan pembatalan pesanan ---------------------------------------------
// Pesanan masih boleh dibatalkan selama BELUM diserahkan ke kurir (belum Dikirim).
export const CANCELLABLE_STATUSES = ["Pending", "Dibayar", "Diproses"];
// Dari status ini pembatalan langsung berlaku tanpa menunggu penjual (pesanan belum dibayar, tidak ada uang
// yang perlu dikonfirmasi/dikembalikan). Dari status lain (sudah Dibayar) klien hanya MENGAJUKAN pembatalan
// dan penjual (admin) yang menyetujui atau menolak. Kosongkan array ini ([]) jika Pending pun harus
// menunggu konfirmasi penjual.
export const DIRECT_CANCEL_STATUSES = ["Pending"];
// Status permintaan pembatalan pada sebuah pesanan:
//   none      = tidak ada permintaan (atau permintaan sudah disetujui -> status pesanan jadi Dibatalkan)
//   requested = klien mengajukan, menunggu keputusan penjual
//   rejected  = penjual menolak, pesanan lanjut seperti biasa (klien boleh mengajukan lagi)
export const CANCEL_REQUESTS = ["none", "requested", "rejected"];

export const SHIPPING_METHODS = ["JNE Reguler", "JNE Express", "J&T", "SiCepat"];
export const CATEGORIES = ["Pakaian Pria", "Pakaian Wanita", "Sepatu", "Tas", "Aksesoris"];

// File database default di folder backend/, dari mana pun server dijalankan.
// Saat deploy, DB_PATH (di .env) bisa diarahkan ke disk permanen, mis. /data/tokoku.db
const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DB_PATH = process.env.DB_PATH ? path.resolve(process.env.DB_PATH) : path.join(__dirname, "tokoku.db");

const db = new Database(DB_PATH);
// SQLite mematikan foreign key secara default, jadi harus dinyalakan di setiap koneksi
db.pragma("foreign_keys = ON");

const quoted = (list) => list.map((v) => `'${v}'`).join(", ");

// Definisi tabel orders dipisah menjadi fungsi karena dipakai dua kali: untuk membuat tabel baru
// dan untuk migrasi database lama (lihat migrateOrdersTable di bawah).
const ordersTable = (name, ifNotExists = false) => `
  CREATE TABLE ${ifNotExists ? "IF NOT EXISTS " : ""}${name} (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number      TEXT    NOT NULL UNIQUE,
    customer_id       INTEGER NOT NULL REFERENCES users(id),
    total_amount      INTEGER NOT NULL,
    status            TEXT    NOT NULL DEFAULT 'Pending' CHECK (status IN (${quoted(ALL_ORDER_STATUSES)})),
    shipping_method   TEXT    NOT NULL,
    shipping_address  TEXT    NOT NULL,
    estimated_arrival TEXT    NOT NULL,
    notes             TEXT    NOT NULL DEFAULT '',
    created_at        TEXT    NOT NULL,
    cancel_request    TEXT    NOT NULL DEFAULT 'none' CHECK (cancel_request IN (${quoted(CANCEL_REQUESTS)})),
    cancel_reason     TEXT    NOT NULL DEFAULT ''
  );
`;

// Harga & total disimpan sebagai INTEGER (rupiah, tanpa desimal). Tanggal disimpan sebagai TEXT "YYYY-MM-DD".
// product_name & price_at_purchase di order_items sengaja disalin dari produk saat pesanan dibuat,
// agar riwayat pesanan tidak berubah ketika produk diganti nama atau harganya.
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
    name          TEXT    NOT NULL,
    role          TEXT    NOT NULL CHECK (role IN ('administrator', 'client'))
  );

  CREATE TABLE IF NOT EXISTS products (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    name           TEXT    NOT NULL,
    category       TEXT    NOT NULL,
    price          INTEGER NOT NULL CHECK (price > 0),
    stock          INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
    description    TEXT    NOT NULL DEFAULT '',
    image_url      TEXT    NOT NULL DEFAULT '',
    estimated_days INTEGER NOT NULL CHECK (estimated_days > 0),
    is_active      INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
  );

  ${ordersTable("orders", true)}

  CREATE TABLE IF NOT EXISTS order_items (
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id          INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id        INTEGER NOT NULL REFERENCES products(id),
    product_name      TEXT    NOT NULL,
    qty               INTEGER NOT NULL CHECK (qty > 0),
    price_at_purchase INTEGER NOT NULL
  );
`;

// Kolom tabel orders sejak versi pertama. Kolom baru (cancel_*) tidak disalin karena akan terisi nilai default.
const ORIGINAL_ORDER_COLUMNS =
  "id, order_number, customer_id, total_amount, status, shipping_method, shipping_address, estimated_arrival, notes, created_at";

// `CREATE TABLE IF NOT EXISTS` tidak mengubah tabel yang sudah ada, dan SQLite tidak bisa mengubah
// CHECK constraint lewat ALTER TABLE. Database lama (mis. di disk permanen hosting) yang belum punya
// status 'Dibatalkan' atau kolom cancel_* akan membangun ulang tabel orders satu kali, dengan cara resmi
// SQLite: buat tabel baru -> salin data -> hapus yang lama -> ganti nama.
// Data pesanan tidak berubah (kolom baru terisi nilai bawaan). Database yang sudah mutakhir langsung dilewati.
function migrateOrdersTable() {
  const row = db.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'orders'").get();
  if (!row || (row.sql.includes(`'${CANCELLED_STATUS}'`) && row.sql.includes("cancel_request"))) return;

  // PRAGMA foreign_keys tidak bisa diubah di dalam transaksi, jadi dimatikan dulu di luar.
  // Tanpa ini, DROP TABLE orders akan ikut menghapus order_items lewat ON DELETE CASCADE.
  db.pragma("foreign_keys = OFF");
  try {
    db.transaction(() => {
      db.exec(ordersTable("orders_new"));
      db.exec(`INSERT INTO orders_new (${ORIGINAL_ORDER_COLUMNS}) SELECT ${ORIGINAL_ORDER_COLUMNS} FROM orders`);
      db.exec("DROP TABLE orders");
      db.exec("ALTER TABLE orders_new RENAME TO orders");
    })();
  } finally {
    db.pragma("foreign_keys = ON");
  }
}

export function createSchema() {
  db.exec(SCHEMA);
  migrateOrdersTable();
}

// Tabel dibuat otomatis saat server pertama kali jalan (isi datanya lewat `npm run seed`)
createSchema();

export default db;
