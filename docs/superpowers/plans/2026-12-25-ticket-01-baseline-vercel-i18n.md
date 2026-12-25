# Ticket 01: Git Baseline, Vercel Adapter, Bilingual Middleware & Verification Harness Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Switch the portfolio deployment adapter to `@astrojs/vercel`, document Supabase Storage env vars in `.env.example`, implement `Accept-Language` bilingual detection middleware synchronized with `rashqa_locale` cookie / `localStorage` / `<html lang>` / mounted React islands, install Vitest with `Request → Response` unit tests, and add `./scripts/verify.sh`.

**Architecture:** Extract pure, framework-agnostic locale parsing and middleware logic into `src/lib/locale.ts` so both Astro's `src/middleware.ts` and Vitest (`Request → Response`) execute the exact same code with zero mocks. Update `src/layouts/BaseLayout.astro` and `src/lib/preferences.ts` to reuse those helpers for SSR `<html lang>` and immediate client island synchronization, while replacing `@astrojs/node` with `@astrojs/vercel` and gating the repo with `./scripts/verify.sh`.

**Tech Stack:** Astro 7 (`@astrojs/vercel`), React 19, TypeScript (strict), Vitest, Bun, Bash

**Spec:** `specs/2026-12-25-lab-and-basement-design.md` (Ticket: `.scratch/lab-and-basement/issues/01-git-baseline-vercel-i18n-and-verify-harness.md`)

## Global Constraints

- Execute strictly Ticket 01; do NOT implement Tickets 02–07 (no DB schema changes, no `/rashqaaa`, no legacy `/admin` removal, no `/lab`, no `Pro Page` Works/Certificates toggle or gateways).
- Platform: Vercel serverless (`@astrojs/vercel`) — no runtime disk writes; keep local `dev` and `build` working.
- `.env.example` must document `DATABASE_URL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET`.
- Locale rule: inspect `rashqa_locale` cookie first; when absent or invalid, parse `Accept-Language` (`id*` case-insensitive resolves to `'id'`, all other values default to `'en'`) and write `Set-Cookie: rashqa_locale=<locale>; Path=/; Max-Age=31536000; SameSite=Lax`.
- Client sync: toggling `EN/ID` updates `rashqa_locale` cookie, `localStorage`, `document.documentElement.lang`, and dispatches the existing `rashqa:preferences` custom event so all mounted islands update immediately.
- `./scripts/verify.sh` runs typecheck, Vitest, and production build (`astro build`), and exits non-zero on any failure.
- Preserve existing Pro Page functionality and dual theme; keep the baseline git commit (`87e2504`) history clean on branch `feat/01-git-baseline-vercel-i18n`.

## Review Focus

- `Cookie: my_rashqa_locale=id; rashqa_locale=en` must resolve to `'en'` (exact cookie key match, no substring collision) — tested in Task 2.
- `Accept-Language: fr-FR;q=0.5, id-ID;q=0.9` and `Accept-Language: id-ID;q=0, en-US;q=0.8` must respect quality weights (`q`) and ignore `q=0` / malformed `q` — tested in Task 2.
- Middleware attaching `Set-Cookie` to a `Response.redirect(...)` (immutable headers) or `204 No Content` (null body) must not throw and must preserve existing `Set-Cookie` headers — tested in Task 2.
- Invalid `rashqa_locale` cookie value (e.g. `rashqa_locale=fr`) must be treated as absent so `Accept-Language` resolves the locale and overwrites the cookie — tested in Task 2.
- Theme-only toggle (`applyPreferences({ theme: 'dark' })`) must not clobber a valid `rashqa_locale` cookie changed outside React state, while locale toggle (`applyPreferences({ locale: 'id' })`) always writes cookie + `localStorage` + `<html lang>` + custom event — tested in Task 3.

---

### Task 1: Vercel Adapter, `.env.example`, Vitest Config & `./scripts/verify.sh`

**Files:**
- Modify: `package.json`
- Modify: `bun.lock`
- Modify: `astro.config.mjs`
- Modify: `.env.example`
- Create: `vitest.config.ts`
- Create: `scripts/verify.sh`

**Interfaces:**
- Produces:
  - `package.json` scripts: `"typecheck": "tsc --noEmit"`, `"test": "vitest run"`, existing `"dev"`, `"build"`, `"preview"` preserved.
  - `vitest.config.ts` configured for `environment: 'node'` and `include: ['tests/**/*.test.ts']`.
  - Executable `./scripts/verify.sh` running `bun run typecheck`, `bun run test`, and `bun run build` with `set -euo pipefail`.

- [ ] **Step 1: Replace `@astrojs/node` with `@astrojs/vercel` and install `vitest`**

