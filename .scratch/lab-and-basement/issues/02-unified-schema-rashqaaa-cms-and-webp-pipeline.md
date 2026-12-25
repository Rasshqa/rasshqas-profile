# 02: Unified Schema, Hidden Admin Studio (`/rashqaaa`) & Supabase WebP Pipeline

**What to build:** Replace the legacy JSONB-only `/admin` CMS with the hidden, middleware-protected **Admin Studio** at `/rashqaaa` (returning `404` on legacy `/admin` and `/api/admin/*` routes, never redirecting). Add normalized relational tables for **Portfolio Item**, **Unified Skill**, and **Guestbook Entry** alongside the **Basement Profile** JSONB row, with safe idempotent backfill from legacy `site_content` rows, non-breaking seed fallback when the database is unavailable, and server-side image uploads to Supabase Storage generating HD and `< 25 KB` max-300px WebP thumbnails.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] Relational schema defines `items` (nullable `thumbUrl`, `imageUrl`, `issuedDate`), `skills` (unified **Periodic Board** + 3D keyboard fields with nullable `level` `1..100`), and `guestbook`, plus `basement` section inside `site_content`; existing live `site_content.projects`/`skills` rows backfill idempotently only when relational tables are empty.
- [ ] Public API endpoints serve paginated/filtered `/api/items` (enforcing `1 <= limit <= 16` and `type=ALL|PROJECT|CERTIFICATE`), `/api/skills`, and `/api/guestbook` (`GET` + rate-limited, length-capped, HTML-sanitized auto-published `POST`).
- [ ] Middleware redirects unauthenticated `/rashqaaa` page requests to `/rashqaaa/login` and rejects unauthenticated `/api/rashqaaa/*` requests (except auth sign-in/out) with `401`. Production builds refuse to accept default dev credentials.
- [ ] Legacy `/admin` and `/api/admin/*` return `404` and the public footer no longer links to `/admin`.
- [ ] `/api/rashqaaa/upload` validates MIME/size (`PNG`/`JPEG`/`WebP` ≤ 8 MB) and stores via native `fetch` to Supabase Storage REST API: `item` mode generates HD WebP (`≤ 1600px`) + thumbnail WebP (`≤ 300px`, `< 25 KB` target); `alpha` mode preserves transparency for **Core Hologram** cutouts; `asset` mode handles books, records, and **Subliminal Frame** overrides. Replacing or deleting an item performs best-effort Storage cleanup on owned blob URLs.
- [ ] Authenticated `/rashqaaa` UI supports full CRUD for **Portfolio Item**, **Unified Skill**, `profile`/`services`/`books`/`records`/`basement` content, **Guestbook Entry** deletion, and **Project Inquiry** review/deletion.
- [ ] Vitest tests cover auth middleware (`302` / `401`), `/api/items` pagination cap & filtering, `/api/guestbook` validation/sanitization/rate limiting, and `sharp` WebP compression bounds (`<= 300px`, `< 25 KB`), and `./scripts/verify.sh` passes.
