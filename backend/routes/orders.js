import { Router } from "express";
import db, {
  CANCELLABLE_STATUSES,
  CANCELLED_STATUS,
  DIRECT_CANCEL_STATUSES,
  ORDER_STATUSES,
  SHIPPING_METHODS,
} from "../db.js";
import { requireAdmin, requireAuth, requireClient } from "../middleware/auth.js";

const router = Router();

// ---------------------------------------------------------------------------
// Tanggal & estimasi tiba (dipindah dari OrderForm.jsx agar dihitung di server)
// ---------------------------------------------------------------------------

// Date -> "2026-09-05" (tanggal lokal server, bukan UTC)
function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

// Pengiriman express 1 hari lebih cepat dari estimasi produk (minimal 1 hari)
const FAST_METHODS = ["JNE Express", "SiCepat"];

function estimateDays(product, method) {
  return FAST_METHODS.includes(method) ? Math.max(1, product.estimated_days - 1) : product.estimated_days;
}

// ---------------------------------------------------------------------------
// Membaca pesanan + item-nya dalam bentuk camelCase untuk web
// ---------------------------------------------------------------------------

function toOrder(row, items) {
  return {
    id: row.id,
    orderNumber: row.order_number,
    customerId: row.customer_id,
    customerName: row.customer_name,
    items: items.map((i) => ({
      productId: i.product_id,
      productName: i.product_name,
      qty: i.qty,
      priceAtPurchase: i.price_at_purchase,
    })),
    totalAmount: row.total_amount,
    status: row.status,
    shippingMethod: row.shipping_method,
    shippingAddress: row.shipping_address,
    estimatedArrival: row.estimated_arrival,
    notes: row.notes,
    createdAt: row.created_at,
    // "none" | "requested" | "rejected" — lihat CANCEL_REQUESTS di db.js
    cancelRequest: row.cancel_request,
    cancelReason: row.cancel_reason,
    // Aturan "boleh dibatalkan?" dihitung di server supaya web dan mobile cukup membaca nilai ini
    // untuk menampilkan tombol "Batalkan Pesanan" (tidak perlu menyalin aturannya).
    canCancel: CANCELLABLE_STATUSES.includes(row.status) && row.cancel_request !== "requested",
    // true = klien hanya MENGAJUKAN pembatalan (menunggu persetujuan penjual); false = langsung berlaku.
    // Dipakai UI untuk memilih kalimat di dialog konfirmasi, jadi ikut berubah jika DIRECT_CANCEL_STATUSES diubah.
    cancelNeedsApproval: !DIRECT_CANCEL_STATUSES.includes(row.status),
  };
}

// `where` memakai alias o (tabel orders). Item diambil dengan satu query lalu dikelompokkan per pesanan.
function findOrders(where = "", params = []) {
  const rows = db
    .prepare(`
      SELECT o.*, u.name AS customer_name
      FROM orders o JOIN users u ON u.id = o.customer_id
      ${where}
      ORDER BY o.id DESC
    `)
    .all(...params);
  const items = db
    .prepare(`SELECT oi.* FROM order_items oi JOIN orders o ON o.id = oi.order_id ${where} ORDER BY oi.id`)
    .all(...params);
  return rows.map((row) => toOrder(row, items.filter((i) => i.order_id === row.id)));
}

const findOrder = (id) => findOrders("WHERE o.id = ?", [id])[0];

// ---------------------------------------------------------------------------
// Routes
// ---------------------------------------------------------------------------

// GET /api/orders — semua pesanan, terbaru di atas (admin)
router.get("/", requireAuth, requireAdmin, (req, res) => {
  res.json(findOrders());
});

// GET /api/orders/mine — hanya pesanan milik client yang sedang login
router.get("/mine", requireAuth, requireClient, (req, res) => {
  res.json(findOrders("WHERE o.customer_id = ?", [req.user.id]));
});

