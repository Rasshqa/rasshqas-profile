# 06: Industrial Elevator, Subliminal Frame & Lantai 2 Basement

**What to build:** Build the **Industrial Elevator** transition (doors closing, flickering tungsten bulb, ~50ms *Fight Club* **Subliminal Frame** with reduced-motion safety, floor-based unmount/mount swap, arrival chime) and the procedural *Fight Club* **Basement** (`B1`, `14m × 14m`) with the **Rules Wall**, **Retro Corner** (CRT TV & Radio), and **Contact Booth** (social links, **Project Inquiry** form, and live auto-published **Guestbook Entry** wall).

**Blocked by:** 02, 04

**Status:** ready-for-agent

- [ ] Entering the **Industrial Elevator** from **Superlab** `(-8, 8)` or **Basement** `(-6, 6)` runs the full `closing → flicker → subliminal → swapping → opening → idle` sequence, swapping the mounted floor component tree only while doors are fully shut.
- [ ] During `subliminal`, displays the ~50ms **Subliminal Frame** (procedural pink soap / reel-glitch graphic, or `basement.subliminalImageUrl` override when set) and replaces any flashing strobe with a gentle dim fade when `prefers-reduced-motion: reduce` is active.
- [ ] **Basement** renders procedurally in Dark Concrete, Soap Pink, and Chalk with a single hanging warm tungsten bulb and faint CRT glow, plus anti-pop-in structural bounds.
- [ ] **Rules Wall** `(0, -6)` renders large stenciled/chalk styling and opens an overlay showing `bioPersonal` and `rules` from **Basement Profile**; **Retro Corner** `(5, -1)` opens an overlay displaying `hobbies`, `favoriteMovies`, and `playlistTracks`.
- [ ] **Contact Booth** `(-5, -1)` opens an overlay with social links, a **Project Inquiry** form posting to `/api/inquiry`, and the live **Guestbook Entry** wall (`GET`/`POST /api/guestbook`) showing newly submitted entries immediately with clear validation/rate-limit feedback.
- [ ] `./scripts/verify.sh` passes with elevator floor-swap tests confirming single-floor mounting at every transition phase.
