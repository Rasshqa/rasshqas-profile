# Design & Specification: The Lab & The Basement Refactor

**Date:** 2026-12-25  
**Status:** Approved (2026-12-25)  
**Triage Label:** `ready-for-agent`  
**Related Docs:** [GLOSSARY.md](../GLOSSARY.md) · [DESIGN.md](../DESIGN.md) · [docs/context.md](../docs/context.md) · [docs/adr/](../docs/adr/)

---

## Problem Statement

The current portfolio serves recruiters and clients effectively as a 2D-plus-accents website, but it lacks a memorable interactive world that expresses both sides of Rashqa's identity—the sterile, precision-engineered developer (*Breaking Bad* Superlab) and the raw, candid personal ethos (*Fight Club* Basement). At the same time, content lives inside monolithic JSONB blobs under `/admin` without structured support for certificates, paginated 3D card batches, server-side image compression, automatic browser-language detection, or a visitor guestbook.

## Solution

Refactor the portfolio into a unified hybrid system hosted on **Vercel** with **Supabase Postgres & Storage**, keeping the existing **Astro 7 + React 19 + Drizzle ORM** stack:

1. **Pro Page (`/`) & Printable CV (`/cv`):** Retain the existing *Fight Club* dual theme, 3D Lanyard Badge, 3D Mechanical Keycap Keyboard, Services, live GitHub telemetry, A5 Books, Track Record, and Project Inquiry form. Add a `Projects / Certificates` toggle in the works section driven by the unified `items` table, automatic `Accept-Language` bilingual detection, and two animated 2D gateways into the 3D world: a **Vault Door** (hero CTA cluster + subtle header entry badge) and an **Iron Trapdoor** (above the footer).
2. **Lab World (`/lab`):** Add a strictly bundle-isolated, procedural low-poly 3D world with two contrasting floors mounted one at a time inside a single canvas:
   - **Superlab (`L1`, ~20m × 20m, *Breaking Bad*):** Central **Reactor Core** with cyan scanline **Core Hologram** and a **Spiral Carousel** supporting **Focus Mode**, type filtering, 16-card WebP VRAM windowing, and a **Detail Modal**; plus **Periodic Board**, **Experiment Desk**, **Lab Terminal**, and **Industrial Elevator**.
   - **Basement (`B1`, ~14m × 14m, *Fight Club*):** Reached through the **Industrial Elevator** (sliding doors, flickering tungsten light, ~50ms **Subliminal Frame**, arrival chime). Contains the **Rules Wall**, **Retro Corner** (CRT TV & Radio), and **Contact Booth** (social links, **Project Inquiry** form, and auto-published **Guestbook Entry** wall).
   - Controlled via Desktop `WASD + Pointer Lock` and Mobile `Dual-Touch FPS`, deterministic AABB collision, minimal bilingual HUD, procedural Web Audio API soundscapes (0 KB downloads, optional `.mp3` overrides), and a clean WebGL fallback.
3. **Admin Studio (`/rashqaaa`):** Move `/admin` to hidden `/rashqaaa` (+ `/rashqaaa/login`, removing the footer link) protected by middleware session auth. Provide unified CRUD for **Portfolio Item**, **Unified Skill**, **Basement Profile**, **Project Inquiry**, **Guestbook Entry** moderation, and server-side dual image upload (`sharp` → HD `imageUrl` + `< 25 KB` max-width `300px` WebP `thumbUrl` in Supabase Storage).

---

## Goals, Non-Goals & Anti-Goals

### Goals
- Preserve fast recruiter/client evaluation (< 30s) and the existing dual-theme visual identity on `/` and `/cv`.
- Deliver a smooth, immersive two-floor 3D **Lab World** targeting stable 60 FPS on mid-range mobile devices with zero external `.glb` downloads.
- Share one single source of truth across `/`, `/cv`, and `/lab` managed entirely from `/rashqaaa`.
- Automatically detect visitor language (`id` vs `en` default) while preserving instant manual `EN/ID` switching across every route.

### Non-Goals
- Rewriting the codebase from Astro + Drizzle to Next.js + Prisma.
- Removing the existing 3D Lanyard Badge or 3D Mechanical Keycap Keyboard from `/`.
- Supporting public visitor accounts, OAuth logins, or multi-user real-time presence inside `/lab`.

