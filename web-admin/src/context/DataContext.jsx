import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../api/client";
import { useAuth } from "./AuthContext";

const DataContext = createContext(null);

// Pesanan yang boleh dilihat: admin -> semua, client -> miliknya saja, belum login -> tidak ada
function fetchOrders(user) {
  if (!user) return Promise.resolve([]);
  return api(user.role === "administrator" ? "/orders" : "/orders/mine");
}

// Produk & pesanan diambil dari backend. Setelah tambah/ubah data, daftar dimuat ulang dari server
// agar yang tampil selalu sama dengan isi database.
export function DataProvider({ children }) {
  const { user, restoring } = useAuth();
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Muat ulang setiap kali user berganti (login/logout): admin juga melihat produk nonaktif
  useEffect(() => {
    // tunggu sesi dipulihkan dulu, supaya request memakai token yang benar
    if (restoring) return;
    let ignore = false;

    async function load() {
      setLoading(true);
      setError("");
      try {
        const [productList, orderList] = await Promise.all([api("/products"), fetchOrders(user)]);
        if (ignore) return;
        setProducts(productList);
        setOrders(orderList);
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();

    // abaikan hasil request lama jika user sudah berganti sebelum request selesai
    return () => {
      ignore = true;
    };
  }, [user, restoring]);

  async function reloadProducts() {
    setProducts(await api("/products"));
  }

  async function reloadOrders() {
    setOrders(await fetchOrders(user));
  }

  // Semua fungsi di bawah melempar Error berisi pesan server jika gagal, untuk ditampilkan di form
  async function addProduct(data) {
    const product = await api("/products", { method: "POST", body: data });
    await reloadProducts();
    return product;
  }

  async function updateProduct(id, data) {
    const product = await api(`/products/${id}`, { method: "PUT", body: data });
    await reloadProducts();
    return product;
  }

  // Hapus produk (admin). Server menghapus permanen bila produk belum pernah dipesan;
  // bila sudah pernah dipesan, produk hanya dinonaktifkan (result.deleted === false) agar riwayat pesanan tetap utuh.
  async function deleteProduct(id) {
    const result = await api(`/products/${id}`, { method: "DELETE" });
    await reloadProducts();
    return result;
  }

  // Cukup kirim { items: [{ productId, qty }], shippingMethod, shippingAddress, notes }.
  // Harga, total, nomor invoice, dan estimasi tiba dihitung oleh server.
  async function addOrder(data) {
    const order = await api("/orders", { method: "POST", body: data });
    // stok produk ikut berkurang, jadi keduanya dimuat ulang
    await Promise.all([reloadProducts(), reloadOrders()]);
    return order;
  }

  // Admin mengubah status pesanan, mis. "Pending" -> "Dibayar"
  async function updateOrderStatus(id, status) {
    const order = await api(`/orders/${id}/status`, { method: "PATCH", body: { status } });
    await reloadOrders();
    return order;
  }

  // Pembatalan pesanan: server mengembalikan pesanan terbaru, jadi cukup ganti pesanan itu di daftar.
  // Produk ikut dimuat ulang karena stok bisa dikembalikan saat pesanan menjadi Dibatalkan.
  async function applyCancel(path, body) {
    const order = await api(path, { method: "PATCH", body });
    setOrders((list) => list.map((o) => (o.id === order.id ? order : o)));
    if (order.status === "Dibatalkan") await reloadProducts();
    return order;
  }

  // Client: pesanan Pending langsung Dibatalkan; Dibayar/Diproses menjadi permintaan yang menunggu admin
  const cancelOrder = (id, reason = "") => applyCancel(`/orders/${id}/cancel`, { reason });
  // Admin: setujui (status Dibatalkan, stok kembali) atau tolak (pesanan lanjut seperti biasa)
  const approveCancel = (id) => applyCancel(`/orders/${id}/cancel/approve`);
  const rejectCancel = (id) => applyCancel(`/orders/${id}/cancel/reject`);

  const value = {
    products,
    orders,
    loading,
    error,
    addProduct,
    updateProduct,
    deleteProduct,
    addOrder,
    updateOrderStatus,
    cancelOrder,
    approveCancel,
    rejectCancel,
  };
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  return useContext(DataContext);
}
