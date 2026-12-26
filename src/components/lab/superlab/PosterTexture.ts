import * as THREE from 'three';
import type { Locale, PortfolioItemRecord } from '../../../data/portfolio';

export const MAX_SPIRAL_TEXTURES = 16;

export const SPIRAL_CARD_WIDTH = 1.24;
export const SPIRAL_CARD_HEIGHT = 0.80;
export const SPIRAL_FRAME_PADDING = 0.06;
export const SPIRAL_MIN_CHORD = 1.54;

export interface DisposableTexture {
  dispose(): void;
}

/**
 * Bounded GPU texture pool for the Spiral Carousel.
 * Guarantees at most `maxSize` (default 16) active textures are mounted at once
 * and explicitly calls `.dispose()` on every replaced or evicted texture.
 */
export class SpiralTexturePool<T extends DisposableTexture = THREE.Texture> {
  private readonly maxSize: number;
  private readonly slots = new Map<string, T>();
  private totalDisposed = 0;

  constructor(maxSize = MAX_SPIRAL_TEXTURES) {
    this.maxSize = Math.max(1, Math.min(MAX_SPIRAL_TEXTURES, Math.floor(maxSize)));
  }

  get activeCount(): number {
    return this.slots.size;
  }

  get disposedCount(): number {
    return this.totalDisposed;
  }

  get capacity(): number {
    return this.maxSize;
  }

  get(key: string): T | undefined {
    return this.slots.get(key);
  }

  keys(): string[] {
    return Array.from(this.slots.keys());
  }

  entries(): Array<[string, T]> {
    return Array.from(this.slots.entries());
  }

  /**
   * Assigns a texture to a slot. Disposes the previous texture in that slot (if different)
   * and evicts+disposes the oldest slot if inserting a new key would exceed capacity.
   */
  setSlot(key: string, texture: T): boolean {
    const existing = this.slots.get(key);
    if (existing) {
      if (existing === texture) return true;
      this.slots.delete(key);
      this.safeDispose(existing);
    } else if (this.slots.size >= this.maxSize) {
      const oldestKey = this.slots.keys().next().value;
      if (oldestKey !== undefined) {
        const oldest = this.slots.get(oldestKey);
        this.slots.delete(oldestKey);
        if (oldest) {
          this.safeDispose(oldest);
        }
      }
    }

    this.slots.set(key, texture);
    return true;
  }

  /**
   * Replaces the entire active batch with up to `maxSize` entries.
   * Disposes every previously mounted texture not carried over by reference,
   * plus any overflow textures beyond `maxSize`.
   */
  replaceBatch(nextEntries: Array<{ key: string; texture: T }>): void {
    const kept = nextEntries.slice(0, this.maxSize);
    const overflow = nextEntries.slice(this.maxSize);
    const nextInstances = new Set<T>(kept.map((entry) => entry.texture));

    // Dispose every unique previous texture not reused by reference.
    const disposedThisCall = new Set<T>();
    for (const prev of this.slots.values()) {
      if (!nextInstances.has(prev) && !disposedThisCall.has(prev)) {
        disposedThisCall.add(prev);
        this.safeDispose(prev);
      }
    }

    // Enforce strict cap by disposing any overflow textures handed in.
    for (const extra of overflow) {
      if (!nextInstances.has(extra.texture) && !disposedThisCall.has(extra.texture)) {
        disposedThisCall.add(extra.texture);
        this.safeDispose(extra.texture);
      }
    }

    this.slots.clear();
    for (const entry of kept) {
      const prevInSameKey = this.slots.get(entry.key);
      if (prevInSameKey && prevInSameKey !== entry.texture && !disposedThisCall.has(prevInSameKey)) {
        disposedThisCall.add(prevInSameKey);
        this.safeDispose(prevInSameKey);
      }
      this.slots.set(entry.key, entry.texture);
    }
  }

  disposeAll(): void {
    const disposedThisCall = new Set<T>();
    for (const tex of this.slots.values()) {
      if (!disposedThisCall.has(tex)) {
        disposedThisCall.add(tex);
        this.safeDispose(tex);
      }
    }
    this.slots.clear();
  }

  private safeDispose(texture: T): void {
    texture.dispose();
    this.totalDisposed += 1;
  }
}

export interface SpiralSlotTransform {
  index: number;
  position: [number, number, number];
  rotationY: number;
  angle: number;
  radius: number;
}

export interface SpiralLayoutOptions {
  baseRadius?: number;
  centerY?: number;
  maxVerticalSpan?: number;
  turns?: number;
}

/**
 * Computes a ring radius wide enough that adjacent cards always clear
 * `SPIRAL_MIN_CHORD` (guaranteeing zero overlap for 1..16 cards).
 */
