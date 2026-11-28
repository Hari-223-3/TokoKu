import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { lockScroll } from "../lib/animation";
import { Spinner } from "./LoadingSpinner";
import Icon from "./Icon";

// Dialog konfirmasi untuk aksi berisiko (mis. hapus produk).
// Render di dalam <AnimatePresence> agar animasi keluarnya jalan:
//   <AnimatePresence>{open && <ConfirmDialog ... />}</AnimatePresence>
export default function ConfirmDialog({
  title,
  children,
  confirmLabel = "Hapus",
  busy = false,
  error = "",
  onConfirm,
  onCancel,
}) {
  const cancelRef = useRef(null);
  // nilai terbaru dibaca lewat ref, supaya efek di bawah cukup dipasang sekali saat dialog dibuka
  const latest = useRef({ busy, onCancel });
  latest.current = { busy, onCancel };

  useEffect(() => {
    // fokus awal ke "Batal" supaya Enter tidak langsung menghapus
    cancelRef.current?.focus();
    const onKey = (e) => {
      if (e.key === "Escape" && !latest.current.busy) latest.current.onCancel();
    };
    window.addEventListener("keydown", onKey);
    const unlock = lockScroll();
    return () => {
      window.removeEventListener("keydown", onKey);
      unlock();
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title">
      <motion.div
        className="absolute inset-0 bg-ink/55 backdrop-blur-[2px]"
        onClick={busy ? undefined : onCancel}
        aria-hidden="true"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
      />
      <motion.div
        className="relative w-full max-w-sm rounded-3xl bg-ivory p-6 shadow-[0_24px_60px_rgba(21,19,15,0.35)]"
        initial={{ opacity: 0, y: 30, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 360, damping: 28 } }}
        exit={{ opacity: 0, y: 16, scale: 0.96, transition: { duration: 0.18 } }}
      >
        <span className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#FBE3DC] text-coral">
          <Icon name="trash" size={20} />
        </span>
        <h2 id="confirm-title" className="mb-2 font-display text-xl font-bold text-ink">
          {title}
        </h2>
        <div className="text-sm leading-relaxed text-muted">{children}</div>

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-[#FBE3DC] px-3.5 py-2.5 text-[13px] font-semibold text-[#A83A21]">
            {error}
          </p>
        )}

        <div className="mt-6 flex gap-2.5">
          <button
            ref={cancelRef}
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="h-11 flex-1 rounded-full border-[1.5px] border-border text-sm font-bold text-ink transition-colors hover:border-ink hover:bg-ivory-alt disabled:opacity-50"
          >
            Batal
          </button>
          <motion.button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            whileTap={{ scale: 0.97 }}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-coral text-sm font-bold text-ivory transition-colors hover:bg-coral-hover disabled:opacity-70"
          >
            {busy && <Spinner />}
            {busy ? "Memproses..." : confirmLabel}
          </motion.button>
        </div>
      </motion.div>
    </div>,
    document.body
  );
}

// Notifikasi singkat di pojok bawah layar. Render di dalam <AnimatePresence>.
export function Toast({ children }) {
  return createPortal(
    <motion.div
      role="status"
      initial={{ opacity: 0, y: 24, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 400, damping: 30 } }}
      exit={{ opacity: 0, y: 16, transition: { duration: 0.2 } }}
      className="fixed bottom-5 left-1/2 z-50 flex max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-2.5 rounded-full bg-ink px-5 py-3 text-[13px] font-semibold text-ivory shadow-[0_14px_30px_rgba(21,19,15,0.3)]"
    >
      <Icon name="check" size={15} className="shrink-0 text-coral" />
      {children}
    </motion.div>,
    document.body
  );
}
