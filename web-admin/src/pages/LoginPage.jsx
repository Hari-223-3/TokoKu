import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ErrorAlert } from "../components/FormField";
import { Spinner } from "../components/LoadingSpinner";
import Icon from "../components/Icon";
import Logo from "../components/Logo";

// Aturan sama dengan POST /api/auth/register di backend
function validateRegister({ name, username, password }) {
  const errors = {};
  if (!name.trim()) errors.name = "Nama wajib diisi";
  if (!username.trim()) errors.username = "Username wajib diisi";
  else if (username.trim().length < 3) errors.username = "Username minimal 3 karakter";
  else if (!/^[a-zA-Z0-9_.]+$/.test(username.trim())) errors.username = "Hanya huruf, angka, titik, dan garis bawah";
  if (!password) errors.password = "Password wajib diisi";
  else if (password.length < 6) errors.password = "Password minimal 6 karakter";
  return errors;
}

// mode "login" (#/login) atau "register" (#/daftar) — tampilan sama, isian form berbeda
export default function LoginPage({ mode = "login" }) {
  const { login, register } = useAuth();
  const isRegister = mode === "register";
  // diteruskan saat pindah login <-> daftar, agar client tetap diarahkan ke form pesanan produk yang dipilih
  const location = useLocation();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    let errors = {};
    if (isRegister) {
      errors = validateRegister({ name, username, password });
    } else {
      if (!username.trim()) errors.username = "Username wajib diisi";
      if (!password) errors.password = "Password wajib diisi";
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      // Jika berhasil, GuestRoute otomatis mengarahkan ke halaman berikutnya
      if (isRegister) await register({ name: name.trim(), username: username.trim(), password });
      else await login(username, password);
    } catch (err) {
      // pesan dari server, mis. "Username atau password salah" / "Username sudah dipakai"
      setLoading(false);
      setError(err.message);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-ivory lg:flex-row">
      {/* Hero gelap dengan gradient blob */}
      <div className="relative h-[300px] shrink-0 overflow-hidden bg-ink lg:h-auto lg:flex-1">
        <div className="tk-blob-a absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#E8472C] opacity-80 blur-[90px] lg:-top-40 lg:-right-40 lg:h-[560px] lg:w-[560px]" />
        <div className="tk-blob-b absolute -bottom-32 -left-32 h-80 w-80 rounded-full bg-[#2F7A63] opacity-60 blur-[100px] lg:-bottom-48 lg:-left-48 lg:h-[640px] lg:w-[640px]" />

        <div className="relative flex h-full flex-col justify-between px-6 pt-7 pb-12 lg:p-14">
          <div className="flex items-center justify-between">
            <Link to="/" title="Ke beranda TokoKu">
              <Logo size={38} textClassName="text-[22px] text-ivory" />
            </Link>
            <span className="rounded-full border border-ivory/30 px-2.5 py-1 text-[11px] tracking-[0.12em] text-ivory/60 uppercase">AW / 26</span>
          </div>
          <h2 className="max-w-[260px] font-display text-[30px] leading-[1.08] font-bold text-ivory lg:max-w-md lg:text-[56px]">
            Tampil keren, mulai hari ini.
          </h2>
        </div>
      </div>

      {/* Bottom sheet (mobile) / panel kanan (desktop) */}
      <div className="relative -mt-7 flex flex-1 justify-center rounded-t-[28px] bg-ivory px-6 pt-7 pb-8 shadow-[0_-12px_30px_rgba(21,19,15,0.08)] lg:mt-0 lg:max-w-[560px] lg:items-center lg:rounded-none lg:px-16 lg:shadow-none">
        <div className="tk-fade-up w-full max-w-sm">
          <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-border lg:hidden" />

          <h1 className="mb-1 font-display text-[26px] font-bold text-ink">{isRegister ? "Buat akun baru" : "Selamat datang"}</h1>
          <p className="mb-6 text-sm leading-relaxed text-muted">
            {isRegister
              ? "Daftar sebagai pelanggan untuk memesan produk dan melacak pengiriman."
              : "Masuk untuk memesan produk, melacak pesanan, atau mengelola toko."}
          </p>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
            {isRegister && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="name" className="text-xs font-semibold text-ink">
                  Nama lengkap
                </label>
                <input
                  id="name"
                  type="text"
                  autoComplete="name"
                  placeholder="mis. Budi Santoso"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.name)}
                  className="tk-input h-12"
                />
                {fieldErrors.name && <p className="text-xs font-semibold text-coral">{fieldErrors.name}</p>}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="username" className="text-xs font-semibold text-ink">
                Username
              </label>
              <input
                id="username"
                type="text"
                autoComplete="username"
                placeholder="mis. budi"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                aria-invalid={Boolean(fieldErrors.username)}
                className="tk-input h-12"
              />
              {fieldErrors.username && <p className="text-xs font-semibold text-coral">{fieldErrors.username}</p>}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="password" className="text-xs font-semibold text-ink">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.password)}
                  className="tk-input h-12 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                  className="absolute top-1/2 right-3.5 -translate-y-1/2 text-muted hover:text-ink"
                >
                  <Icon name={showPassword ? "eyeOff" : "eye"} size={18} />
                </button>
              </div>
              {fieldErrors.password && <p className="text-xs font-semibold text-coral">{fieldErrors.password}</p>}
            </div>

            <ErrorAlert>{error}</ErrorAlert>

            <button
              type="submit"
              disabled={loading}
              className="mt-1.5 flex h-[52px] items-center justify-center gap-2 rounded-full bg-ink text-[15px] font-bold text-ivory transition hover:-translate-y-px hover:bg-ink-hover disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Spinner /> {isRegister ? "Mendaftar..." : "Memeriksa..."}
                </>
              ) : isRegister ? (
                "Daftar"
              ) : (
                "Masuk"
              )}
            </button>
          </form>

          <p className="mt-4 text-center text-[13px] text-muted">
            {isRegister ? "Sudah punya akun? " : "Belum punya akun? "}
            <Link to={isRegister ? "/login" : "/daftar"} state={location.state} className="font-bold text-coral hover:underline">
              {isRegister ? "Masuk" : "Daftar"}
            </Link>
          </p>

          <div className="mt-7 flex justify-center gap-5 text-[13px] font-semibold text-muted">
            <Link to="/" className="hover:text-ink hover:underline">
              ← Beranda
            </Link>
            <Link to="/about" className="hover:text-ink hover:underline">
              About Us
            </Link>
            <Link to="/katalog" className="hover:text-ink hover:underline">
              Lihat katalog
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
