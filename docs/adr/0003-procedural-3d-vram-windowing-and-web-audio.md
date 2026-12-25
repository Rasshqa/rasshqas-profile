# Procedural 3D Geometry, 16-Card VRAM Windowing, and Web Audio Synthesis

Mid-range mobile browsers crash or stutter when loading heavy `.glb` models, mounting multiple 3D rooms simultaneously, or retaining unbounded high-resolution textures in GPU memory, and the repository currently has no audio files in `public/`. We decided that `/lab` will construct both floors exclusively from procedural Three.js geometry with `InstancedMesh` batching and anti-pop-in bounding spheres, mount only one active floor (`L1` or `B1`) at a time inside `<Canvas>`, cap the Spiral Carousel to at most 16 active WebP thumbnails (`<= 300px` wide, `< 25 KB` each, generated server-side via `sharp` and stored in Supabase Storage) with explicit `texture.dispose()` on batch swaps, and synthesize ambient/elevator audio procedurally via the Web Audio API with optional `public/audio/*.mp3` file overrides.

## Considered Options
- **External `.glb`/`.gltf` assets and static `.mp3` downloads:** Higher initial realism, but adds multi-megabyte downloads, Blender pipeline overhead, and broken audio states whenever media files are absent.
- **Mount both Superlab and Basement simultaneously:** Faster visual flip between floors, but doubles draw calls, lights, and GPU memory even though the elevator doors fully hide the swap.

## Consequences
- Total `/lab` static asset footprint remains near zero, enabling fast load after clicking the Vault Door or Iron Trapdoor and targeting stable 60 FPS on mid-range mobile devices.
- High-resolution images (`imageUrl`) are rendered only inside HTML `<img>` elements in the 2D Detail Modal, never uploaded into WebGL textures.
- Audio plays reliably on first user interaction with zero missing-file errors, while allowing custom `.mp3` recordings to be dropped in later without code changes.
