// Backend J News Tracker: menyimpan API key di server (env var), bukan di browser.
const PROMPTS = {
  ringkas: "Ringkas artikel berikut dalam 5 poin singkat bahasa Indonesia. Pisahkan fakta dari klaim pihak tertentu.",
  hi: "Analisis artikel berikut dengan sudut pandang Hubungan Internasional, dalam bahasa Indonesia: (1) aktor utama, (2) kepentingan masing-masing, (3) teori HI yang relevan (realisme, liberalisme, konstruktivisme) dan alasannya, (4) dampak potensial bagi Indonesia/ASEAN. Jangan menambahkan fakta di luar teks; tandai jika butuh verifikasi.",
  kredibel: "Nilai kredibilitas artikel berikut dalam bahasa Indonesia: jenis sumber yang dikutip, klaim yang belum terverifikasi, indikasi framing atau bias, dan apa yang perlu dicek silang. Beri saran sumber pembanding secara umum.",
  tanya: "Dari artikel berikut, buat 5 pertanyaan diskusi tingkat mahasiswa HI dan satu kerangka esai singkat, dalam bahasa Indonesia."
};

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json" } });

// Pembatas sederhana per IP (per instance server): maks 10 permintaan per menit.
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter((t) => now - t < 60000);
  arr.push(now);
  hits.set(ip, arr);
  return arr.length > 10;
}

export default async (req, context) => {
  if (req.method !== "POST") return json({ error: "Metode tidak diizinkan" }, 405);
  if (!process.env.ANTHROPIC_API_KEY) return json({ error: "API key belum diatur di server" }, 500);
  if (limited(context?.ip || "anon")) return json({ error: "Terlalu banyak permintaan, tunggu sebentar." }, 429);

  let body;
  try { body = await req.json(); } catch { return json({ error: "Permintaan tidak valid" }, 400); }
  const mode = PROMPTS[body?.mode] ? body.mode : "ringkas";
  const text = String(body?.text || "").slice(0, 12000);
  if (text.length < 80) return json({ error: "Teks artikel terlalu pendek" }, 400);

  const prompt = PROMPTS[mode] + "\nBalas dengan teks polos tanpa markdown, pakai penomoran sederhana.\n\nARTIKEL:\n" + text;

  try {
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: process.env.CLAUDE_MODEL || "claude-sonnet-5-5",
        max_tokens: 1000,
        messages: [{ role: "user", content: prompt }]
      })
    });
    const data = await r.json();
    if (!r.ok) return json({ error: "Layanan AI sedang bermasalah, coba lagi." }, 502);
    const out = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n");
    return json({ text: out });
  } catch {
    return json({ error: "Gagal menghubungi layanan AI." }, 502);
  }
};

export const config = { path: "/api/summarize" };
