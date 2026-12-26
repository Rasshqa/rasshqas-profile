# ADR-0004: Single-Hue Accent Contrast and Pro Page Scroll/3D Budget

## Context

The **Pro Page** and **Lab World** are expanding with scroll-linked choreography (parallax depth and a pinned horizontal **Works Rail**), an interactive 3D A5 **Published Book** shelf, seven UX discipline rules (closure, visual hierarchy, banner blindness, Zeigarnik progress, actionable empty states, honest optimistic updates, and skeleton loading), and custom bilingual error recovery pages.

Previously, the palette drifted across multiple hues of crimson/rose/pink and cyan/blue plus rainbow skill-category tints, while small crimson text on dark surfaces risked low contrast. Adding a 3D book shelf and pinned scrolling also needed explicit caps to protect GPU memory, hash-anchor accuracy, and `ADR-0001` bundle isolation.

## Decision

1. **Strict Single-Hue Accent System + Accessible Ink Token**
   - Lock the entire site to two exact, unshifted accent hex values plus pure neutrals:
     - **Pro Page** (**Noir** & **Blanc**) and **Basement**: `#B3192B` (solid fills with `#F5F3E6` / `#F7F6EC` text, borders, rules, indicators, and large display accents).
     - **Superlab**: `#38BDF8` (solid fills with `#081116` text, borders, rings, and highlights).
   - Remove all shifted variants (`#e05a6d`, `#8a1c2b`, `#7a1624`, `#dc7d91`, `#ec4899`, `#0284c7`, `#7dd3fc`, etc.) and rainbow skill-category colors.
   - Define `--accent-ink` (`#E4E2D0` on **Noir**, `#B3192B` on **Blanc**) so small inline text in accent positions always meets WCAG AA contrast on dark surfaces.

2. **Four-Canvas WebGL Budget on `/`**
   - Cap the **Pro Page** at four offscreen-paused WebGL `<Canvas>` instances: 3D Lanyard (`HeroScene`), 3D Mechanical Keyboard (`StackScene`), shared 3D A5 **Published Book** shelf (`DossierBooks3D`), and 3D **Iron Trapdoor** (`IronHatch3D`).
   - Each canvas pauses rendering offscreen via `IntersectionObserver` (`frameloop={inView ? 'always' : 'never'}`) and must never import `zustand` or `src/lib/lab/*` (`ADR-0001`).

3. **Bounded Pinned Horizontal Scroll**
   - Pin only the **Works Rail** on desktop (`>= 1024px`) with `prefers-reduced-motion: no-preference` via GSAP `ScrollTrigger` synced to Lenis.
   - Do not apply CSS transform reveal animations to the pinned ancestor wrapper; keep GitHub telemetry below the pinned container so it renders without transform interference.
   - Rebuild the `ScrollTrigger` context and call `ScrollTrigger.refresh()` whenever switching Projects/Certificates tabs so downstream anchors (`#stack`, `#dossier`, `#contact`, `#iron-hatch`) remain accurate.
   - Fall back to native horizontal scroll-snap on mobile viewports and when reduced motion is preferred.

## Consequences

- Every surface maintains consistent single-hue discipline and verified WCAG AA/AAA text contrast in both **Noir** and **Blanc**, as well as in the **Superlab** and **Basement**.
- GPU usage on `/` stays bounded to four lazy/paused canvases with zero cross-bundle leaks from the **Lab World**.
- Hash anchors and tab switches stay predictable alongside the pinned horizontal **Works Rail**.