Run: `bun remove @astrojs/node && bun add @astrojs/vercel && bun add -d vitest`
Expected: Exit 0; `package.json` lists `@astrojs/vercel` in `dependencies` and `vitest` in `devDependencies`, and no `@astrojs/node` remains.

- [ ] **Step 2: Update `package.json` scripts and `astro.config.mjs`**

Add `"typecheck": "tsc --noEmit"` and `"test": "vitest run"` to `package.json` `"scripts"`.
Update `astro.config.mjs` to import `vercel from '@astrojs/vercel'` and replace `node({ mode: 'standalone' })` with `vercel()` (keep `output: 'static'`, `integrations: [react()]`, and `vite: { plugins: [tailwindcss()] }`).

- [ ] **Step 3: Document all 6 required environment variables in `.env.example`**

Keep `DATABASE_URL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, update the admin comment to note legacy `/admin` moving to `/rashqaaa`, and add:
- `SUPABASE_URL="https://[PROJECT-REF].supabase.co"`
- `SUPABASE_SERVICE_ROLE_KEY="your-supabase-service-role-key"`
- `SUPABASE_STORAGE_BUCKET="portfolio-media"`

- [ ] **Step 4: Create `vitest.config.ts` and executable `scripts/verify.sh`**

Create `vitest.config.ts` exporting `defineConfig({ test: { environment: 'node', include: ['tests/**/*.test.ts'] } })` from `vitest/config`.
Create `scripts/verify.sh`:
```bash
#!/usr/bin/env bash
set -euo pipefail

echo "==> Typecheck"
bun run typecheck

echo "==> Unit tests (Vitest)"
bun run test

