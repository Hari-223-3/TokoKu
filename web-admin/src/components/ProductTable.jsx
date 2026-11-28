import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { useData } from "../context/DataContext";
import { LOW_STOCK_LIMIT } from "../data/products";
import { formatRupiah } from "../utils/format";
import ConfirmDialog, { Toast } from "./ConfirmDialog";
import EmptyState from "./EmptyState";
import Icon from "./Icon";
import ProductThumb from "./ProductThumb";

const TH = "px-3 py-2.5 text-left text-[11.5px] font-bold tracking-[0.05em] text-muted uppercase whitespace-nowrap";
const TD = "border-t border-[#F1EBDE] px-3 py-3 text-[13px] text-ink";

function StockCell({ stock }) {
  if (stock === 0) return <span className="font-bold text-coral">Habis</span>;
  if (stock <= LOW_STOCK_LIMIT)
    return <span className="rounded-full bg-[#FBE3DC] px-2 py-0.5 text-[12px] font-bold text-[#A83A21]">{stock} · kritis</span>;
  return <span className="font-semibold">{stock}</span>;
}

// Tabel produk untuk Administrator: edit & hapus produk
export default function ProductTable({ products, emptyMessage = "Produk tidak ditemukan" }) {
  const { orders, deleteProduct } = useData();
  const [target, setTarget] = useState(null); // produk yang sedang dikonfirmasi untuk dihapus
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Produk yang pernah dipesan tidak bisa dihapus permanen oleh server (hanya dinonaktifkan),
  // jadi admin diberi tahu sejak di dialog konfirmasi.
  const orderedIds = useMemo(() => new Set(orders.flatMap((o) => o.items.map((i) => i.productId))), [orders]);
  const targetOrdered = target ? orderedIds.has(target.id) : false;

  // notifikasi hilang sendiri setelah beberapa detik
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  function openConfirm(product) {
    setError("");
    setTarget(product);
  }

  function closeConfirm() {
    if (!busy) setTarget(null);
  }

  async function handleDelete() {
    setBusy(true);
    setError("");
    try {
      const result = await deleteProduct(target.id);
      setNotice(result.deleted ? `"${target.name}" dihapus` : `"${target.name}" dinonaktifkan`);
      setTarget(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {products.length === 0 ? (
        <EmptyState message={emptyMessage} icon="box" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse">
            <thead className="bg-ivory-soft">
              <tr>
                <th className={`${TH} pl-5 sm:pl-6`}>Produk</th>
                <th className={TH}>Kategori</th>
                <th className={`${TH} text-right`}>Harga</th>
                <th className={TH}>Stok</th>
                <th className={TH}>Estimasi Kirim</th>
                <th className={TH}>Status</th>
                <th className={`${TH} pr-5 sm:pr-6`}>
                  <span className="sr-only">Aksi</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {products.map((p) => (
                  <motion.tr
                    key={p.id}
                    exit={{ opacity: 0, x: -24, transition: { duration: 0.25 } }}
                    className="hover:bg-ivory-soft"
                  >
                    <td className={`${TD} pl-5 sm:pl-6`}>
                      <div className="flex items-center gap-3">
                        <ProductThumb product={p} className="h-10 w-10 shrink-0 rounded-[10px]" iconSize={16} />
                        <span className="font-bold">{p.name}</span>
                      </div>
                    </td>
                    <td className={`${TD} whitespace-nowrap text-muted`}>{p.category}</td>
                    <td className={`${TD} text-right font-semibold whitespace-nowrap`}>{formatRupiah(p.price)}</td>
                    <td className={`${TD} whitespace-nowrap`}>
                      <StockCell stock={p.stock} />
                    </td>
                    <td className={`${TD} whitespace-nowrap text-muted`}>{p.estimatedDays} hari</td>
                    <td className={TD}>
                      {p.isActive ? (
                        <span className="rounded-full bg-[#E1EAE5] px-2.5 py-1 text-[11px] font-bold text-forest">Aktif</span>
                      ) : (
                        <span className="rounded-full bg-ivory-alt px-2.5 py-1 text-[11px] font-bold text-muted">Nonaktif</span>
                      )}
                    </td>
                    <td className={`${TD} pr-5 text-right whitespace-nowrap sm:pr-6`}>
                      <div className="inline-flex items-center gap-2">
                        <Link
                          to={`/form?id=${p.id}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-bold text-ink hover:border-ink"
                        >
                          <Icon name="edit" size={13} /> Edit
                        </Link>
                        {/* produk nonaktif yang punya riwayat pesanan sudah tidak bisa "dihapus" lebih jauh */}
                        {orderedIds.has(p.id) && !p.isActive ? (
                          <span
                            title="Sudah nonaktif. Tidak bisa dihapus permanen karena ada di riwayat pesanan."
                            className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-bold text-muted opacity-50"
                          >
                            <Icon name="trash" size={13} /> Hapus
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openConfirm(p)}
                            aria-label={`Hapus ${p.name}`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-bold text-coral transition-colors hover:border-coral hover:bg-[#FBE3DC]"
                          >
                            <Icon name="trash" size={13} /> Hapus
                          </button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      )}

      <AnimatePresence>
        {target && (
          <ConfirmDialog
            key="confirm-delete"
            title={targetOrdered ? "Nonaktifkan produk?" : "Hapus produk?"}
            confirmLabel={targetOrdered ? "Nonaktifkan" : "Hapus"}
            busy={busy}
            error={error}
            onConfirm={handleDelete}
            onCancel={closeConfirm}
          >
            {targetOrdered ? (
              <p>
                <b className="text-ink">{target.name}</b> sudah pernah dipesan, jadi tidak bisa dihapus permanen. Produk akan
                dinonaktifkan dan disembunyikan dari katalog; riwayat pesanan tetap aman.
              </p>
            ) : (
              <p>
                <b className="text-ink">{target.name}</b> akan dihapus permanen dan tidak bisa dikembalikan.
              </p>
            )}
          </ConfirmDialog>
        )}
      </AnimatePresence>

      <AnimatePresence>{notice && <Toast key={notice}>{notice}</Toast>}</AnimatePresence>
    </>
  );
}