// Error yang sengaja dilempar dari dalam transaksi -> dikirim sebagai respons error
// (400 untuk pesanan baru, 404/409 untuk pembatalan)
class OrderError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const findProduct = db.prepare("SELECT * FROM products WHERE id = ?");
const reduceStock = db.prepare("UPDATE products SET stock = stock - ? WHERE id = ?");
const insertOrder = db.prepare(`
  INSERT INTO orders (id, order_number, customer_id, total_amount, status, shipping_method,
                      shipping_address, estimated_arrival, notes, created_at)
  VALUES (@id, @orderNumber, @customerId, @totalAmount, 'Pending', @shippingMethod,
          @shippingAddress, @estimatedArrival, @notes, @createdAt)
`);
const insertItem = db.prepare(`
  INSERT INTO order_items (order_id, product_id, product_name, qty, price_at_purchase)
  VALUES (?, ?, ?, ?, ?)
`);

// Semua langkah dalam SATU transaksi: cek stok, simpan pesanan, kurangi stok.
// Jika ada satu item yang gagal, semuanya dibatalkan (stok tidak berkurang setengah-setengah).
const createOrder = db.transaction((customerId, items, shipping) => {
  const lines = items.map(({ productId, qty }) => {
    const product = findProduct.get(productId);
    if (!product || product.is_active === 0) throw new OrderError(`Produk #${productId} tidak tersedia`);
    if (product.stock < qty) throw new OrderError(`Stok ${product.name} tidak mencukupi (sisa ${product.stock})`);
    return { product, qty };
  });

  const today = new Date();
  const createdAt = toIsoDate(today);
  // Nama & harga diambil dari database, bukan dari browser
  const totalAmount = lines.reduce((sum, l) => sum + l.product.price * l.qty, 0);
  // Pesanan berisi beberapa produk tiba bersamaan -> pakai estimasi yang paling lama
  const days = Math.max(...lines.map((l) => estimateDays(l.product, shipping.method)));

  const id = db.prepare("SELECT COALESCE(MAX(id), 0) + 1 AS next FROM orders").get().next;
  // format nomor: INV-YYYYMMDD-XXX (sama dengan data lama)
  const orderNumber = `INV-${createdAt.replaceAll("-", "")}-${String(id).padStart(3, "0")}`;

  insertOrder.run({
    id,
    orderNumber,
    customerId,
    totalAmount,
    shippingMethod: shipping.method,
    shippingAddress: shipping.address,
    estimatedArrival: toIsoDate(addDays(today, days)),
    notes: shipping.notes,
    createdAt,
  });
  for (const { product, qty } of lines) {
    insertItem.run(id, product.id, product.name, qty, product.price);
    reduceStock.run(qty, product.id);
  }
  return id;
});

// Menjalankan aksi lalu mengirim pesanan terbaru; OrderError diubah menjadi respons error dengan kodenya.
function respond(res, orderId, action) {
  try {
    action();
    res.json(findOrder(orderId));
  } catch (err) {
    if (err instanceof OrderError) return res.status(err.status).json({ message: err.message });
    throw err;
  }
}

// :id harus bilangan bulat; selain itu dianggap pesanan tidak ada
const parseId = (req) => {
  const id = Number(req.params.id);
  return Number.isInteger(id) ? id : null;
};
const NOT_FOUND = { message: "Pesanan tidak ditemukan" };

