import * as SecureStore from "expo-secure-store";
import { API_URL } from "../config";

const TOKEN_KEY = "tokoku_token";

// Token JWT disimpan terenkripsi di HP (SecureStore), pengganti localStorage di web.
// Disalin juga ke variabel agar tidak perlu dibaca ulang di setiap request.
let token = null;
let onUnauthorized = null;

export async function loadToken() {
  token = await SecureStore.getItemAsync(TOKEN_KEY);
  return token;
}

export async function saveToken(value) {
  token = value;
  if (value) await SecureStore.setItemAsync(TOKEN_KEY, value);
  else await SecureStore.deleteItemAsync(TOKEN_KEY);
}

// Dipanggil saat server menolak token (kedaluwarsa / tidak valid), dipakai AuthContext untuk logout otomatis
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

// Pembungkus fetch: menambah header Authorization, mengubah body ke JSON,
// dan melempar Error berisi pesan dari server ({ message }) jika gagal. Sama dengan web-admin/src/api/client.js.
export async function api(path, { method = "GET", body } = {}) {
  const sentToken = token;
  const headers = {};
  if (sentToken) headers.Authorization = `Bearer ${sentToken}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error(`Tidak dapat terhubung ke server (${API_URL}). Pastikan backend berjalan dan HP satu Wi-Fi dengan laptop.`);
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && sentToken) onUnauthorized?.();
    const error = new Error(data?.message ?? `Terjadi kesalahan (kode ${res.status})`);
    error.status = res.status;
    throw error;
  }
  return data;
}
