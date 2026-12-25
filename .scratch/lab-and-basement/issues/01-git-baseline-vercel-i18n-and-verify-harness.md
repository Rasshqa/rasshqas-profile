# 01: Git Baseline, Vercel Adapter, Bilingual Middleware & Verification Harness

**What to build:** Establish a clean repository baseline for the entire refactor by initializing version control, configuring deployment for Vercel, wiring automatic `Accept-Language` bilingual detection (`id` vs `en` default) synchronized with the manual `EN/ID` toggle across existing routes, and creating the automated `./scripts/verify.sh` test and build gate.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [x] Git repository is initialized with a clean baseline commit (excluding secrets, build output, and `node_modules`).
- [ ] Deployment adapter targets Vercel serverless without breaking local `dev` or `build`, and `.env.example` documents `DATABASE_URL`, `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET`.
- [ ] Middleware inspects `rashqa_locale` cookie first; when absent, parses `Accept-Language` (`id*` resolves to `id`, all other languages default to `en`) and sets the cookie; toggling `EN/ID` updates cookie, `localStorage`, `<html lang>`, and all mounted islands immediately.
- [ ] Vitest is installed with passing unit tests covering locale detection and cookie precedence via `Request → Response`.
- [ ] `./scripts/verify.sh` runs typecheck, Vitest, production build, and exits non-zero on any failure.