// POST /api/orders — client membuat pesanan.
// Body: { items: [{ productId, qty }], shippingMethod, shippingAddress, notes }
router.post("/", requireAuth, requireClient, (req, res) => {
  const { items, shippingMethod, shippingAddress, notes = "" } = req.body ?? {};

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: "Pesanan harus berisi minimal 1 produk" });
  }
  // produk yang sama dipesan dua kali digabung, supaya pengecekan stoknya benar
  const qtyByProduct = new Map();
  for (const item of items) {
    const productId = Number(item?.productId);
    const qty = Number(item?.qty);
    if (!Number.isInteger(productId)) return res.status(400).json({ message: "Produk wajib dipilih" });
    if (!Number.isInteger(qty) || qty < 1) return res.status(400).json({ message: "Jumlah minimal 1" });
    qtyByProduct.set(productId, (qtyByProduct.get(productId) ?? 0) + qty);
  }

  const address = String(shippingAddress ?? "").trim();
  if (!address) return res.status(400).json({ message: "Alamat pengiriman wajib diisi" });
  if (!SHIPPING_METHODS.includes(shippingMethod)) {
    return res.status(400).json({ message: "Metode pengiriman wajib dipilih dari daftar kurir" });
  }

  try {
    const id = createOrder(
      req.user.id,
      [...qtyByProduct].map(([productId, qty]) => ({ productId, qty })),
      { method: shippingMethod, address, notes: String(notes).trim() }
    );
    res.status(201).json(findOrder(id));
  } catch (err) {
    if (err instanceof OrderError) return res.status(err.status).json({ message: err.message });
    throw err;
  }
});

// ---------------------------------------------------------------------------
// Pembatalan pesanan
//
// Alurnya:
//   - Pesanan Pending (belum dibayar)  -> klien membatalkan, langsung berlaku, stok kembali.
//   - Pesanan Dibayar / Diproses       -> klien MENGAJUKAN pembatalan (cancelRequest = "requested").
//                                         Penjual (admin) menyetujui -> status Dibatalkan, stok kembali;
//                                         atau menolak -> pesanan lanjut seperti biasa (cancelRequest = "rejected").
//   - Pesanan Dikirim / Selesai / Dibatalkan -> tidak bisa dibatalkan.
// Selama ada permintaan yang menunggu, admin tidak bisa mengubah status pesanan itu (lihat PATCH /:id/status).
// ---------------------------------------------------------------------------

const MAX_REASON = 200;

const findOrderRow = db.prepare("SELECT status, cancel_request FROM orders WHERE id = ?");
const findOwnOrderRow = db.prepare("SELECT status, cancel_request FROM orders WHERE id = ? AND customer_id = ?");
const findItemsOfOrder = db.prepare("SELECT product_id, qty FROM order_items WHERE order_id = ?");
const restoreStock = db.prepare("UPDATE products SET stock = stock + ? WHERE id = ?");
// reason = null -> alasan yang sudah tersimpan dipertahankan
const markCancelled = db.prepare(
  "UPDATE orders SET status = ?, cancel_request = 'none', cancel_reason = COALESCE(?, cancel_reason) WHERE id = ?"
);
const setCancelRequest = db.prepare("UPDATE orders SET cancel_request = ?, cancel_reason = COALESCE(?, cancel_reason) WHERE id = ?");

// Ubah status jadi Dibatalkan + kembalikan stok. Harus dipanggil di dalam transaksi (kebalikan dari createOrder).
function cancelNow(orderId, reason = null) {
  markCancelled.run(CANCELLED_STATUS, reason, orderId);
  for (const { product_id, qty } of findItemsOfOrder.all(orderId)) {
    restoreStock.run(qty, product_id);
  }
}

// Pesanan yang sudah di luar jendela pembatalan (sudah diserahkan ke kurir / selesai / sudah batal)
function assertCancellable(order) {
  if (order.status === CANCELLED_STATUS) throw new OrderError("Pesanan ini sudah dibatalkan", 409);
  if (!CANCELLABLE_STATUSES.includes(order.status)) {
    throw new OrderError(`Pesanan berstatus ${order.status} sudah diserahkan ke kurir sehingga tidak bisa dibatalkan`, 409);
  }
}

// Client: membatalkan (Pending) atau mengajukan pembatalan (Dibayar/Diproses) untuk pesanannya sendiri.
const cancelByClient = db.transaction((orderId, customerId, reason) => {
  // Pesanan milik orang lain dijawab sama dengan pesanan yang tidak ada (404), agar client
  // tidak bisa menebak nomor pesanan pelanggan lain.
  const order = findOwnOrderRow.get(orderId, customerId);
  if (!order) throw new OrderError(NOT_FOUND.message, 404);
  assertCancellable(order);
  if (order.cancel_request === "requested") {
    throw new OrderError("Permintaan pembatalan sudah dikirim dan sedang menunggu konfirmasi penjual", 409);
  }

  if (DIRECT_CANCEL_STATUSES.includes(order.status)) cancelNow(orderId, reason);
  else setCancelRequest.run("requested", reason, orderId);
});

