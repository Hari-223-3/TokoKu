import { Router } from "express";
import db from "../db.js";
import { requireAuth, requireClient } from "../middleware/auth.js";
import { toProduct } from "./products.js";
import { keywordSearch } from "../utils/keywordSearch.js";

const router = Router();

// OpenRouter memakai format OpenAI (POST /chat/completions), jadi cukup fetch biasa.
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
// Model gratis (":free") karena akun OpenRouter masih free tier. Bisa diganti lewat OPENROUTER_MODEL di .env.
// Boleh lebih dari satu, dipisah koma: model pertama dicoba dulu; bila sedang penuh, error, atau jawabannya
// kosong/rusak, backend otomatis mencoba model berikutnya (model gratis cukup sering "naik-turun").
const DEFAULT_MODELS = "baidu/ernie-5.5-flash-preview:free,particle-ai/particle-1:free,inclusionai/ling-3.2-flash:free";
// Batas waktu TOTAL untuk semua percobaan model. Model gratis biasanya ±4 detik, saat ramai bisa ±20 detik.
const TIMEOUT_MS = 45_000;
const MAX_QUERY_LENGTH = 300;
const MAX_RECOMMENDATIONS = 3;

// ---------------------------------------------------------------------------
// Batas pemakaian per user, supaya kuota harian OpenRouter (free tier: 50 request/hari) tidak cepat habis:
// 10 permintaan per 10 menit.
// Disimpan di memori saja — hilang saat server restart, dan itu tidak masalah.
// ---------------------------------------------------------------------------
const RATE_LIMIT = 10;
const RATE_WINDOW_MS = 10 * 60 * 1000;
const requestTimes = new Map(); // userId -> waktu permintaan (ms) dalam jendela terakhir

