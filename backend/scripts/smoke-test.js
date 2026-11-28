// Uji cepat alur utama TokoKu lewat API (skenario testing akhir Week 15).
// Jalankan saat server hidup:  npm run smoke                       (backend lokal)
//                              npm run smoke -- https://<backend>/api  (backend yang sudah dideploy)
// Catatan: membuat 1 akun client "uji..." dan 1 pesanan baru. Jalankan `npm run seed` untuk mengembalikan data demo.
const BASE_URL = process.argv[2] ?? "http://localhost:3000/api";

let failed = 0;
function check(name, ok, detail = "") {
  console.log(`${ok ? "LULUS" : "GAGAL"}  ${name}${detail ? `  — ${detail}` : ""}`);
  if (!ok) failed++;
}

async function call(path, { method = "GET", body, token } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";
  const res = await fetch(`${BASE_URL}${path}`, { method, headers, body: body && JSON.stringify(body) });
  return { status: res.status, data: await res.json().catch(() => null) };
}

console.log(`Menguji ${BASE_URL}\n`);
const health = await call("/health").catch(() => null);
if (health?.status !== 200) {
  console.log("Server tidak bisa dihubungi. Jalankan backend dulu (npm run dev).");
  process.exit(1);
}

// 1. Client baru daftar, login, lalu memesan -> stok berkurang di sisi admin
const username = `uji${Date.now() % 1e6}`;
const registered = await call("/auth/register", {
  method: "POST",
  body: { name: "Pembeli Uji", username, password: "rahasia1" },
});
check("Daftar akun client baru", registered.status === 201 && registered.data.user.role === "client", username);
const login = await call("/auth/login", { method: "POST", body: { username, password: "rahasia1" } });
check("Login dengan akun baru", login.status === 200 && Boolean(login.data.token));
const client = login.data.token;
const admin = (await call("/auth/login", { method: "POST", body: { username: "admin", password: "admin123" } })).data
  ?.token;
check("Login admin demo", Boolean(admin));

const product = (await call("/products")).data.find((p) => p.stock >= 3);
const stockBefore = (await call(`/products/${product.id}`, { token: admin })).data.stock;
const order = await call("/orders", {
  method: "POST",
  token: client,
  body: {
    items: [{ productId: product.id, qty: 2 }],
    shippingMethod: "JNE Express",
    shippingAddress: "Jl. Uji No. 1, Tangerang",
  },
});
check(
  "Client membuat pesanan, total dihitung server",
  order.status === 201 && order.data.totalAmount === product.price * 2,
  order.data?.orderNumber
);
const stockAfter = (await call(`/products/${product.id}`, { token: admin })).data.stock;
check("Stok berkurang", stockAfter === stockBefore - 2, `${product.name}: ${stockBefore} -> ${stockAfter}`);
const allOrders = (await call("/orders", { token: admin })).data;
check("Pesanan muncul di daftar admin", allOrders.some((o) => o.id === order.data.id));

// 2. Admin mengubah status -> client melihat status baru
const patched = await call(`/orders/${order.data.id}/status`, {
  method: "PATCH",
  token: admin,
  body: { status: "Dikirim" },
});
check("Admin mengubah status menjadi Dikirim", patched.status === 200 && patched.data.status === "Dikirim");
const mine = (await call("/orders/mine", { token: client })).data;
check("Client melihat status baru", mine[0]?.status === "Dikirim");

// 3. Pesanan melebihi stok ditolak, stok tidak berubah
const tooMany = await call("/orders", {
  method: "POST",
  token: client,
  body: { items: [{ productId: product.id, qty: 9999 }], shippingMethod: "J&T", shippingAddress: "Jl. Uji" },
});
check("Pesanan melebihi stok ditolak", tooMany.status === 400, tooMany.data?.message);
const stockAfterReject = (await call(`/products/${product.id}`, { token: admin })).data.stock;
check("Stok tidak berubah setelah ditolak", stockAfterReject === stockAfter);

// 4. Hak akses dijaga server
check("Client memanggil endpoint admin -> 403", (await call("/orders", { token: client })).status === 403);
check("Tanpa token -> 401", (await call("/orders/mine")).status === 401);

// 5. Asisten AI menjawab, atau memberi pesan yang jelas jika belum diaktifkan
const ai = await call("/ai/recommend", { method: "POST", token: client, body: { query: "kemeja untuk kerja" } });
check(
  "Asisten AI menjawab (200) atau tidak tersedia dengan pesan jelas (503)",
  [200, 503].includes(ai.status),
  ai.status === 200 ? `${ai.data.recommendations.length} produk disarankan` : ai.data?.message
);

console.log(failed ? `\n${failed} pengujian gagal` : "\nSemua pengujian lulus");
process.exit(failed ? 1 : 0);
