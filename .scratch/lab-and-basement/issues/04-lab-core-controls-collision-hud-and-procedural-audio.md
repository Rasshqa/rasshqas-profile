# 04: Lab World (`/lab`) Core Engine, Controls, Collision, HUD & Procedural Audio

**What to build:** Build the isolated `/lab` route (`client:only="react"`) with the shared spatial state store (`useLabStore`), desktop `WASD + Pointer Lock` and mobile `Dual-Touch FPS` controls, deterministic AABB room/station collision, minimal bilingual HUD, WebGL-unsupported/context-lost fallback screen, and the 0 KB procedural Web Audio API synthesizer with optional `public/audio/*.mp3` overrides.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] `/lab` mounts strictly as an isolated client-only island hosting a single `<Canvas>` with floor-based mounting scaffold (`L1` / `B1`) and clean bilingual fallback UI + `Return to Pro Page` button on WebGL failure or context loss.
- [ ] Desktop visitors walk with `WASD`/Arrow keys and look with Pointer Lock mouse controls; mobile visitors use a left virtual joystick, right-side drag camera look, and a contextual `Inspect` button.
- [ ] Deterministic collision clamps player movement cleanly inside room walls (`L1`: `20m × 20m`, `B1`: `14m × 14m`) and prevents clipping through central/station props.
- [ ] Minimal HUD displays center crosshair, contextual interaction prompt (`Press E / Tap Inspect`), floor indicator (`L1 - SUPERLAB` / `B1 - BASEMENT`), synced `EN/ID` toggle, `Mute/Unmute` toggle, and `Exit to Pro Mode` link back to `/`.
- [ ] Procedural Web Audio synthesizer generates subtle **Superlab** ventilation hum, **Industrial Elevator** door/motor/chime cues, and **Basement** water drips + faint CRT static only after first user interaction, respects `Mute/Unmute`, and silently falls back from optional `public/audio/*.mp3` overrides when absent.
- [ ] Vitest tests cover `useLabStore` state transitions (floor swap, station lock/unlock, spiral filter/page resets, mute/audio unlock) and collision/proximity math; `./scripts/verify.sh` passes.
