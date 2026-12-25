# 07: Bundle Isolation Verification, Mobile 60FPS Pass & Adversarial Audit

**What to build:** Execute the full `rasshqa` quality gate across the completed hybrid site: lock automated `/` & `/cv` zero-`/lab`-leak checks into `./scripts/verify.sh`, run independent adversarial code/security/UX/responsive audits across `1440px`, `1280px`, and `390px`, verify mobile VRAM/FPS hygiene inside `/lab`, and confirm every acceptance criterion in the spec passes end-to-end.

**Blocked by:** 03, 05, 06

**Status:** ready-for-agent

- [ ] `./scripts/verify.sh` explicitly inspects built client manifests/chunks to fail if `/` or `/cv` reference any `/lab`, `zustand`, or `/lab` audio module.
- [ ] Independent code review checks full spec compliance, dead code, and single-caller abstractions across modified files.
- [ ] Independent security review verifies `/rashqaaa` cookie signing/expiry, `404` on legacy `/admin`, `401` on all unauthenticated `/api/rashqaaa/*` routes, upload MIME/size rejection, XSS-safe guestbook/inquiry rendering, and rate limiting.
- [ ] Browser visual & first-time-user audit across `1440px`, `1280px`, and `390px` confirms dual-theme contrast, Vault Door & Iron Trapdoor flows, **Spiral Carousel** batch disposal & **Detail Modal**, **Industrial Elevator** round-trip, **Guestbook Entry** submission, and zero console/page errors.
- [ ] `./scripts/verify.sh` passes cleanly with zero errors after all review fixes.
