# 05: Lantai 1 Superlab, Core Hologram Reactor & 16-Card Spiral Carousel

**What to build:** Build the complete procedural low-poly *Breaking Bad* **Superlab** (`L1`) inside `/lab`: Epoxy Red floor, Brushed Steel walls, Chemical Yellow pipes (`InstancedMesh` + anti-pop-in bounds), central **Reactor Core** with cyan scanline billboard **Core Hologram**, **Spiral Carousel** with **Focus Mode** + 16-card WebP VRAM windowing + procedural fallback poster textures + 2D **Detail Modal**, **Periodic Board**, **Experiment Desk**, and **Lab Terminal**.

**Blocked by:** 02, 04

**Status:** ready-for-agent

- [ ] **Superlab** (`20m × 20m`) renders procedurally with *Breaking Bad* colors, cold neon + cyan core lighting, `InstancedMesh` tiles/pipes/bolts/card frames, and anti-pop-in bounds so rapid camera turns never make walls or pipes vanish.
- [ ] Central **Reactor Core** renders the transparent cutout portrait (`basement.hologramCutoutUrl`, defaulting to `/images/lanyard-front-1.png`) as a cyan scanline billboard hologram always facing the camera.
- [ ] Inspecting the **Reactor Core** enters **Focus Mode** (locking walking, releasing pointer/touch) where visitors rotate the **Spiral Carousel**, filter `All / Projects / Certificates`, paginate batches of at most 16 active cards (shrinking helix cleanly when `< 16`, showing bilingual empty state at `0`), and click any card to open the 2D **Detail Modal** showing full HD `imageUrl` (or clean typographic card when `null`).
- [ ] Switching **Spiral Carousel** batches or filters explicitly calls `texture.dispose()` on replaced WebP and procedural fallback poster `CanvasTexture` instances so active GPU textures never exceed 16.
- [ ] **Periodic Board** `(0, -9)` displays every **Unified Skill** (atomic number, symbol, category, bilingual summary, and level indicator only when `level !== null`); **Experiment Desk** `(8, 0)` displays 3–4 featured projects on low-poly monitors opening the **Detail Modal**; **Lab Terminal** `(-8, 0)` presents **Track Record** and **Published Book** (A5 ratio) records.
- [ ] `Escape` closes an open **Detail Modal** first, then exits **Focus Mode** / station overlays; focus is trapped cleanly inside open modals; `./scripts/verify.sh` passes.
