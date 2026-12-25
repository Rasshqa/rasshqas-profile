# 03: Pro Page (`/`) & `/cv` Unified Sync and Animated Lab Gateways

**What to build:** Connect the **Pro Page** (`/`) and printable `/cv` to the unified `items` and `skills` loaders while keeping the existing *Fight Club* dual theme, 3D Lanyard Badge, 3D Mechanical Keycap Keyboard, Services, GitHub telemetry, Books, Track Record, and Inquiry Form intact. Add a `Projects / Certificates` toggle in the works section, compact `@media print`-safe Projects/Certificates sections on `/cv`, and both animated 2D gateways into the **Lab World** (**Vault Door** in Hero/Header and **Iron Trapdoor** above the Footer).

**Blocked by:** 01, 02

**Status:** ready-for-agent

- [ ] `/` and `/cv` render live `items` and `skills` from the unified repository (with clean fallback to seed defaults when `DATABASE_URL` is absent) while preserving the dual theme, 3D Lanyard, and 3D Keyboard.
- [ ] Works section provides an accessible `Projects / Certificates` filter toggle showing real database/seed entries and a clean bilingual empty state when zero certificates exist.
- [ ] `/cv` includes compact `Selected Projects` (`isFeatured`, fallback first 4) and conditional `Certificates` sections that print cleanly without broken pagination.
- [ ] Hero CTA cluster and subtle header entry pill trigger the animated full-screen **Vault Door** swing-open transition into `/lab`, and the interactive **Iron Trapdoor** panel above the footer triggers the floor-hatch swing-open transition into `/lab` (both honoring `prefers-reduced-motion`).
- [ ] Neither gateway nor any `/` or `/cv` component imports `/lab`, Zustand, or Web Audio modules, and `./scripts/verify.sh` passes.
