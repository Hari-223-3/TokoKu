import { createContext, useContext, useEffect, useState } from "react";
import { api, loadToken, saveToken, setUnauthorizedHandler } from "../api/client";

const AuthContext = createContext(null);

// Aplikasi mobile khusus pembeli (role client). Admin mengelola toko lewat web.
const ADMIN_MESSAGE = "Akun administrator hanya bisa dipakai di web admin TokoKu.";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // true selama sesi lama dipulihkan dari token yang tersimpan di HP
  const [restoring, setRestoring] = useState(true);
  // pesan untuk layar login, mis. sesi berakhir atau server tidak bisa dihubungi
  const [notice, setNotice] = useState("");

  useEffect(() => {
    // token ditolak server di tengah pemakaian -> keluar otomatis
    setUnauthorizedHandler(() => {
      saveToken(null);
      setUser(null);
      setNotice("Sesi login berakhir. Silakan masuk lagi.");
    });

    async function restore() {
      try {
        if (!(await loadToken())) return;
        const data = await api("/auth/me");
        if (data.user.role === "client") setUser(data.user);
        else await saveToken(null);
      } catch (err) {
        // 401 sudah ditangani handler di atas; selain itu biasanya server mati / beda Wi-Fi
        if (err.status !== 401) setNotice(err.message);
      } finally {
        setRestoring(false);
      }
    }
    restore();
  }, []);

  async function startSession({ token, user: loggedIn }) {
    if (loggedIn.role !== "client") throw new Error(ADMIN_MESSAGE);
    await saveToken(token);
    setNotice("");
    setUser(loggedIn);
  }

  // Melempar Error berisi pesan dari server jika gagal (mis. "Username atau password salah")
  async function login(username, password) {
    await startSession(await api("/auth/login", { method: "POST", body: { username: username.trim(), password } }));
  }

  // Daftar akun client baru, lalu langsung login dengan token dari server
  async function register({ name, username, password }) {
    await startSession(await api("/auth/register", { method: "POST", body: { name, username, password } }));
  }

  async function logout() {
    await saveToken(null);
    setUser(null);
  }

  const value = { user, restoring, notice, login, register, logout };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
