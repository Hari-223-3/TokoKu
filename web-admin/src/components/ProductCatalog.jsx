import { useId, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { CATEGORIES, LOW_STOCK_LIMIT } from "../data/products";
import { formatRupiah } from "../utils/format";
import EmptyState from "./EmptyState";
import Icon from "./Icon";
import ProductThumb from "./ProductThumb";
import { EASE_OUT, SPRING } from "../lib/animation";

const BTN = "rounded-full px-3.5 py-1.5 text-xs font-bold transition hover:-translate-y-px";

// Tombol aksi kartu menyesuaikan siapa yang melihat katalog
function CardAction({ product }) {
  const { user, isAdmin } = useAuth();
  const orderPath = `/form?productId=${product.id}`;

  if (isAdmin) {
    return (
      <Link to={`/form?id=${product.id}`} className={`${BTN} border border-border bg-white text-ink hover:border-ink`}>
        Edit
      </Link>
    );
  }
  if (product.stock === 0) {
    return <span className="rounded-full bg-ivory-alt px-3.5 py-1.5 text-xs font-bold text-muted">Habis</span>;
  }
  // Pengunjung belum login -> ke halaman login, lalu kembali ke form pesanan produk ini
  return (
    <Link
      to={user ? orderPath : "/login"}
      state={user ? undefined : { from: orderPath }}
      className={`${BTN} bg-ink text-ivory hover:bg-ink-hover`}
    >
      Pesan
    </Link>
  );
}

// Kartu produk. `index` dipakai untuk jeda muncul bergiliran (dibatasi supaya katalog panjang tidak lama menunggu).
export function ProductCard({ product, index = 0 }) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 24, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: EASE_OUT, delay: Math.min(index, 8) * 0.04 } }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
      transition={SPRING}
      className="group flex flex-col"
    >
      <div className="relative mb-3 aspect-[4/5] overflow-hidden rounded-2xl">
        <ProductThumb product={product} className="h-full w-full transition-transform duration-300 group-hover:scale-105" iconSize={40} />
        {product.stock === 0 ? (
          <span className="absolute top-3 left-3 rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold text-ivory">Stok habis</span>
        ) : (
          product.stock <= LOW_STOCK_LIMIT && (
            <span className="absolute top-3 left-3 rounded-full bg-coral px-2.5 py-1 text-[11px] font-bold text-ivory">Sisa {product.stock}</span>
          )
        )}
      </div>
      <span className="text-[11.5px] font-semibold text-muted">{product.category}</span>
      <h3 className="mt-0.5 line-clamp-2 min-h-[2.5em] text-[14px] leading-tight font-bold text-ink">{product.name}</h3>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="font-display text-[16px] font-extrabold text-ink">{formatRupiah(product.price)}</span>
        <CardAction product={product} />
      </div>
      <span className="mt-1 text-[11.5px] text-muted">Dikirim ± {product.estimatedDays} hari</span>
    </motion.article>
  );
}

// Katalog: filter kategori + pencarian. `limit` untuk tampilan ringkas, `moreLink` untuk tombol "lihat semua".
// initialCategory/initialQuery dipakai saat katalog dibuka dari beranda (mis. ?kategori=Sepatu).
export default function ProductCatalog({
  products,
  limit,
  moreLink = "/dashboard?view=katalog",
  initialCategory = "Semua",
  initialQuery = "",
}) {
  const [category, setCategory] = useState(CATEGORIES.includes(initialCategory) ? initialCategory : "Semua");
  const [query, setQuery] = useState(initialQuery);
  // id unik per katalog, supaya animasi "pill aktif meluncur" tidak tertukar bila ada 2 katalog di layar
  const layoutGroupId = useId();

  const keyword = query.trim().toLowerCase();
  const filtered = products.filter(
    (p) =>
      p.isActive &&
      (category === "Semua" || p.category === category) &&
      (keyword === "" || p.name.toLowerCase().includes(keyword))
  );
  const shown = limit ? filtered.slice(0, limit) : filtered;

  return (
    <div>
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <LayoutGroup id={layoutGroupId}>
          <div className="-mt-1.5 flex gap-2 overflow-x-auto pt-1.5 pb-1 [scrollbar-width:none]">
            {["Semua", ...CATEGORIES].map((cat) => {
              const active = category === cat;
              return (
                <motion.button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  whileTap={{ scale: 0.94 }}
                  aria-pressed={active}
                  className={`relative shrink-0 rounded-full border-[1.5px] px-4 py-2 text-[13px] font-bold transition-colors ${
                    active ? "border-ink text-ivory" : "border-border bg-white text-ink hover:border-ink"
                  }`}
                >
                  {/* latar hitam pill aktif berpindah halus ke pill yang baru dipilih */}
                  {active && <motion.span layoutId="catalog-pill" transition={SPRING} className="absolute -inset-[1.5px] rounded-full bg-ink" />}
                  <span className="relative">{cat}</span>
                </motion.button>
              );
            })}
          </div>
        </LayoutGroup>
        <div className="flex items-center gap-2.5 rounded-full border-[1.5px] border-border bg-white py-1.5 pr-1.5 pl-4 transition focus-within:border-ink focus-within:shadow-[0_0_0_4px_rgba(21,19,15,0.06)] lg:w-72">
          <Icon name="search" size={16} className="text-muted" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari produk..."
            aria-label="Cari produk"
            className="h-8 flex-1 bg-transparent text-sm outline-none placeholder:text-[#b0a898]"
          />
        </div>
      </div>

      {shown.length === 0 ? (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: EASE_OUT }}>
          <EmptyState message="Produk tidak ditemukan" icon="search">
            <button
              type="button"
              onClick={() => {
                setCategory("Semua");
                setQuery("");
              }}
              className="text-sm font-bold text-coral hover:underline"
            >
              Reset filter
            </button>
          </EmptyState>
        </motion.div>
      ) : (
        // popLayout: kartu yang keluar langsung dilepas dari grid, kartu lain bergeser mengisi tempatnya
        <motion.div layout className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} />
            ))}
          </AnimatePresence>
        </motion.div>
      )}

      {limit && filtered.length > limit && (
        <div className="mt-7 text-center">
          <Link
            to={moreLink}
            className="inline-flex items-center gap-1 rounded-full border-[1.5px] border-border bg-white px-5 py-2.5 text-sm font-bold text-ink hover:border-ink"
          >
            Lihat semua {filtered.length} produk <Icon name="chevron" size={14} />
          </Link>
        </div>
      )}
    </div>
  );
}
