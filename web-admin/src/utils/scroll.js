// Scroll halus ke posisi / section tertentu.
// Animasinya dikerjakan Lenis (lihat lib/animation.js) sehingga menyatu dengan smooth scroll halaman:
// tidak "melawan" scroll user, dan langsung berhenti bila user memutar mouse / menyentuh layar.
import { getLenis } from "../lib/animation";

// Atur kecepatan di sini (detik). Jarak jauh sedikit lebih lama, tapi tetap dibatasi.
const MIN_DURATION = 0.9;
const MAX_DURATION = 1.6;

// Kurva "ease-in-out": mulai pelan, cepat di tengah, melambat saat hampir sampai
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function smoothScrollTo(targetY) {
  const lenis = getLenis();
  // tinggi halaman bisa baru saja berubah (mis. katalog selesai dimuat) -> minta Lenis mengukur ulang dulu
  lenis?.resize();
  const maxY = document.documentElement.scrollHeight - window.innerHeight;
  const endY = Math.max(0, Math.min(targetY, maxY));

  // Lenis tidak aktif bila user memilih "kurangi animasi" di sistem operasi -> lompat langsung
  if (!lenis) {
    window.scrollTo(0, endY);
    return;
  }

  const distance = Math.abs(endY - window.scrollY);
  const duration = Math.min(MAX_DURATION, Math.max(MIN_DURATION, distance * 0.0004));
  lenis.scrollTo(endY, { duration, easing: easeInOutCubic });
}

// Scroll ke elemen berdasarkan id, berhenti tepat di bawah header yang sticky
export function smoothScrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const headerHeight = document.querySelector("header")?.offsetHeight ?? 0;
  smoothScrollTo(el.getBoundingClientRect().top + window.scrollY - headerHeight);
}
