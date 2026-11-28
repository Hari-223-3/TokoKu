import { HashRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { MotionConfig } from "motion/react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { DataProvider } from "./context/DataContext";
import Layout from "./components/Layout";
import PublicLayout from "./components/PublicLayout";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import FormPage from "./pages/FormPage";
import LoadingSpinner from "./components/LoadingSpinner";
import SmoothScroll from "./components/SmoothScroll";

// Ditampilkan sebentar saat sesi login dipulihkan dari token setelah refresh
function SessionLoading() {
  return (
    <div className="min-h-screen bg-ivory">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8">
        <LoadingSpinner text="Memulihkan sesi..." />
      </div>
    </div>
  );
}

// Halaman toko yang butuh login: jika belum login, arahkan ke /login
// (atau ke beranda jika user baru saja logout)
function ProtectedRoute({ children }) {
  const { user, loggedOut, restoring } = useAuth();
  if (restoring) return <SessionLoading />;
  if (!user) return <Navigate to={loggedOut ? "/" : "/login"} replace />;
  return <Layout>{children}</Layout>;
}

// Jika sudah login, halaman login tidak ditampilkan lagi.
// Client yang datang dari tombol "Pesan" di katalog langsung diarahkan ke form pesanan produk itu.
function GuestRoute({ children }) {
  const { user, restoring } = useAuth();
  const location = useLocation();
  if (restoring) return <SessionLoading />;
  if (user) {
    const from = user.role === "client" ? location.state?.from : null;
    return <Navigate to={from ?? "/dashboard"} replace />;
  }
  return children;
}

export default function App() {
  return (
    // reducedMotion="user": animasi Motion otomatis dikurangi bila OS diset "kurangi animasi"
    <MotionConfig reducedMotion="user">
      <SmoothScroll />
      <AuthProvider>
        <DataProvider>
          {/* HashRouter dipakai agar refresh halaman tidak 404 di GitHub Pages */}
          <HashRouter>
            <Routes>
              {/* Area publik — satu halaman: Beranda, Katalog, About Us.
                  /katalog dan /about membuka halaman yang sama lalu scroll ke section-nya. */}
              {["/", "/katalog", "/about"].map((path) => (
                <Route key={path} path={path} element={<PublicLayout promo><HomePage /></PublicLayout>} />
              ))}

              {/* Area toko — login lewat backend (JWT) */}
              {/* key: isian & pesan error di-reset saat pindah antara login dan daftar */}
              <Route path="/login" element={<GuestRoute><LoginPage key="login" /></GuestRoute>} />
              <Route path="/daftar" element={<GuestRoute><LoginPage key="register" mode="register" /></GuestRoute>} />
              <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
              <Route path="/form" element={<ProtectedRoute><FormPage /></ProtectedRoute>} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </HashRouter>
        </DataProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
