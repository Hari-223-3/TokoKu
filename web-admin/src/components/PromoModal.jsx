import { useEffect } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { lockScroll } from "../lib/animation";
import Icon from "./Icon";

// Pop-up promosi sederhana (opsional di UTS) — hanya tampil untuk client setelah login.
// Dirender di dalam <AnimatePresence> (DashboardPage) sehingga punya animasi masuk & keluar.
export default function PromoModal({ onClose }) {
  // halaman di belakang modal tidak ikut ter-scroll
  useEffect(() => lockScroll(), []);

  // portal ke <body>: posisi fixed tidak terpengaruh transform animasi halaman di sekitarnya
  return createPortal(
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="promo-title">
      <motion.div
        className="absolute inset-0 bg-ink/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
      />
      <motion.div
        className="relative w-full max-w-sm overflow-hidden rounded-3xl bg-ivory shadow-[0_24px_60px_rgba(21,19,15,0.35)]"
        initial={{ opacity: 0, y: 40, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 320, damping: 26 } }}
        exit={{ opacity: 0, y: 24, scale: 0.95, transition: { duration: 0.2 } }}
      >
        <div className="relative h-40 overflow-hidden bg-ink">
          <div className="tk-blob-a absolute -top-8 -right-6 h-32 w-32 rounded-full bg-[radial-gradient(circle_at_30%_30%,#FF4E32,#B23018)]" />
          <div className="tk-blob-b absolute -bottom-12 -left-10 h-40 w-40 rounded-full bg-[radial-gradient(circle_at_60%_40%,#2F5D50,#15130F_70%)]" />
          <div className="relative flex h-full flex-col justify-end p-6">
            <span className="mb-1 text-[11px] font-bold tracking-[0.12em] text-ivory/60 uppercase">Promo AW / 26</span>
            <h2 id="promo-title" className="font-display text-[26px] leading-tight font-bold text-ivory">
              Gratis ongkir se-Indonesia
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup promo"
            className="absolute top-4 left-4 flex h-8 w-8 items-center justify-center rounded-full bg-ivory/15 text-ivory hover:bg-ivory/25"
          >
            <Icon name="close" size={14} strokeWidth={2} />
          </button>
        </div>
        <div className="p-6">
          <motion.p
            className="mb-5 text-sm leading-relaxed text-muted"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0, transition: { delay: 0.15 } }}
          >
            Belanja minimal <b className="text-ink">Rp500.000</b> dan nikmati gratis ongkir ke seluruh Indonesia. Berlaku sampai akhir bulan.
          </motion.p>
          <motion.button
            type="button"
            onClick={onClose}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.97 }}
            className="h-12 w-full rounded-full bg-ink text-[15px] font-bold text-ivory transition-colors hover:bg-ink-hover"
          >
            Mulai belanja
          </motion.button>
        </div>
      </motion.div>
    </div>,
    document.body
  );
}