export function getSpiralRingRadius(total: number, baseRadius = 2.55): number {
  const safeTotal = Math.max(1, Math.min(MAX_SPIRAL_TEXTURES, Math.floor(total)));
  if (safeTotal <= 2) return baseRadius;
  const needed = SPIRAL_MIN_CHORD / (2 * Math.sin(Math.PI / safeTotal));
  return Math.max(baseRadius, needed);
}

/**
 * Returns the angular spacing (radians) between adjacent cards inside a single-turn ring.
 */
export function getSpiralAngleStep(total: number): number {
  const safeTotal = Math.max(1, Math.min(MAX_SPIRAL_TEXTURES, Math.floor(total)));
  return (Math.PI * 2) / safeTotal;
}

/**
 * Computes the world-space position and outward Y rotation for card `index`
 * inside a single-revolution helical ring of `total` items (clamped to 1..16).
 *
 * Angle 0 sits on the +Z axis facing the L1 spawn camera at (0, 7.2).
 */
export function computeSpiralSlotTransform(
  index: number,
  total: number,
  angleOffset = 0,
  options: SpiralLayoutOptions = {},
): SpiralSlotTransform {
  const safeTotal = Math.max(1, Math.min(MAX_SPIRAL_TEXTURES, Math.floor(total)));
  const safeIndex = Math.max(0, Math.min(safeTotal - 1, Math.floor(index)));

  const ringRadius = getSpiralRingRadius(safeTotal, options.baseRadius ?? 2.55);
  const centerY = options.centerY ?? 1.88;
  const maxVerticalSpan = options.maxVerticalSpan ?? 0.68;
  const turns = options.turns ?? 1;

  if (safeTotal === 1) {
    const angle = angleOffset;
    return {
      index: 0,
      position: [Math.sin(angle) * ringRadius, centerY, Math.cos(angle) * ringRadius],
      rotationY: angle,
      angle,
      radius: ringRadius,
    };
  }

  const t = safeIndex / (safeTotal - 1); // 0..1
  const normalizedSpan = Math.min(1, (safeTotal - 1) / (MAX_SPIRAL_TEXTURES - 1));
  const verticalSpan = 0.16 + maxVerticalSpan * Math.sqrt(normalizedSpan);
  const y = centerY - verticalSpan * 0.5 + t * verticalSpan;

  const angleStep = (Math.PI * 2 * turns) / safeTotal;
  const angle = safeIndex * angleStep + angleOffset;
  const radius = ringRadius + Math.sin(t * Math.PI) * 0.06;

  return {
    index: safeIndex,
    position: [Math.sin(angle) * radius, y, Math.cos(angle) * radius],
    rotationY: angle,
    angle,
    radius,
  };
}

export function computeSpiralLayout(
  total: number,
  angleOffset = 0,
  options: SpiralLayoutOptions = {},
): SpiralSlotTransform[] {
  const safeTotal = Math.max(0, Math.min(MAX_SPIRAL_TEXTURES, Math.floor(total)));
  if (safeTotal === 0) return [];
  const result: SpiralSlotTransform[] = [];
  for (let i = 0; i < safeTotal; i += 1) {
    result.push(computeSpiralSlotTransform(i, safeTotal, angleOffset, options));
  }
  return result;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        let clipped = rest;
        while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) {
          clipped = clipped.slice(0, -1).trimEnd();
        }
        lines.push(ctx.measureText(rest).width > maxWidth ? `${clipped}…` : rest);
        return lines;
      }
      current = words[i];
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}

/**
 * Generates a crisp high-contrast preview poster canvas when `thumbUrl === null`
 * or when loading a remote WebP thumbnail fails.
 */
