// Cadangan (mock) asisten AI: mencari kata kunci di katalog, tanpa memanggil layanan luar.

// Kata dalam pertanyaan -> kata lain yang ikut dicari di katalog
const SYNONYMS = {
  kondangan: ["dress", "blouse", "formal"],
  pesta: ["dress", "satin"],
  kerja: ["formal", "oxford", "polo"],
  kantor: ["formal", "oxford", "polo"],
  kantoran: ["formal", "oxford", "polo"],
  dingin: ["hangat", "jaket", "mantel", "sweater"],
  panas: ["adem", "ringan"],
  santai: ["hoodie", "sneakers", "harian"],
};

const WOMEN = ["wanita", "cewek", "perempuan", "ibu", "istri"];
const MEN = ["pria", "cowok", "ayah", "bapak", "suami"];
const IGNORED = ["untuk", "yang", "dan", "atau", "dengan", "budget", "harga", "ribu", "juta", "mau", "cari"];

const toWords = (text) => text.toLowerCase().match(/[a-z]+/g) ?? [];

// "500 ribu", "500rb", "1,5 juta", "Rp 300.000" -> angka rupiah (null jika tidak disebut)
export function parseBudget(query) {
  const text = query.toLowerCase();
  const short = text.match(/(\d+(?:[.,]\d+)?)\s*(juta|jt|ribu|rb|k)\b/);
  if (short) {
    const unit = short[2] === "juta" || short[2] === "jt" ? 1_000_000 : 1_000;
    return Number(short[1].replace(",", ".")) * unit;
  }
  const full = text.match(/\d{1,3}(?:\.\d{3})+|\d{5,}/);
  return full ? Number(full[0].replaceAll(".", "")) : null;
}

export function keywordSearch(query, products, limit = 3) {
  const words = toWords(query).filter((w) => w.length > 2 && !IGNORED.includes(w));
  const terms = new Set(words.flatMap((w) => [w, ...(SYNONYMS[w] ?? [])]));
  const budget = parseBudget(query);

  let excluded = null;
  if (words.some((w) => WOMEN.includes(w))) {
    terms.add("wanita");
    excluded = "Pakaian Pria";
  } else if (words.some((w) => MEN.includes(w))) {
    terms.add("pria");
    excluded = "Pakaian Wanita";
  }

  const matches = products
    .filter((p) => p.category !== excluded && (!budget || p.price <= budget))
    .map((product) => {
      // Dicocokkan per kata utuh, supaya "tas" tidak cocok dengan "atas"
      const name = toWords(product.name);
      const category = toWords(product.category);
      const description = toWords(product.description);
      let score = 0;
      const found = [];
      for (const term of terms) {
        const points = name.includes(term) ? 3 : category.includes(term) ? 2 : description.includes(term) ? 1 : 0;
        if (points) found.push(term);
        score += points;
      }
      return { product, score, found };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score || a.product.price - b.product.price)
    .slice(0, limit);

  return {
    reply: matches.length
      ? "Asisten AI sedang tidak tersedia, jadi ini hasil pencarian kata kunci di katalog."
      : "Asisten AI sedang tidak tersedia dan tidak ada produk yang cocok. Coba kata kunci lain, mis. dress, sepatu, atau jaket.",
    picks: matches.map(({ product, found }) => ({
      product,
      reason: `Cocok dengan kata: ${found.slice(0, 3).join(", ")}.`,
    })),
  };
}