// Pusat konfigurasi animasi TokoKu.
//  - Lenis  : smooth scroll untuk seluruh halaman (menggantikan scroll bawaan browser yang terasa "patah")
//  - GSAP   : animasi berbasis timeline & scroll (hero, reveal section, parallax, angka berjalan)
//  - Motion : animasi komponen React (modal, drawer, filter katalog) -> dipakai langsung di komponennya
//
// Lenis digerakkan oleh ticker GSAP supaya scroll halus & ScrollTrigger selalu sinkron di frame yang sama.
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// Kurva easing yang dipakai bersama di GSAP & Motion agar gerakannya terasa satu "bahasa"
export const EASE_OUT = [0.2, 0.7, 0.3, 1];
export const SPRING = { type: "spring", stiffness: 380, damping: 32, mass: 0.9 };

// Media query untuk gsap.matchMedia(): animasi dekoratif hanya jalan bila user tidak memilih "kurangi animasi"
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";

let lenis = null;

export function getLenis() {
  return lenis;
}

// Dipanggil sekali dari <SmoothScroll /> di App. Mengembalikan fungsi cleanup.
export function initSmoothScroll() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};

  lenis = new Lenis({
    lerp: 0.09, // makin kecil makin "licin"
    wheelMultiplier: 1,
    touchMultiplier: 1.2,
    // anchors dibiarkan mati: HashRouter memakai "#/..." sebagai route, bukan anchor section
  });

  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time) => lenis?.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  // Tinggi halaman sering berubah (katalog selesai dimuat, filter, pindah view) ->
  // hitung ulang posisi trigger GSAP agar reveal & parallax tidak meleset.
  let refreshTimer;
  const observer = new ResizeObserver(() => {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 150);
  });
  observer.observe(document.body);

  return () => {
    clearTimeout(refreshTimer);
    observer.disconnect();
    gsap.ticker.remove(tick);
    lenis?.destroy();
    lenis = null;
  };
}

// Kunci scroll halaman selama komponen ini terpasang (modal / drawer terbuka).
export function lockScroll() {
  lenis?.stop();
  const prevOverflow = document.documentElement.style.overflow;
  document.documentElement.style.overflow = "hidden";
  return () => {
    document.documentElement.style.overflow = prevOverflow;
    lenis?.start();
  };
}

export { gsap, ScrollTrigger, useGSAP };
