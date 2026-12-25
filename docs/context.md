# Project Context: Rashqa Portfolio — The Lab & The Basement

## Product Strategy
This repository is a bilingual (Bahasa Indonesia & English) hybrid portfolio for **Rashqa Andrean Fitrah Sulaeman** (`@rasshqa`):
1. **Pro Page (`/`) & Printable CV (`/cv`):** Fast recruiter/client evaluation (< 30 seconds) retaining the existing *Fight Club* dual theme (Olive Parchment light / Noir Scanline & Maroon dark), 3D Lanyard Badge, 3D Mechanical Keycap Keyboard, Services, Live GitHub telemetry, A5 Books, Track Record dossier, and Project Inquiry form — upgraded with a `Projects / Certificates` toggle and two animated gateways (**Vault Door** & **Iron Trapdoor**).
2. **Lab World (`/lab`):** A completely bundle-isolated interactive 3D world split into two contrasting floors:
   - **L1 — Superlab (*Breaking Bad*):** Sterile low-poly lab featuring the central Reactor Core + cyan scanline Core Hologram + 16-card VRAM-windowed Spiral Carousel, Periodic Board, Experiment Desk, and Lab Terminal.
   - **B1 — Basement (*Fight Club*):** Dark concrete room reached via the Industrial Elevator (with ~50ms Subliminal Frame) featuring the Rules Wall, Retro Corner (CRT TV & Radio), and Contact Booth (Socials, Project Inquiry form, live Guestbook).
3. **Admin Studio (`/rashqaaa`):** Hidden, authenticated unified CMS managing `items`, `skills`, `guestbook`, `project_inquiries`, and `site_content` (including `basement` copy and visual overrides), backed by Supabase Postgres & Storage.

## Tech Stack
- **Framework & Hosting:** Astro 7 + React 19 Islands + `@astrojs/vercel` (Vercel deployment)
- **Styling & 2D Motion:** Tailwind CSS v4 + Motion (`motion/react`) + GSAP + Lenis
- **3D & State (`/lab`):** Three.js + React Three Fiber (`@react-three/fiber`) + Zustand (`useLabStore`) + Procedural Web Audio API synthesizer
- **Database & Media:** Drizzle ORM + Supabase Postgres (`postgres.js`) + Supabase Storage + `sharp` (server-side HD + `<25 KB` max-300px WebP thumbnail generation)
- **Testing & Quality Gate:** Vitest + TypeScript check + `astro build` + bundle-isolation verification via `./scripts/verify.sh`

## Route Map
- `/` — Pro Page (SSR initial snapshot, Fight Club dual theme, 3D Lanyard & Keyboard, Vault Door & Iron Trapdoor gateways)
- `/cv` — Printable bilingual Curriculum Vitae
- `/lab` — Isolated 3D Lab World (`client:only="react"`, zero imports shared into `/` or `/cv`)
- `/rashqaaa` — Hidden authenticated Admin Studio (redirects unauthenticated requests to `/rashqaaa/login`)
- `/rashqaaa/login` — Admin Studio sign-in page
- `/api/items`, `/api/skills`, `/api/guestbook`, `/api/inquiry`, `/api/github` — Public API endpoints
- `/api/rashqaaa/*` — Authenticated admin mutation & upload API endpoints

## Key Documents
- Domain vocabulary: [GLOSSARY.md](../GLOSSARY.md)
- Visual system (Pro Page): [DESIGN.md](../DESIGN.md)
- Design spec & acceptance criteria: [2026-12-25-lab-and-basement-design.md](../specs/2026-12-25-lab-and-basement-design.md)
- Architecture Decision Records: [docs/adr/](./adr/)
- Vertical tracer-bullet tickets: [.scratch/lab-and-basement/issues/](../.scratch/lab-and-basement/issues/)