### Anti-Goals (Failure Modes Even If Technically Working)
- Any `/lab` scene geometry, Zustand store, free-roam controls, or Web Audio module leaking into the `/` or `/cv` client bundle.
- Mobile browser crashes or WebGL memory exhaustion caused by loading more than 16 active textures or HD images into the **Spiral Carousel**.
- Camera-turn pop-in where walls, pipes, or instanced props visibly disappear and reappear.
- Silent/broken audio states caused by missing `.mp3` files.
- Losing existing Pro Page content, dual theme, or working fallback behavior when `DATABASE_URL` is absent.

---

## Constraints
- **Platform:** Vercel serverless (`@astrojs/vercel`) — no writes to local disk at runtime; stateless signed HTTP-only cookies for admin auth.
- **Database & Storage:** Supabase Postgres (`postgres.js` + Drizzle ORM) and Supabase Storage public bucket for uploaded media.
- **VRAM Cap:** Maximum **16 active WebP textures** (`<= 300px` width, `< 25 KB` target) mounted in WebGL inside the **Spiral Carousel** at once; prior batch textures must be disposed (`texture.dispose()`) on batch change.
- **Localization:** First-visit `Accept-Language` starting with `id` resolves to `'id'`; all other values default to `'en'`. Manual overrides persist across all routes.
- **Browser Resilience:** Graceful bilingual fallback UI on WebGL-unsupported or context-lost devices with a clear return link to `/`.

---

## Architectural Approaches

1. **Approach 1 (Selected) — SSR Snapshot + Isolated `/lab` Island + Paginated Batch API**
   - Astro SSR preloads initial data (falling back cleanly to `src/data/portfolio.ts` defaults if the database is unreachable). `/lab` mounts as a `client:only="react"` island backed by a Zustand spatial store (`useLabStore`), fetching and disposing 16-card WebP batches via `/api/items` as visitors filter or paginate the **Spiral Carousel**.
   - *Trade-off:* Slightly more upfront repository wiring to transition projects/skills into relational Drizzle tables, in exchange for instant `/` SSR, strict bundle isolation, and hard mobile VRAM bounds.
2. **Approach 2 (Rejected) — Pure Client-Fetched SPA Data Layer**
   - Lightweight empty shells fetching everything from `/api/*` on mount. Rejected because it adds spinners/waterfalls on `/` and hurts < 30s recruiter scanning and SEO.
3. **Approach 3 (Rejected) — Keep Everything Inside `site_content` JSONB**
   - Rejected because it prevents clean SQL filtering/pagination for dozens of **Portfolio Item** cards and risks whole-array overwrite collisions in `/rashqaaa`.

---

## User Stories

### Pro Page (`/`) & Printable CV (`/cv`)
1. As a recruiter or client, I want `/` to load immediately in my browser's language (`id` for Indonesian browsers, `en` otherwise) with the dual-theme layout, 3D Lanyard, 3D Keyboard, Services, GitHub telemetry, Books, Track Record, and Inquiry Form intact, so that I can evaluate Rashqa in under 30 seconds.
2. As a visitor, I want to toggle the `EN / ID` language switch on any route (`/`, `/cv`, `/lab`, `/rashqaaa`), so that my preference persists seamlessly as I move between pages.
3. As a recruiter, I want to switch the works section between `Projects` and `Certificates`, so that I can verify both shipped software and credentials synced with the **Lab World**.
4. As a curious visitor, I want to click the **Vault Door** trigger in the hero CTA area (or the subtle header `/lab` entry badge) and watch a heavy steel door swing open into darkness before entering `/lab`, so that the transition feels deliberate and cinematic.
5. As a visitor who scrolls to the bottom of `/`, I want to click the **Iron Trapdoor** panel above the footer and watch the floor hatch open into `/lab`, so that I have an atmospheric secondary gateway into the **Lab World**.
6. As a recruiter, I want the footer to contain no public `Admin` link, so that the public interface stays clean and the **Admin Studio** remains obscured.
7. As a recruiter, I want `/cv` to reflect live `items`, `skills`, `books`, and `records` from the same unified data source as `/` and `/lab`, so that printed resumes are never out of sync.

