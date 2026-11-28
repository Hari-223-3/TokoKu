import Constants from "expo-constants";

// Alamat backend. Urutan prioritas:
// 1. EXPO_PUBLIC_API_URL di file .env (wajib diisi untuk backend yang sudah dideploy)
// 2. IP laptop yang menjalankan `npx expo start` + port 3000 — saat dibuka di Expo Go,
//    "localhost" berarti HP itu sendiri, jadi backend lokal dicari di laptop yang sama
// 3. localhost (emulator iOS / web)
function devServerApiUrl() {
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  return host ? `http://${host}:3000/api` : null;
}

export const API_URL = process.env.EXPO_PUBLIC_API_URL || devServerApiUrl() || "http://localhost:3000/api";

// Foto produk disimpan sebagai path relatif ("images/products/x.jpg") yang di-host oleh web di GitHub Pages
export const IMAGE_BASE_URL = process.env.EXPO_PUBLIC_IMAGE_BASE_URL || "https://hari-223-3.github.io/TokoKu/";

export function imageUri(imageUrl) {
  if (!imageUrl) return null;
  return /^https?:\/\//.test(imageUrl) ? imageUrl : `${IMAGE_BASE_URL}${imageUrl.replace(/^\//, "")}`;
}