// Admin: menyetujui permintaan -> pesanan dibatalkan dan stok dikembalikan.
const approveCancel = db.transaction((orderId) => {
  const order = findOrderRow.get(orderId);
  if (!order) throw new OrderError(NOT_FOUND.message, 404);
  if (order.cancel_request !== "requested") {
    throw new OrderError("Pesanan ini tidak memiliki permintaan pembatalan yang menunggu", 409);
  }
  assertCancellable(order);
  cancelNow(orderId);
});

// Admin: menolak permintaan -> status pesanan tidak berubah, klien melihat bahwa permintaannya ditolak.
const rejectCancel = db.transaction((orderId) => {
  const order = findOrderRow.get(orderId);
  if (!order) throw new OrderError(NOT_FOUND.message, 404);
  if (order.cancel_request !== "requested") {
    throw new OrderError("Pesanan ini tidak memiliki permintaan pembatalan yang menunggu", 409);
  }
  setCancelRequest.run("rejected", null, orderId);
});

// PATCH /api/orders/:id/cancel — client membatalkan / mengajukan pembatalan pesanannya sendiri.
// Body (opsional): { reason } — alasan, maksimal 200 karakter.
// Respons: pesanan terbaru. Cek `status`: "Dibatalkan" = sudah batal; selain itu cek `cancelRequest`: "requested".
router.patch("/:id/cancel", requireAuth, requireClient, (req, res) => {
  const id = parseId(req);
  if (id === null) return res.status(404).json(NOT_FOUND);

  const reason = String(req.body?.reason ?? "").trim();
  if (reason.length > MAX_REASON) {
    return res.status(400).json({ message: `Alasan maksimal ${MAX_REASON} karakter` });
  }
  respond(res, id, () => cancelByClient(id, req.user.id, reason));
});

// PATCH /api/orders/:id/cancel/approve — admin menyetujui permintaan pembatalan. Tidak ada body.
router.patch("/:id/cancel/approve", requireAuth, requireAdmin, (req, res) => {
  const id = parseId(req);
  if (id === null) return res.status(404).json(NOT_FOUND);
  respond(res, id, () => approveCancel(id));
});

// PATCH /api/orders/:id/cancel/reject — admin menolak permintaan pembatalan. Tidak ada body.
router.patch("/:id/cancel/reject", requireAuth, requireAdmin, (req, res) => {
  const id = parseId(req);
  if (id === null) return res.status(404).json(NOT_FOUND);
  respond(res, id, () => rejectCancel(id));
});

// PATCH /api/orders/:id/status — admin mengubah status pesanan. Body: { status }
router.patch("/:id/status", requireAuth, requireAdmin, (req, res) => {
  const { status } = req.body ?? {};
  if (!ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ message: `Status harus salah satu dari: ${ORDER_STATUSES.join(", ")}` });
  }

  const id = parseId(req);
  const current = id === null ? undefined : findOrderRow.get(id);
  if (!current) return res.status(404).json(NOT_FOUND);
  // Pesanan batal sudah mengembalikan stok; kalau dihidupkan lagi stoknya tidak ikut berkurang
  if (current.status === CANCELLED_STATUS) {
    return res.status(409).json({ message: "Pesanan yang sudah dibatalkan tidak dapat diubah statusnya" });
  }
  // Jangan sampai pesanan terlanjur dikirim padahal pelanggan sudah meminta pembatalan
  if (current.cancel_request === "requested") {
    return res.status(409).json({
      message: "Pelanggan mengajukan pembatalan pesanan ini. Setujui atau tolak dulu sebelum mengubah status.",
    });
  }

  db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, id);
  res.json(findOrder(id));
});

export default router;