### Lab World Core (`/lab`), Controls, HUD & Audio
8. As a desktop visitor, I want to walk freely inside `/lab` using `WASD` (and Arrow keys) plus mouse look via Pointer Lock, so that exploration feels fluid and natural.
9. As a mobile visitor, I want a left-thumb virtual joystick for movement, right-side touch drag for camera look, and a contextual `Inspect` tap button, so that I can explore every station comfortably on a phone.
10. As a visitor, I want walls, the **Reactor Core**, and every interactive station to block my avatar via collision detection, so that I never clip through geometry or fall out of the room.
11. As a visitor, I want a minimal HUD showing a center crosshair, contextual interaction prompt (`Press E / Tap Inspect`), current floor indicator (`L1 - SUPERLAB` / `B1 - BASEMENT`), `EN/ID` toggle, `Mute/Unmute` toggle, and `Exit to Pro Mode` button, so that I always know where I am and how to act or leave.
12. As a visitor, I want ambient sound (lab ventilation hum in **Superlab**, iron door slide/motor/chime in the **Industrial Elevator**, water drips and faint CRT static in the **Basement**) to unlock only after my first interaction and respond immediately to the `Mute/Unmute` toggle, so that audio respects browser autoplay policies and never annoys me.
13. As a visitor on a device without WebGL (or after a WebGL context loss), I want to see a clear bilingual fallback screen with a `Return to Pro Page` button, so that I am never stuck on a blank canvas.
14. As a visitor spinning the camera rapidly, I want structural walls, pipes, and instanced props to remain solidly rendered without pop-in, so that immersion never breaks.

### Lantai 1: Superlab (`L1`)
15. As a visitor entering `/lab`, I want to spawn inside the sterile **Superlab** facing the glowing central **Reactor Core** containing Rashqa's cyan scanline **Core Hologram**, so that the focal centerpiece immediately draws my eye.
16. As a visitor near the **Reactor Core**, I want to press `E` or tap `Inspect` to enter **Focus Mode**, locking walking and releasing the pointer/touch controls so I can rotate the **Spiral Carousel**, filter by `All`, `Projects`, or `Certificates`, and paginate between batches of up to 16 cards.
17. As a visitor in **Focus Mode**, I want clicking any **Spiral Carousel** card to open a crisp 2D **Detail Modal** displaying the full HD `imageUrl`, bilingual title/description, tech stack, issued date, and optional Live/Repo links, so that I can inspect work cleanly without wasting WebGL memory.
18. As a visitor switching **Spiral Carousel** batches or filters, I want the previous batch's GPU textures disposed before loading the new batch, so that VRAM stays bounded on mobile.
19. As a visitor near the north **Periodic Board**, I want to inspect every **Unified Skill** element (atomic number, symbol, category, proficiency level 1–100, and bilingual summary), so that I can explore Rashqa's stack in a *Breaking Bad* periodic layout.
20. As a visitor near the east **Experiment Desk**, I want to inspect the 3–4 featured `PROJECT` items on low-poly monitors and open their **Detail Modal**, so that top work stands out immediately.
21. As a visitor near the west **Lab Terminal**, I want to inspect Rashqa's bilingual **Track Record** timeline and **Published Book** showcase (with A5 cover ratio), so that non-code achievements remain accessible inside `/lab`.

### Industrial Elevator & Lantai 2: Basement (`B1`)
22. As a visitor entering the **Industrial Elevator** in the **Superlab**, I want to trigger travel to `B1 - BASEMENT` and experience doors closing, flickering tungsten light, a ~50ms *Fight Club* **Subliminal Frame**, a full unmount/mount floor swap while hidden, an arrival chime, and doors opening onto the dark concrete **Basement**.
23. As a visitor inside the **Basement**, I want to take the **Industrial Elevator** back up to `L1 - SUPERLAB` with the reverse transition, so that I can move freely between both worlds without reloading the page.
24. As a visitor near the **Rules Wall**, I want to inspect Rashqa's personal biography and life rules from the **Basement Profile** rendered both on the wall and in a legible overlay.
25. As a visitor near the **Retro Corner** (CRT TV & Radio), I want to inspect Rashqa's hobbies, favorite films/series, and playlist tracks in a styled retro overlay.
26. As a visitor near the **Contact Booth** (payphone/typewriter), I want to access social links, submit a **Project Inquiry** (stored in the same table as `/`), read existing **Guestbook Entry** posts, and submit my own **Guestbook Entry** that publishes immediately.
27. As a site owner, I want public **Guestbook Entry** and **Project Inquiry** submissions validated, length-capped, XSS-safe, and rate-limited server-side, so that abuse cannot corrupt the database or page.

