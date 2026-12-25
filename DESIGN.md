# DESIGN.md: Rashqa Andrean Fitrah Sulaeman Portfolio & Studio (v2.0)

## 1. Identity & Positioning
- **Owner:** Rashqa Andrean Fitrah Sulaeman (`@rasshqa`)
- **Role:** Full Stack Web & Mobile Developer, Public Speaker, Published Author
- **Institution:** SMK Negeri 1 Cianjur (Jurusan PPLG - RPL)
- **Primary Goal:** Mempromosikan jasa pembuatan website dan aplikasi kustom kepada calon klien (lokal maupun internasional), sekaligus menampilkan rekam jejak teknis, kepemimpinan, debat, dan literasi untuk HRD/perekrut.
- **Languages:** Bilingual penuh (Bahasa Indonesia & English) dengan peralihan instan.

## 2. Design Read & Liveliness Dials
Reading this as: Bilingual developer studio & interactive 3D portfolio website for prospective web/app clients and tech recruiters, in a *Fight Club* scanline-noir & olive-parchment maroon cinema aesthetic with interactive WebGL objects, dial ENERGY 3 / RHYTHM 3 / MOTION 3.

- **Dial:** `ENERGY 3 / RHYTHM 3 / MOTION 3`
- **ENERGY 3 (Bold):** Tipografi poster *condensed bold italic* ala judul *Fight Club* dipadukan aksen *italic serif* kontras, garis *horizontal CRT scanlines* tipis, serta warna marun darah yang tegas.
- **RHYTHM 3 (Varied & Interactive):** Setiap babak menyajikan pengalaman visual yang berbeda sesuai fungsinya:
  1. **Scene 01 (Hero):** Potret interaktif *Cursor-Following Liquid Mask Reveal* (menyingkap lapisan Persona 02 tepat di bawah sorotan kursor dengan distorsi *liquid* dan kilatan *flash*).
  2. **Scene 02 (Identity Lanyard):** Kartu ID 3D interaktif yang menggantung dengan simulasi fisika tali menggunakan React Three Fiber (dapat ditarik, diayun, dan dibalik).
  3. **Scene 03 (Services):** Indeks layanan editorial bernomor dengan sistem konsultasi ruang lingkup proyek.
  4. **Scene 04 (Works & GitHub):** Ruang studi kasus proyek dipadukan telemetri repositori langsung dari GitHub REST API (`@rasshqa`).
  5. **Scene 05 (3D Mechanical Keycap Skills):** Papan tombol mekanikal 3D interaktif menggunakan React Three Fiber untuk mengeksplorasi keahlian bahasa, framework, database, dan server Rashqa (dilengkapi kontrol klik, sentuh, dan tombol keyboard).
  6. **Scene 06 (Books A5 & Dossier):** Pameran buku berbingkai proporsi A5 presisi (`148:210`) dan lini masa terfilter.
  7. **Scene 07 (Project Brief):** Formulir konsultasi proyek terhubung ke Neon Postgres + halaman `/cv` siap cetak PDF.
- **MOTION 3 (Choreographed & GPU-Conscious):**
  - **Lenis + GSAP ScrollTrigger:** Mengatur *smooth scroll* desktop dan koreografi *reveal* berbasis GPU.
  - **React Three Fiber (WebGL):** Diterapkan khusus pada dua objek interaktif utama (3D Lanyard Badge dan 3D Mechanical Keyboard Skills) yang dimuat secara *lazy* (`client:visible`) serta menghentikan siklus render saat berada di luar layar agar baterai dan performa HP maupun laptop HRD tetap ringan.
  - **Motion (`motion/react`):** Mengatur transisi state UI pada laci menu, akordeon layanan, dan filter prestasi.

## 3. Fight Club Maroon & Olive Parchment Palette (Verified WCAG AA/AAA)
Palet diturunkan langsung dari poster referensi *Fight Club* (tinta noir, *aged olive parchment*, *cold steel slate*) ditambah sentuhan **Marun** sesuai arahan pemilik.

### Mode Gelap Default: "Noir Scanline & Maroon"
- **Background Primary (`--bg-primary`):** `#0B0D0C` (Tinta hitam noir dingin)
- **Surface Elevated (`--bg-surface`):** `#141819` (Panel seluloid *cold slate*)
- **Text Primary (`--text-primary`):** `#E4E2D0` (Putih tulang *olive parchment*; rasio `14.94:1` pada `#0B0D0C`, `13.70:1` pada `#141819` -> PASS AAA)
- **Text Secondary (`--text-muted`):** `#A4ACA9` (Kabut *cold slate*; rasio `8.40:1` pada `#0B0D0C`, `7.71:1` pada `#141819` -> PASS AAA)
- **Interactive Border (`--border-strong`):** `#6B787B` (Baja dingin; rasio `4.27:1` pada `#0B0D0C`, `3.91:1` pada `#141819` -> PASS non-text 3:1)
- **Maroon Fill (`--accent-fill`) & Contrast Text (`--accent-contrast`):** `#8A1C2B` (Marun pekat) dengan teks `#F5F3E6` (rasio `8.26:1` -> PASS AAA)
- **Maroon Text Highlight (`--accent`):** `#E05A6D` (Tinta marun terang untuk label teks kecil di latar gelap; rasio `5.43:1` pada `#0B0D0C`, `4.98:1` pada `#141819` -> PASS AA)