echo "==> Production build"
bun run build
```
Run `chmod +x scripts/verify.sh`.

- [ ] **Step 5: Verify adapter build, typecheck, and script syntax**

Run: `bun run typecheck && bun run build && bash -n scripts/verify.sh && test -x scripts/verify.sh && test -d .vercel/output`
Expected: Exit 0 with `.vercel/output` generated and zero TypeScript errors.

- [ ] **Step 6: Commit**

```bash
git add package.json bun.lock astro.config.mjs .env.example vitest.config.ts scripts/verify.sh
git commit -m "chore: switch to vercel adapter, document supabase env, add vitest and verify script"
```

---

### Task 2: Locale Detection Helpers, Astro Middleware & `Request → Response` Tests

**Files:**
- Create: `src/env.d.ts`
- Create: `src/lib/locale.ts`
- Create: `src/middleware.ts`
- Test: `tests/locale-middleware.test.ts`

**Interfaces:**
- Consumes: `Locale` (`'id' | 'en'`) from `src/data/portfolio.ts`.
- Produces (from `src/lib/locale.ts`):
  - `export const LOCALE_COOKIE_NAME = 'rashqa_locale'`
  - `export const LOCALE_COOKIE_MAX_AGE = 31536000`
  - `export function isLocale(value: unknown): value is Locale`
  - `export function parseLocaleCookie(cookieHeader: string | null | undefined): Locale | null`
  - `export function parseAcceptLanguage(header: string | null | undefined): Locale`
  - `export function resolveRequestLocale(request: Request): { locale: Locale; shouldSetCookie: boolean }`
  - `export function buildLocaleCookie(locale: Locale): string`
  - `export async function handleLocaleMiddleware(context: { request: Request; locals: { locale?: Locale } }, next: () => Response | Promise<Response>): Promise<Response>`
- Produces (`src/env.d.ts`): `App.Locals` with `locale: import('./data/portfolio').Locale;`
- Produces (`src/middleware.ts`): `export const onRequest = defineMiddleware(handleLocaleMiddleware);`

- [ ] **Step 1: Write failing tests in `tests/locale-middleware.test.ts`**

Write tests asserting real `Request → Response` behavior through `handleLocaleMiddleware` and helper assertions:
1. `Accept-Language: id-ID,id;q=0.9,en-US;q=0.8` with no cookie → `locals.locale === 'id'`, `Set-Cookie` equals `rashqa_locale=id; Path=/; Max-Age=31536000; SameSite=Lax`.
2. `Accept-Language: ID` (uppercase) with no cookie → `'id'`, sets cookie `id`.
3. `Accept-Language: en-US,en;q=0.9` with no cookie → `'en'`, sets cookie `en`.
4. `Accept-Language: fr-FR,fr;q=0.9,de;q=0.8` with no cookie → `'en'`, sets cookie `en`.
5. Missing `Accept-Language` header with no cookie → `'en'`, sets cookie `en`.
6. `Accept-Language: en-US;q=0.9,id-ID;q=0.8` → `'en'` (primary highest `q` wins).
7. `Accept-Language: fr-FR;q=0.5, id-ID;q=0.9` → `'id'` (highest `q` wins).
8. `Accept-Language: id-ID;q=0, en-US;q=0.8` → `'en'` (`q=0` excluded).
9. `Accept-Language: id-ID;q=invalid, en-US;q=0.5` → `'en'` (malformed `q` ignored, no throw).
10. `Accept-Language: id-ID;q=0` alone → `'en'`.
11. `Cookie: rashqa_locale=id` + `Accept-Language: en-US,en;q=0.9` → `'id'`, no `Set-Cookie` header emitted.
12. `Cookie: rashqa_locale=en` + `Accept-Language: id-ID,id;q=0.9` → `'en'`, no `Set-Cookie` header emitted.
13. `Cookie: my_rashqa_locale=id; other=1; rashqa_locale=en` → `'en'`, no `Set-Cookie` header emitted.
14. `Cookie: rashqa_locale=fr` + `Accept-Language: id-ID` → `'id'`, sets `Set-Cookie: rashqa_locale=id; Path=/; Max-Age=31536000; SameSite=Lax`.
15. Preserves downstream response status, body, and existing `Set-Cookie` headers (e.g. `session=abc; HttpOnly`) when appending `rashqa_locale` `Set-Cookie`.
16. Handles immutable `Response.redirect('https://example.com/cv', 302)` without throwing and appends `rashqa_locale` `Set-Cookie` while keeping `Location`.
17. Handles `204 No Content` response with `null` body without throwing `TypeError` and appends `rashqa_locale` `Set-Cookie`.

- [ ] **Step 2: Run Vitest to verify RED**

Run: `bun run test tests/locale-middleware.test.ts`
Expected: FAIL because `../src/lib/locale` does not exist yet.

- [ ] **Step 3: Implement `src/env.d.ts`, `src/lib/locale.ts`, and `src/middleware.ts`**

- In `src/lib/locale.ts`:
  - `parseLocaleCookie`: split on `;`, trim each pair, split on first `=`, compare trimmed key strictly to `LOCALE_COOKIE_NAME`, return value if `isLocale(value)` else `null`.
  - `parseAcceptLanguage`: split on `,`, extract trimmed lowercase tag before first `;`, skip empty tags, parse `;q=` parameters strictly as finite numbers in `[0, 1]` (default `1`; skip entry if invalid or `0`), sort by descending `q` then ascending original index, return `'id'` if winning tag starts with `'id'`, else `'en'`.
  - `resolveRequestLocale`: check `parseLocaleCookie(request.headers.get('cookie'))`; if non-null return `{ locale, shouldSetCookie: false }`; else return `{ locale: parseAcceptLanguage(request.headers.get('accept-language')), shouldSetCookie: true }`.
  - `buildLocaleCookie(locale)`: return `${LOCALE_COOKIE_NAME}=${locale}; Path=/; Max-Age=${LOCALE_COOKIE_MAX_AGE}; SameSite=Lax`.
  - `handleLocaleMiddleware`: assign `context.locals.locale = locale`, await `next()`, return `response` unchanged if `!shouldSetCookie`, otherwise copy `response.headers` into `new Headers(response.headers)`, append `Set-Cookie`, and return `new Response(response.status === 204 || response.status === 304 ? null : response.body, { status: response.status, statusText: response.statusText, headers })`.
- In `src/env.d.ts`: declare `namespace App { interface Locals { locale: import('./data/portfolio').Locale; } }`.
- In `src/middleware.ts`: `export const onRequest = defineMiddleware(handleLocaleMiddleware);`.

- [ ] **Step 4: Run Vitest and typecheck to verify GREEN**

Run: `bun run test tests/locale-middleware.test.ts && bun run typecheck`
Expected: PASS (17/17 tests passing, exit 0, zero TypeScript errors).

- [ ] **Step 5: Commit**

```bash
git add src/env.d.ts src/lib/locale.ts src/middleware.ts tests/locale-middleware.test.ts
git commit -m "feat: add accept-language locale middleware and unit tests"
```

---

### Task 3: Sync `BaseLayout.astro` SSR `<html lang>` & `src/lib/preferences.ts` Cookie/Storage/Island State

**Files:**
- Modify: `src/layouts/BaseLayout.astro`
- Modify: `src/lib/preferences.ts`
- Test: `tests/preferences-sync.test.ts`

**Interfaces:**
- Consumes from Task 2 (`src/lib/locale.ts`): `LOCALE_COOKIE_NAME`, `buildLocaleCookie`, `isLocale`, `parseLocaleCookie`.
- Consumes `Astro.locals.locale` (typed via `src/env.d.ts`).
- Preserves existing `usePreferences`, `readPreferences`, `applyPreferences`, and `ThemeMode` exports from `src/lib/preferences.ts` (zero breaking changes to React islands).

- [ ] **Step 1: Write failing tests in `tests/preferences-sync.test.ts`**

Stub `window` (with `EventTarget` methods + in-memory `localStorage`) and `document` (with cookie getter/setter jar + `documentElement: { lang: 'en', dataset: {} }`) using `vi.stubGlobal`, resetting state in `beforeEach` and restoring globals in `afterEach`:
1. `readPreferences()` returns `'en'` from `rashqa_locale=en` cookie even when `localStorage` holds stale `'id'`.
2. `readPreferences()` falls back to valid `localStorage` value when cookie is absent.
3. `readPreferences()` falls back to valid `document.documentElement.lang` when cookie and `localStorage` are absent, and defaults to `'en'` when all are absent or invalid.
4. `applyPreferences({ locale: 'id' })` updates `document.cookie` (`rashqa_locale=id; Path=/; Max-Age=31536000; SameSite=Lax`), `localStorage.getItem('rashqa_locale') === 'id'`, `document.documentElement.lang === 'id'`, and dispatches `rashqa:preferences` `CustomEvent` with `detail: { locale: 'id', theme: 'light' }`.
5. `applyPreferences({ theme: 'dark' })` when cookie is already `'id'` and `localStorage` is stale `'en'` keeps `rashqa_locale` cookie as `'id'` (does not overwrite with stale value), updates `document.documentElement.dataset.theme = 'dark'`, and dispatches `rashqa:preferences` with `{ locale: 'id', theme: 'dark' }`.

- [ ] **Step 2: Run Vitest to verify RED**

Run: `bun run test tests/preferences-sync.test.ts`
Expected: FAIL because `preferences.ts` currently ignores `document.cookie` and defaults to `'id'`.

- [ ] **Step 3: Update `src/lib/preferences.ts` and `src/layouts/BaseLayout.astro`**

- In `src/lib/preferences.ts`:
  - Import `LOCALE_COOKIE_NAME`, `buildLocaleCookie`, `isLocale`, `parseLocaleCookie` from `./locale`.
  - `readPreferences()`: on `typeof window === 'undefined'`, return `{ locale: 'en', theme: 'light' }`. On client, resolve `locale` in order: `parseLocaleCookie(document.cookie)` → `localStorage.getItem(LOCALE_COOKIE_NAME)` (if `isLocale`) → `document.documentElement.lang` (if `isLocale`) → `'en'`. Keep `theme` logic intact (`savedTheme === 'dark' ? 'dark' : 'light'`).
  - `applyPreferences(next)`: merge `{ locale: next.locale ?? current.locale, theme: next.theme ?? current.theme }`, save `localStorage` for both keys, write `document.cookie = buildLocaleCookie(merged.locale)` when `next.locale !== undefined || !parseLocaleCookie(document.cookie)`, set `document.documentElement.dataset.theme` and `document.documentElement.lang`, dispatch `CustomEvent(EVENT_NAME, { detail: merged })`.
  - `usePreferences()`: initialize `useState<PreferencesState>({ locale: 'en', theme: 'light' })` to align with the SSR default `'en'`, keeping existing `useEffect` sync & event listener intact.
- In `src/layouts/BaseLayout.astro`:
  - Compute `const locale = Astro.locals.locale ?? 'en';` and render `<html lang={locale} data-theme="light">`.
  - Update the inline `<script is:inline>` to parse `rashqa_locale` from `document.cookie` (exact key match); when valid, sync `localStorage.setItem('rashqa_locale', locale)`; else fall back to valid `localStorage` value, then valid `document.documentElement.lang`, else `'en'`; set `document.documentElement.lang = locale`; keep `theme` logic and `try/catch` fallback (`'en'`, `'light'`).

- [ ] **Step 4: Run full `./scripts/verify.sh`**

Run: `./scripts/verify.sh`
Expected: Exit 0 — typecheck clean, all tests in `tests/locale-middleware.test.ts` and `tests/preferences-sync.test.ts` passing, production `astro build` succeeding.

- [ ] **Step 5: Commit**

```bash
git add src/layouts/BaseLayout.astro src/lib/preferences.ts tests/preferences-sync.test.ts
git commit -m "feat: sync html lang, cookie, localStorage, and islands with locale middleware"
```

---

## Closing Verification & Ticket Check-off

- [ ] Run `./scripts/verify.sh` and confirm exit code `0`, typecheck clean, all Vitest tests passing, and production build clean.
- [ ] Verify non-zero exit behavior of `./scripts/verify.sh` without modifying tracked files.
- [ ] Check off all remaining acceptance criteria in `.scratch/lab-and-basement/issues/01-git-baseline-vercel-i18n-and-verify-harness.md` and commit.