### Hidden Admin Studio (`/rashqaaa`)
28. As the site owner, I want any unauthenticated request to `/rashqaaa` or admin mutation API endpoints blocked (page redirected to `/rashqaaa/login`, API returning `401`), so that public visitors cannot modify content or read private inquiries.
29. As the site owner, I want to create, edit, reorder, feature, and delete **Portfolio Item** records (`PROJECT` / `CERTIFICATE`) with bilingual fields (`titleEn/Id`, `descEn/Id`, `roleEn/Id`), tech stack, dates, and URLs, so that `/`, `/cv`, and `/lab` stay synchronized.
30. As the site owner, I want uploading an image in `/rashqaaa` to automatically generate both an HD image (for the **Detail Modal**) and a compressed WebP thumbnail (`<= 300px` wide, `< 25 KB` target for the **Spiral Carousel**) stored in Supabase Storage, so that 3D textures stay fast without manual Photoshop work.
31. As the site owner, I want to manage **Unified Skill** rows containing both 3D keyboard properties and Periodic Board properties from one form, so that I never maintain two separate skill lists.
32. As the site owner, I want to edit the **Basement Profile** (`bioPersonal`, `rules`, `hobbies`, `favoriteMovies`, `playlistTracks`, optional `hologramCutoutUrl`, optional `subliminalImageUrl`) alongside existing `profile`, `services`, `books`, and `records` sections, so that every word and visual override across both worlds is editable.
33. As the site owner, I want to inspect/delete **Project Inquiry** submissions and moderate/delete **Guestbook Entry** posts from `/rashqaaa`.

---

## Implementation Decisions

### 1. Relational & JSONB Schema (Drizzle ORM + Supabase Postgres)
Decision-encoding schema shapes (kept alongside existing `site_content` and `project_inquiries` tables):

```ts
// itemTypeEnum: pgEnum('item_type', ['PROJECT', 'CERTIFICATE'])
export type PortfolioItemRecord = {
  id: string;              // uuid defaultRandom PK
  slug: string;            // unique varchar(120)
  type: 'PROJECT' | 'CERTIFICATE';
  isFeatured: boolean;     // surfaced on Experiment Desk & highlighted on /
  titleEn: string;
  titleId: string;
  roleEn: string;
  roleId: string;
  descEn: string;
  descId: string;
  techStack: string[];     // text[]
  thumbUrl: string | null; // WebP <= 300px, < 25 KB (null => procedural lab-card poster texture)
  imageUrl: string | null; // HD image for 2D Detail Modal (null => clean typographic card)
  liveUrl: string | null;
  repoUrl: string | null;
  issuedDate: string | null; // ISO date string (nullable for legacy/undated seed items)
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
};

export type UnifiedSkillRecord = {
  id: string;              // slug/varchar(64) PK (e.g. 'ts', 'next', 'pg')
  name: string;
  symbol: string;          // Periodic symbol, e.g. 'Ts', 'Nx'
  atomicNumber: number;    // Positive int, unique ordering on Periodic Board
  level: number | null;    // Optional 1..100 (null hides bar/score until owner sets it)
  categoryEn: string;      // e.g. 'Language', 'Framework', 'Database'
  categoryId: string;
  summaryEn: string;
  summaryId: string;
  iconKey: string;         // Mechanical keycap icon lookup
  capLabel: string;        // Keycap legend, e.g. 'TS', 'NEXT'
  hotkey: string;          // Single key shortcut on /
  status: 'core' | 'learning';
  capBg: string;           // Hex background for 3D keycap
  capText: string;         // Hex foreground for 3D keycap
  sortOrder: number;
};

export type GuestbookRecord = {
  id: string;              // uuid defaultRandom PK
  name: string;            // varchar(80)
  message: string;         // varchar(500)
  createdAt: Date;
};

// Stored in site_content under sectionKey = 'basement'
export type BasementProfilePayload = {
  bioPersonal: { id: string; en: string };
  rules: Array<{ id: string; en: string }>;
  hobbies: Array<{ id: string; en: string }>;
  favoriteMovies: string[];
  playlistTracks: Array<{ title: string; artist: string }>;
  hologramCutoutUrl: string;        // defaults to '/images/lanyard-front-1.png'
  subliminalImageUrl: string | null; // null => procedural soap/reel glitch frame
};
```

