# J News Tracker

Website pemantau berita (direktori sumber + peringkas/analis artikel berbasis Claude).

## Struktur
- index.html — tampilan website
- netlify/functions/summarize.mjs — backend yang memanggil Claude API
- netlify.toml — konfigurasi Netlify

## Cara deploy (Netlify)
1. Buat repo di GitHub, unggah seluruh isi folder ini.
2. Di netlify.com: Add new site > Import an existing project > pilih repo tadi.
3. Site configuration > Environment variables > tambah:
   - ANTHROPIC_API_KEY = API key dari console.anthropic.com
   - (opsional) CLAUDE_MODEL = model lain jika mau
4. Deploy. Selesai. Domain sendiri bisa disambungkan di Domain management.

## Keamanan
- Jangan menaruh API key di index.html. Key hanya boleh ada di Environment variables.
- Atur batas pengeluaran (spend limit) di console.anthropic.com agar tagihan aman.