### Mode Terang: "Poster Olive Parchment & Deep Maroon"
Mengadopsi warna kertas poster *Fight Club* siang hari dengan garis scanline halus dan tinta marun tua.
- **Background Primary (`--bg-primary`):** `#DFDEC9` (Kertas *olive parchment* poster)
- **Surface Elevated (`--bg-surface`):** `#D2D1BA` (Permukaan kartu arsip)
- **Text Primary (`--text-primary`):** `#0E100F` (Tinta cetak noir; rasio `14.03:1` pada `#DFDEC9`, `12.34:1` pada `#D2D1BA` -> PASS AAA)
- **Text Secondary (`--text-muted`):** `#3D4648` (Arang *slate* tua; rasio `7.12:1` pada `#DFDEC9`, `6.26:1` pada `#D2D1BA` -> PASS AA/AAA)
- **Interactive Border (`--border-strong`):** `#586366` (Rasio `4.55:1` pada `#DFDEC9`, `4.00:1` pada `#D2D1BA` -> PASS non-text 3:1)
- **Maroon Accent & Fill (`--accent` & `--accent-fill`):** `#7A1624` (Marun darah tua; rasio teks `7.84:1` pada `#DFDEC9`, `6.90:1` pada `#D2D1BA`, serta teks tombol `#F7F6EC` di atas `#7A1624` memiliki rasio `9.83:1` -> PASS AAA)

## 4. Typography System
- **Poster Display (`Anton` slanted `-10deg`):** Menyamai karakter huruf padat, berat, dan miring pada tulisan `FIGHT` di poster *Fight Club* referensi.
- **Industrial Sub-Display (`Chakra Petch` Bold / Italic):** Menyamai karakter geometris tajam bergaya industrial pada tulisan `CLUB` di poster referensi.
- **Body & UI (`IBM Plex Sans`):** Bersih, ringkas, dan tidak bertele-tele untuk prinsip *show, don't tell*.
- **Technical Codes (`JetBrains Mono`):** Khusus penanda indeks adegan, simbol elemen `Ra`, dan label spesifikasi teknis.

## 5. Identity Motif
- **Horizontal 35mm Scanlines + Smudge Accent:** Tekstur garis horizontal tipis statis seperti cetakan poster *Fight Club* berpadu bayangan *cold slate* dan blok marun tegas.
- **Element Symbol `[Ra]` & Reel Scene Codes:** Menyatukan kecintaan pada *Breaking Bad* dan ketegasan penyuntingan film *Fight Club*.

## 6. One-Line Reasons for Major Design Decisions
- **Why this color palette:** Menerjemahkan langsung kertas *olive parchment*, bayangan *cold slate*, dan tinta hitam dari poster *Fight Club* pilihan pemilik dengan tambahan aksen marun yang lulus uji kontras WCAG AA/AAA.
- **Why this layout:** Menempatkan interaksi tercepat (masking potret kursor) di pembuka, lalu mendistribusikan dua adegan 3D berat (Lanyard dan Keyboard Skills) secara terpisah dengan *lazy hydration* agar kecepatan muat awal tetap instan.
- **Why this typography:** Menggabungkan *Barlow Condensed Italic* ala poster *Fight Club* dengan *Instrument Serif Italic* untuk judul dramatis tanpa mengorbankan keterbacaan teks utama memakai *Plus Jakarta Sans*.
- **Why this spacing:** Memberi ruang kanvas yang cukup bagi elemen interaktif 3D dan potret kursor agar tidak bertabrakan dengan tombol navigasi maupun teks di layar mobile.
- **Why selective 3D objects instead of full-screen WebGL:** Membatasi WebGL hanya pada kartu Lanyard identitas dan papan tombol Mechanical Keyboard sehingga memberi pengalaman 3D yang berkesan tanpa membebani perangkat HRD.
- **Why custom geometric marks:** Menghindari ikon dekoratif generik agar fokus visual tetap pada tipografi poster, objek 3D prosedural, dan bukti nyata pencapaian pemilik.
- **Why cursor mask + mobile touch/toggle fallback:** Menghadirkan efek sorotan *liquid mask* yang mengikuti kursor di desktop sekaligus tetap interaktif lewat geseran jari atau tombol ketuk di layar sentuh.