- When `DATABASE_URL` is absent or unreachable, repository loaders return deterministic bilingual seed defaults derived from existing portfolio data (converting existing 4 projects with `thumbUrl: null`, `imageUrl: null`, `issuedDate: null`, 16 skills with `level: null`, and editable **Basement Profile** seed defaults) without throwing.
- **Schema & Legacy Backfill:** Use formal Drizzle schema pushes/migrations (`bun run db:push`) as primary, plus a one-time idempotent backfill helper that copies existing `site_content.projects` / `site_content.skills` rows into the new `items` / `skills` tables only when those tables are empty so live edits are never wiped.
- **Legacy Route Removal:** Delete legacy `/admin` and `/api/admin/*` endpoints so they return **`404`** (never `302` redirect, which would reveal the hidden `/rashqaaa` route) and remove the public footer link to `/admin`.
- **Printable CV (`/cv`) Sync:** Update `/cv` to read from unified `items` and `skills` loaders, adding compact `@media print`-safe `Selected Projects` (`isFeatured` items, falling back to first 4) and `Certificates` (rendered only when at least 1 certificate exists) sections.

### 2. HTTP API Contracts
- `GET /api/items?type=ALL|PROJECT|CERTIFICATE&page=1&limit=16&featured=true|false` → `{ ok, items, page, limit, total, totalPages }` (enforces `1 <= limit <= 16`).
- `GET /api/skills` → `{ ok, skills }` ordered by `sortOrder`, `atomicNumber`.
- `GET /api/guestbook?limit=50` → `{ ok, entries }` newest first.
- `POST /api/guestbook` → validates `name` (1–80 chars) & `message` (1–500 chars), strips HTML/control chars, applies per-IP rate limit, returns `201 { ok, entry }`, or `400` / `429` / `503` (DB unconfigured).
- `POST /api/inquiry` → keeps existing contract (used by both `/` Contact section and **Basement Contact Booth**), plus rate limiting.
- `POST /api/rashqaaa/auth` / `DELETE /api/rashqaaa/auth` → sign in / sign out setting HTTP-only HMAC-signed session cookie (`rashqa_admin_session`, `SameSite=Lax`, `Secure` on HTTPS/prod).
- `/api/rashqaaa/items` (`GET`, `POST`, `PUT`, `DELETE`), `/api/rashqaaa/skills` (`GET`, `POST`, `PUT`, `DELETE`), `/api/rashqaaa/content` (`GET`, `PUT` for `profile`, `services`, `books`, `records`, `basement`), `/api/rashqaaa/guestbook` (`GET`, `DELETE`), `/api/rashqaaa/inquiries` (`GET`, `DELETE`), `/api/rashqaaa/upload` (`POST` multipart image with optional `mode=item|alpha|asset` → validates MIME/size → uses `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET` (default `'portfolio-media'`) via native `fetch` REST calls with no `@supabase/supabase-js` bloat → `item` mode generates HD WebP max 1600px + thumbnail WebP max 300px iterating quality to target `< 25 KB`; `alpha` mode preserves PNG/WebP transparency for `hologramCutoutUrl`; `asset` mode stores HD WebP for `subliminalImageUrl`, `books[].coverUrl`, or `records[].docImageUrl` → returns `{ ok, imageUrl, thumbUrl }`). Best-effort Storage blob deletion runs when an item is deleted or its Storage-hosted image is replaced (leaving `/images/*` and external URLs untouched). All `/api/rashqaaa/*` endpoints except `auth` require valid session cookie (`401`).

### 3. Middleware (Locale Detection & Route Guard)
- Astro middleware inspects every request:
  1. **Locale:** If `rashqa_locale` cookie exists (`'id'` or `'en'`), preserve it in `context.locals.locale`. Otherwise parse `Accept-Language`: if primary/preferred language tag starts with `id` (case-insensitive), set `'id'`, else `'en'`; write `rashqa_locale` cookie (`Path=/`, `Max-Age=31536000`, `SameSite=Lax`).
  2. **Auth Guard:** Any path under `/rashqaaa` (except `/rashqaaa/login`) without a valid signed session cookie redirects `302` to `/rashqaaa/login`. Any API route under `/api/rashqaaa/*` (except `/api/rashqaaa/auth`) without a valid cookie returns `401 JSON`.
  3. **Client Sync:** Manual `EN/ID` toggles update `rashqa_locale` cookie, `localStorage`, `document.documentElement.lang`, and dispatch the existing preferences custom event so every React island updates instantly.