function isRateLimited(userId) {
  const now = Date.now();
  const recent = (requestTimes.get(userId) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  const limited = recent.length >= RATE_LIMIT;
  if (!limited) recent.push(now);
  requestTimes.set(userId, recent);
  return limited;
}

const SYSTEM_PROMPT = `Kamu adalah asisten belanja TokoKu, toko fashion online di Indonesia.
Pembeli menulis apa yang mereka cari, misalnya acara, gaya, untuk siapa, atau budget.

Pilih paling banyak ${MAX_RECOMMENDATIONS} produk dari katalog yang diberikan, urutkan dari yang paling cocok.
- Hanya pakai produk dari katalog. Jangan mengarang produk, harga, atau stok.
- Jika pembeli menyebut budget, jangan sarankan produk yang harganya melebihi budget itu.
- "reason": satu kalimat singkat kenapa produk itu cocok untuk permintaan pembeli.
- "reply": 1-2 kalimat ramah yang merangkum saranmu.
- Jika tidak ada produk yang cocok, atau permintaannya tidak berhubungan dengan belanja di TokoKu,
  kosongkan "recommendations" dan jelaskan dengan sopan di "reply", sebutkan kategori yang tersedia.
Selalu jawab dalam Bahasa Indonesia.

Jawab HANYA dengan satu objek JSON, tanpa teks lain dan tanpa markdown, persis dengan bentuk ini:
{"reply": "...", "recommendations": [{"productId": 1, "reason": "..."}]}`;

// Model kadang membungkus JSON dengan ```json ... ``` atau menulis <think>...</think> lebih dulu.
// Ambil objek JSON dari "{" pertama sampai "}" terakhir; melempar error jika tidak ada JSON yang valid.
function parseAnswer(content) {
  const text = String(content ?? "").replace(/<think>[\s\S]*?<\/think>/g, "");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  const answer = JSON.parse(text.slice(start, end + 1));
  if (!Array.isArray(answer.recommendations)) throw new Error("recommendations bukan array");
  return answer;
}

const findAvailableProducts = db.prepare("SELECT * FROM products WHERE is_active = 1 AND stock > 0 ORDER BY id");

// Tanya satu model. Hasil: { answer } bila berhasil, atau { error } berisi alasan gagal:
//   "rate"   -> model sedang penuh / kuota habis (429)
//   "filter" -> permintaan diblokir filter konten
//   "fail"   -> error lain, timeout, atau jawaban kosong / bukan JSON
// Detail error hanya dicatat di log server; aplikasi cukup menerima pesan umum.
async function askModel(model, messages, timeoutMs) {
  let apiRes, data;
  try {
    apiRes = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      },
      body: JSON.stringify({
        model,
        messages,
        // beberapa model gratis adalah model "berpikir" yang wajib bernalar dulu sebelum menjawab:
        // nalarnya dibuat singkat & tidak ikut dikirim, dan jatah token cukup longgar agar jawabannya tidak terpotong
        max_tokens: 2048,
        reasoning: { effort: "low", exclude: true },
        // minta jawaban berupa JSON murni (diabaikan oleh model yang tidak mendukung; parseAnswer tetap jadi pengaman)
        response_format: { type: "json_object" },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
    data = await apiRes.json().catch(() => null);
  } catch (err) {
    // timeout atau server tidak bisa menghubungi OpenRouter
    console.error(`[AI] ${model}: tidak bisa dihubungi (${err.message})`);
    return { error: "fail" };
  }

  if (!apiRes.ok) {
    console.error(`[AI] ${model}: gagal (${apiRes.status}) ${data?.error?.metadata?.raw ?? data?.error?.message ?? ""}`);
    return { error: apiRes.status === 429 ? "rate" : "fail" };
  }

  const choice = data?.choices?.[0];
  if (choice?.finish_reason === "content_filter") return { error: "filter" };
  try {
    return { answer: parseAnswer(choice?.message?.content) };
  } catch {
    console.error(`[AI] ${model}: jawaban bukan JSON yang valid (finish_reason: ${choice?.finish_reason})`);
    return { error: "fail" };
  }
}

// POST /api/ai/recommend — client menulis kebutuhannya, AI memilih produk dari katalog.
// Body: { query }. Response: { reply, recommendations: [{ product, reason }] }
router.post("/recommend", requireAuth, requireClient, async (req, res) => {
  const query = String(req.body?.query ?? "").trim();
  if (!query) return res.status(400).json({ message: "Tulis dulu produk yang kamu cari" });
  if (query.length > MAX_QUERY_LENGTH) {
    return res.status(400).json({ message: `Permintaan maksimal ${MAX_QUERY_LENGTH} karakter` });
  }
  if (isRateLimited(req.user.id)) {
    return res.status(429).json({ message: "Terlalu banyak permintaan ke asisten AI. Coba lagi beberapa menit lagi." });
  }

  // Yang dikirim ke AI hanya data katalog — tidak ada data pribadi pembeli
  const products = findAvailableProducts.all();
  const catalog = products
    .map((p) => `#${p.id} | ${p.name} | ${p.category} | Rp ${p.price.toLocaleString("id-ID")} | ${p.description}`)
    .join("\n");
  const messages = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: `Katalog produk yang tersedia:\n${catalog}\n\nPermintaan pembeli:\n${query}` },
  ];

  // Tanpa API key tidak ada model yang dicoba, jadi langsung memakai pencarian kata kunci
  const models = process.env.OPENROUTER_API_KEY
    ? (process.env.OPENROUTER_MODEL || DEFAULT_MODELS)
        .split(",")
        .map((m) => m.trim())
        .filter(Boolean)
    : [];

  // Coba model satu per satu sampai ada yang menjawab dengan benar, dalam batas waktu total TIMEOUT_MS
  const deadline = Date.now() + TIMEOUT_MS;
  let answer = null;
  for (const model of models) {
    const remaining = deadline - Date.now();
    if (remaining < 2000) break;
    const result = await askModel(model, messages, remaining);
    if (result.answer) {
      answer = result.answer;
      break;
    }
    if (result.error === "filter") {
      return res.status(400).json({ message: "Asisten AI tidak bisa membantu permintaan ini. Coba tulis dengan kata lain." });
    }
  }

  // Cadangan (mock): OpenRouter gagal, kuota habis, atau belum diaktifkan
  if (!answer) {
    const { reply, picks } = keywordSearch(query, products);
    return res.json({
      reply,
      recommendations: picks.map(({ product, reason }) => ({ product: toProduct(product), reason })),
    });
  }

  // ID produk dari AI dicocokkan ulang dengan database: yang tidak ada, nonaktif, atau stoknya habis dibuang
  const byId = new Map(products.map((p) => [p.id, p]));
  const recommendations = [];
  for (const item of answer.recommendations) {
    const product = byId.get(Number(item?.productId));
    if (!product || recommendations.some((r) => r.product.id === product.id)) continue;
    recommendations.push({ product: toProduct(product), reason: String(item.reason ?? "") });
    if (recommendations.length === MAX_RECOMMENDATIONS) break;
  }

  res.json({ reply: String(answer.reply ?? ""), recommendations });
});

export default router;
