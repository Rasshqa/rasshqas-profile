import * as THREE from 'three';
import type { Locale, PortfolioItemRecord } from '../../../data/portfolio';

export const MAX_SPIRAL_TEXTURES = 16;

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
 * Computes the world-space position and outward Y rotation for card `index`
 * inside a helical ring of `total` items (clamped to 1..16).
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

  const baseRadius = options.baseRadius ?? 2.38;
  const centerY = options.centerY ?? 1.9;
  const maxVerticalSpan = options.maxVerticalSpan ?? 1.75;
  const turns = options.turns ?? (safeTotal <= 6 ? 1 : safeTotal <= 12 ? 1.35 : 1.7);

  if (safeTotal === 1) {
    const angle = angleOffset;
    return {
      index: 0,
      position: [Math.sin(angle) * baseRadius, centerY, Math.cos(angle) * baseRadius],
      rotationY: angle,
      angle,
      radius: baseRadius,
    };
  }

  const t = safeIndex / (safeTotal - 1); // 0..1
  const normalizedSpan = Math.min(1, (safeTotal - 1) / (MAX_SPIRAL_TEXTURES - 1));
  const verticalSpan = 0.25 + maxVerticalSpan * Math.sqrt(normalizedSpan);
  const y = centerY - verticalSpan * 0.5 + t * verticalSpan;

  const angleStep = (Math.PI * 2 * turns) / safeTotal;
  const angle = safeIndex * angleStep + angleOffset;
  const radius = baseRadius + Math.sin(t * Math.PI) * 0.14;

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
 * Generates a crisp procedural lab-card poster canvas when `thumbUrl === null`
 * or when loading a remote WebP thumbnail fails.
 */
export function createProceduralPosterCanvas(
  item: PortfolioItemRecord,
  locale: Locale,
): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const isCert = item.type === 'CERTIFICATE';
  const accent = isCert ? '#EAB308' : '#38BDF8';
  const accentSoft = isCert ? 'rgba(234, 179, 8, 0.16)' : 'rgba(56, 189, 248, 0.16)';
  const bg = '#0F1518';
  const surface = '#162025';
  const title = locale === 'id' ? item.titleId : item.titleEn;
  const role = locale === 'id' ? item.roleId : item.roleEn;

  // Base sterile dark plate
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 320);

  // Subtle recessed inner panel
  ctx.fillStyle = surface;
  ctx.fillRect(16, 16, 480, 288);

  // Outer hairline border + top accent strip
  ctx.strokeStyle = 'rgba(184, 195, 200, 0.32)';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 480, 288);

  ctx.fillStyle = accent;
  ctx.fillRect(16, 16, 480, 6);

  // Corner registration brackets
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  // Bottom-left
  ctx.beginPath();
  ctx.moveTo(28, 280);
  ctx.lineTo(28, 292);
  ctx.lineTo(42, 292);
  ctx.stroke();
  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(484, 280);
  ctx.lineTo(484, 292);
  ctx.lineTo(470, 292);
  ctx.stroke();

  // Type badge pill
  const badgeText = isCert
    ? locale === 'id'
      ? 'SERTIFIKAT'
      : 'CERTIFICATE'
    : locale === 'id'
      ? 'PROYEK'
      : 'PROJECT';
  ctx.font = '700 15px "JetBrains Mono", ui-monospace, monospace';
  const badgeWidth = Math.ceil(ctx.measureText(badgeText).width) + 26;
  ctx.fillStyle = accentSoft;
  ctx.fillRect(36, 40, badgeWidth, 30);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 40, badgeWidth, 30);
  ctx.fillStyle = accent;
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeText, 49, 55);

  // Optional date / year stamp top-right
  const stamp = item.issuedDate ? item.issuedDate.slice(0, 4) : isCert ? 'CERT' : 'LAB';
  ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillStyle = '#9FB1B8';
  ctx.textAlign = 'right';
  ctx.fillText(stamp, 476, 55);
  ctx.textAlign = 'left';

  // Main title
  ctx.fillStyle = '#EEF3F5';
  ctx.textBaseline = 'top';
  ctx.font = '700 34px "Chakra Petch", "IBM Plex Sans", system-ui, sans-serif';
  const titleLines = wrapCanvasText(ctx, title, 438, 2);
  titleLines.forEach((line, i) => {
    ctx.fillText(line, 36, 98 + i * 42);
  });

  // Role subtitle
  const roleY = titleLines.length > 1 ? 188 : 150;
  ctx.fillStyle = '#9FC5D4';
  ctx.font = '500 20px "IBM Plex Sans", system-ui, sans-serif';
  const roleLines = wrapCanvasText(ctx, role, 438, 1);
  if (roleLines[0]) {
    ctx.fillText(roleLines[0], 36, roleY);
  }

  // Up to 3 stack tags
  const tags = item.techStack.slice(0, 3);
  let tagX = 36;
  const tagY = 236;
  ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
  ctx.textBaseline = 'middle';
  for (const tag of tags) {
    const label = tag.toUpperCase().slice(0, 14);
    const width = Math.ceil(ctx.measureText(label).width) + 22;
    if (tagX + width > 476) break;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.fillRect(tagX, tagY, width, 32);
    ctx.strokeStyle = 'rgba(184, 195, 200, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(tagX, tagY, width, 32);
    ctx.fillStyle = '#DCE6EA';
    ctx.fillText(label, tagX + 11, tagY + 16);
    tagX += width + 10;
  }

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