### 4. Lab World State Machine (`useLabStore`) & Spatial Constants
Decision-encoding state shape for the isolated `/lab` Zustand store:

```ts
export type FloorId = 'L1' | 'B1';
export type TransitionPhase =
  | 'idle'
  | 'closing'
  | 'flicker'
  | 'subliminal'
  | 'swapping'
  | 'opening';

export type StationId =
  | 'reactor'
  | 'periodic'
  | 'desk'
  | 'terminal'
  | 'elevator_l1'
  | 'elevator_b1'
  | 'rules'
  | 'retro'
  | 'contact';

export type ItemFilter = 'ALL' | 'PROJECT' | 'CERTIFICATE';

export interface LabState {
  floor: FloorId;
  transition: TransitionPhase;
  pointerLocked: boolean;
  isMuted: boolean;
  audioUnlocked: boolean;
  nearbyStation: StationId | null;
  activeStation: StationId | null; // non-null => Focus Mode / station overlay open
  spiralFilter: ItemFilter;
  spiralPage: number;               // 1-indexed, batch size capped at 16
  spiralAngle: number;
  selectedItemId: string | null;    // non-null => 2D HD Detail Modal open
  // Actions: enterStation, exitStation, startElevatorTransition, advanceTransition,
  // setNearbyStation, setSpiralFilter, setSpiralPage, setSelectedItemId, toggleMute, unlockAudio
}
```

- **Room Dimensions & Station Positions:**
  - `L1` Superlab (`20m × 20m`, `x ∈ [-10, 10]`, `z ∈ [-10, 10]`): Reactor `(0, 0)`, Periodic Board `(0, -9)`, Experiment Desk `(8, 0)`, Lab Terminal `(-8, 0)`, Industrial Elevator `(-8, 8)`.
  - `B1` Basement (`14m × 14m`, `x ∈ [-7, 7]`, `z ∈ [-7, 7]`): Industrial Elevator `(-6, 6)`, Rules Wall `(0, -6)`, Retro Corner `(5, -1)`, Contact Booth `(-5, -1)`.
- **Anti-Pop-In & Performance:** Use `THREE.InstancedMesh` for floor tiles, ceiling pipes, structural bolts, and the 16 spiral card frames; set `frustumCulled={false}` on main room walls/ceiling/pipes or expand `boundingSphere` radius so fast camera turns never cull visible structural geometry.
- **Audio Engine:** Pure Web Audio API module creating filtered noise/oscillator nodes for L1 ventilation hum, elevator slide/motor/chime, and B1 water-drip pulses + faint CRT hiss; optionally tries to fetch `public/audio/{superlab,elevator-slide,elevator-ding,basement}.mp3` and falls back silently to procedural nodes when absent.

### 5. Gateway Animations on `/`
- Both the **Vault Door** (triggered from Hero CTA cluster or subtle header `/lab` pill) and the **Iron Trapdoor** (interactive panel above footer) play a ~650–900ms Motion animation (steel door / hatch swings open + dark vignette fade, respecting `prefers-reduced-motion` with an instant fade) before navigating to `/lab`.
- Neither gateway imports anything from `three`, `@react-three/fiber`, `zustand`, or `/lab` components.

---

## Testing Decisions

A good test asserts **external behavior** at the highest practical seam rather than internal component implementation details:

1. **Seam 1 — HTTP Route Handler, Middleware & Media Pipeline (Vitest):**
   - Test Astro middleware locale detection (`Accept-Language: id-ID,id;q=0.9` → `'id'`, `en-US` → `'en'`, `fr-FR` → `'en'`, existing cookie wins) and auth guard redirects/401s.
   - Test `/api/items` pagination & `limit <= 16` enforcement + type filtering, `/api/skills`, `/api/guestbook` validation/sanitization/rate limiting, and `/api/rashqaaa/*` auth protection (`401` when signed out, CRUD round-trips against mocked/in-memory repo).
   - Test the `sharp` image compression helper with generated sample PNGs asserting output format WebP, width `<= 300px`, and byte size `< 25 KB` (with fallback quality floor reporting cleanly if an extreme noisy image hits the minimum quality).
2. **Seam 2 — Spatial Store & Collision Math (Vitest):**
   - Test `useLabStore` state transitions (elevator sequence `idle → closing → flicker → subliminal → swapping → opening → idle` swapping `L1` ↔ `B1` only at `swapping`, filter change resetting `spiralPage` to `1`, Focus Mode locking movement and clearing cleanly on `exitStation`).
   - Test pure AABB room & prop collision clamping (cannot exit `L1` `[-10, 10]` or `B1` `[-7, 7]`, cannot clip into the **Reactor Core** cylinder) and proximity station detection.
