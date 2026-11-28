import { useEffect } from "react";
import { initSmoothScroll } from "../lib/animation";

// Menyalakan Lenis untuk seluruh aplikasi. Tidak merender apa pun.
export default function SmoothScroll() {
  useEffect(() => initSmoothScroll(), []);
  return null;
}
