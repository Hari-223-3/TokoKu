import { useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { useAuth } from "../context/AuthContext";
import { EASE_OUT } from "../lib/animation";
import Navbar from "./Navbar";

// Layout untuk halaman toko (setelah login)
export default function Layout({ children }) {
  const { isAdmin } = useAuth();
  const { pathname, search } = useLocation();

  return (
    <div className="min-h-screen bg-ivory">
      <Navbar />
      <main className={isAdmin ? "lg:pl-[244px]" : ""}>
        {/* key: setiap pindah halaman / view dashboard, isinya masuk dengan fade + naik sedikit */}
        <motion.div
          key={pathname + search}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE_OUT }}
          className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8"
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
}