3. **Seam 3 — Build & Bundle Isolation Gate (`./scripts/verify.sh`):**
   - Runs TypeScript check (`astro check` / `tsc --noEmit`), Vitest suite, `astro build`, and inspects built client chunks to assert **zero** `/lab`, `zustand`, or `audio` chunk references from `/` or `/cv`.

*(No test framework exists yet in the repository; Ticket `01` installs Vitest and creates `./scripts/verify.sh`.)*

---

## Settled Builder Calls
*(Pre-settled minor engineering defaults; updated after independent builder review.)*
- **Supabase Storage env & client:** Configure `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET` (default `'portfolio-media'`, public bucket) in `.env.example`; upload/delete via native `fetch` against the Supabase Storage REST API to avoid bundling `@supabase/supabase-js`.
- **Spiral Carousel `< 16` items & missing images:** When a filtered batch has fewer than 16 items, shrink the active helix to match `items.length` (no duplicate cards); when `total === 0` (e.g., `Certificates` before any are uploaded), show a clean bilingual empty state in both the **Spiral Carousel** and the **Pro Page** `Certificates` tab. When `thumbUrl` is `null`, synthesize a crisp procedural `CanvasTexture` lab-card poster (title, type badge, role, stack tags) and dispose it cleanly on batch change.
- **No fabricated skill scores:** `UnifiedSkillRecord.level` is nullable (`1..100 | null`) so default skills never display invented proficiency percentages until Rashqa sets them in `/rashqaaa`.
- **Legacy `/admin` removal:** Legacy `/admin` and `/api/admin/*` return `404` (never redirect) to preserve route obscurity for `/rashqaaa`.
- **Rate limiting on Vercel serverless:** Use a lightweight sliding-window guard (Postgres timestamp count check per hashed client IP/window when DB is connected, plus in-memory token bucket fallback in dev/no-DB mode) so limits remain safe across serverless invocations without requiring Redis.
- **Admin login secret safety:** Require `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` in production; keep dev fallback warning strictly non-production so deployed builds cannot run with default credentials.
- **Subliminal Frame timing & reduced motion:** ~50ms single flash during `subliminal` phase (`50ms` timer via `requestAnimationFrame`/timeout); when `prefers-reduced-motion: reduce` is active, skip flashing strobe and perform a clean brief dim fade instead (photosensitivity safety).
- **Spiral Carousel slot reuse:** Keep a fixed pool of up to 16 frame instances and swap textures on batch/filter change, explicitly calling `dispose()` on old `THREE.Texture` instances (both fetched WebP and procedural fallback canvas textures) and resetting scroll/rotation smoothly.
- **Keyboard accessibility:** Inside **Focus Mode** or any station overlay / **Detail Modal**, `Escape` closes the modal first, then exits Focus Mode; arrow keys navigate items where applicable; focus traps inside open modals.
- **Media upload validation:** Accept PNG, JPEG, and WebP up to 8 MB; reject SVG/HTML/arbitrary binary uploads; in `item` mode convert HD copy to WebP (`max 1600px`, quality 85) and thumbnail to WebP (`max 300px`, iterative quality down to target `< 25 KB`).

---

## Out of Scope
- External `.glb`/`.gltf`/`.fbx` 3D models or Blender asset pipelines.
- Physics engines (Rapier/Cannon) inside `/lab` — deterministic AABB collision is simpler, faster, and fully predictable.
- Real-time multiplayer avatars, chat, or WebSockets.
- Public user accounts, OAuth, or email notifications beyond existing database persistence and `mailto:` fallback.
- Automated migration/seeding of third-party external image URLs into Supabase Storage.

---

## Further Notes
- **Reminder for Owner:** Before executing UI-heavy tickets (`03`, `04`, `05`, `06`), optionally refresh `DESIGN.md` (or add Lab/Basement HUD & `/rashqaaa` tokens in Google Stitch) so visual implementation stays crisp.
- **Execution Cadence:** Follow `rasshqa` Smart-Zone protocol — **1 ticket = 1 fresh session** using the vertical slices in `.scratch/lab-and-basement/issues/01..07.md`.
