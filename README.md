# Rashqa Andrean Fitrah Sulaeman: Portfolio & Development Studio

Website portofolio dan promosi layanan pembuatan website/aplikasi dwibahasa (Bahasa Indonesia & English) milik **Rashqa Andrean Fitrah Sulaeman** (Full Stack & Mobile Developer).

## Tech Stack
- **Framework:** Astro + React Islands + TypeScript
- **3D & Motion:** React Three Fiber (`three`), GSAP (`ScrollTrigger`), Lenis, Motion
- **Styling:** Tailwind CSS v4 + Dual Theme (*Poster* default & *Noir*)
- **Database:** Supabase Postgres + Drizzle ORM (`postgres.js`)

## Menghubungkan ke Supabase & Menjalankan Lokal
1. Salin berkas environment:
   ```bash
   cp .env.example .env
   ```
2. Buka **Supabase Dashboard -> Project Settings -> Database -> Connection string (URI)** (Transaction Pooler port `6543` atau Direct `5432`), lalu tempel ke `DATABASE_URL` di `.env`.
3. Isi `ADMIN_PASSWORD` dan `ADMIN_SESSION_SECRET` di `.env` untuk login CMS `/admin`.
4. Dorong skema tabel (`site_content` dan `project_inquiries`) ke Supabase:
   ```bash
   bun run db:push
   ```
5. Jalankan server pengembangan:
   ```bash
   bun run dev
   ```