export function createProceduralPosterCanvas(
  item: PortfolioItemRecord,
  locale: Locale,
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isCert = item.type === 'CERTIFICATE';
  const accent = isCert ? '#EAB308' : '#38BDF8';
  const accentSoft = isCert ? 'rgba(234, 179, 8, 0.16)' : 'rgba(56, 189, 248, 0.16)';
  const bg = '#0C1215';
  const surface = '#141E24';
  const title = locale === 'id' ? item.titleId : item.titleEn;
  const role = locale === 'id' ? item.roleId : item.roleEn;
  const desc = (locale === 'id' ? item.descId : item.descEn) || '';

  // Base sterile dark plate
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 480);

  // Subtle recessed inner panel
  ctx.fillStyle = surface;
  ctx.fillRect(20, 20, 728, 440);

  // Outer hairline border + top accent strip
  ctx.strokeStyle = 'rgba(184, 202, 212, 0.36)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(20, 20, 728, 440);

  ctx.fillStyle = accent;
  ctx.fillRect(20, 20, 728, 8);

  // Type badge pill
  const badgeText = isCert
    ? locale === 'id'
      ? 'SERTIFIKAT'
      : 'CERTIFICATE'
    : locale === 'id'
      ? 'PROYEK'
      : 'PROJECT';
  ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';
  const badgeWidth = Math.ceil(ctx.measureText(badgeText).width) + 30;
  ctx.fillStyle = accentSoft;
  ctx.fillRect(48, 52, badgeWidth, 36);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(48, 52, badgeWidth, 36);
  ctx.fillStyle = accent;
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, 63, 70);

  // Right stamp (featured / year)
  const stampParts: string[] = [];
  if (item.isFeatured && !isCert) {
    stampParts.push(locale === 'id' ? 'UNGGULAN' : 'FEATURED');
  }
  if (item.issuedDate) {
    stampParts.push(item.issuedDate.slice(0, 4));
  }
  const stamp = stampParts.length > 0 ? stampParts.join(' · ') : isCert ? 'CERT' : 'LAB';
  ctx.font = '600 17px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillStyle = '#B2C5CD';
  ctx.textAlign = 'right';
  ctx.fillText(stamp, 720, 70);
  ctx.textAlign = 'left';

  // Main title
  ctx.fillStyle = '#F2F7F9';
  ctx.textBaseline = 'top';
  ctx.font = '700 44px "Chakra Petch", "IBM Plex Sans", system-ui, sans-serif';
  const titleLines = wrapCanvasText(ctx, title, 672, 2);
  titleLines.forEach((line, i) => {
    ctx.fillText(line, 48, 114 + i * 50);
  });

  // Role subtitle
  const roleY = titleLines.length > 1 ? 222 : 176;
  ctx.fillStyle = '#89D3F5';
  ctx.font = '600 22px "IBM Plex Sans", system-ui, sans-serif';
  const roleLines = wrapCanvasText(ctx, role, 672, 1);
  if (roleLines[0]) {
    ctx.fillText(roleLines[0], 48, roleY);
  }

  // Short readable description excerpt (up to 2 lines)
  if (desc.trim()) {
    const descY = roleY + 38;
    ctx.fillStyle = '#C8D8DF';
    ctx.font = '400 20px "IBM Plex Sans", system-ui, sans-serif';
    const descLines = wrapCanvasText(ctx, desc, 672, 2);
    descLines.forEach((line, i) => {
      ctx.fillText(line, 48, descY + i * 28);
    });
  }

  // Up to 3 stack tags
  const tags = item.techStack.slice(0, 3);
  let tagX = 48;
  const tagY = 336;
  ctx.font = '600 16px "JetBrains Mono", ui-monospace, monospace';
  ctx.textBaseline = 'middle';
  for (const tag of tags) {
    const label = tag.toUpperCase().slice(0, 15);
    const width = Math.ceil(ctx.measureText(label).width) + 26;
    if (tagX + width > 720) break;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(tagX, tagY, width, 36);
    ctx.strokeStyle = 'rgba(184, 202, 212, 0.38)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(tagX, tagY, width, 36);
    ctx.fillStyle = '#E4EDF1';
    ctx.fillText(label, tagX + 13, tagY + 18);
    tagX += width + 12;
  }

  // Bottom bar with live/repo indicators and click cue
  ctx.fillStyle = '#0A1013';
  ctx.fillRect(20, 396, 728, 64);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(20, 396);
  ctx.lineTo(748, 396);
  ctx.stroke();

  let pillX = 48;
  ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
  if (item.liveUrl) {
    const label = locale === 'id' ? 'DEMO LANGSUNG' : 'LIVE DEMO';
    const w = Math.ceil(ctx.measureText(label).width) + 28;
    ctx.fillStyle = 'rgba(2, 132, 199, 0.26)';
    ctx.fillRect(pillX, 412, w, 32);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pillX, 412, w, 32);
    ctx.fillStyle = '#BAE6FD';
    ctx.fillText(label, pillX + 14, 428);
    pillX += w + 12;
  }
  if (item.repoUrl) {
    const label = 'GITHUB REPO';
    const w = Math.ceil(ctx.measureText(label).width) + 28;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(pillX, 412, w, 32);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(pillX, 412, w, 32);
    ctx.fillStyle = '#E6F0F4';
    ctx.fillText(label, pillX + 14, 428);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = accent;
  ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(locale === 'id' ? 'KLIK DETAIL' : 'CLICK TO INSPECT', 720, 428);
  ctx.textAlign = 'left';

  return canvas;
}

export function createProceduralPosterTexture(
  item: PortfolioItemRecord,
  locale: Locale,
): THREE.CanvasTexture | null {
  const canvas = createProceduralPosterCanvas(item, locale);
  if (!canvas) return null;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

export function loadPosterWebpTexture(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      url,
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.needsUpdate = true;
        resolve(tex);
      },
      undefined,
      (err) => reject(err ?? new Error(`Failed to load poster texture: ${url}`)),
    );
  });
}
