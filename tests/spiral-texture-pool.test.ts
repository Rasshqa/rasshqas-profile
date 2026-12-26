import { describe, expect, it, vi } from 'vitest';
import {
  MAX_SPIRAL_TEXTURES,
  SPIRAL_CARD_WIDTH,
  SPIRAL_FRAME_PADDING,
  SpiralTexturePool,
  computeSpiralLayout,
  computeSpiralSlotTransform,
  getSpiralAngleStep,
  getSpiralRingRadius,
  type DisposableTexture,
} from '../src/components/lab/superlab/PosterTexture';
import { DEFAULT_BASEMENT_PROFILE, SKILLS } from '../src/data/portfolio';
import { resolveTechIconKey } from '../src/lib/tech-icons';

interface MockTexture extends DisposableTexture {
  id: string;
  dispose: ReturnType<typeof vi.fn<() => void>>;
}

function makeMockTexture(id: string): MockTexture {
  return {
    id,
    dispose: vi.fn<() => void>(),
  };
}

describe('SpiralTexturePool', () => {
  it('enforces a strict cap of 16 active textures and disposes overflow on replaceBatch', () => {
    const pool = new SpiralTexturePool<DisposableTexture>(MAX_SPIRAL_TEXTURES);
    const batch = Array.from({ length: 20 }, (_, i) => ({
      key: `item-${i}`,
      texture: makeMockTexture(`tex-${i}`),
    }));

    pool.replaceBatch(batch);

    expect(pool.activeCount).toBe(16);
    expect(pool.disposedCount).toBe(4);
    for (let i = 0; i < 16; i += 1) {
      expect(batch[i].texture.dispose).not.toHaveBeenCalled();
    }
    for (let i = 16; i < 20; i += 1) {
      expect(batch[i].texture.dispose).toHaveBeenCalledTimes(1);
    }
  });

  it('calls dispose() on every replaced WebP and fallback texture during batch/filter changes', () => {
    const pool = new SpiralTexturePool<DisposableTexture>(MAX_SPIRAL_TEXTURES);

    const batchA = Array.from({ length: 12 }, (_, i) => ({
      key: `a-${i}`,
      texture: makeMockTexture(`a-${i}`),
    }));
    pool.replaceBatch(batchA);
    expect(pool.activeCount).toBe(12);
    expect(pool.disposedCount).toBe(0);

    // Swap to filtered batch B (e.g. CERTIFICATE with 3 items)
    const batchB = Array.from({ length: 3 }, (_, i) => ({
      key: `b-${i}`,
      texture: makeMockTexture(`b-${i}`),
    }));
    pool.replaceBatch(batchB);

    expect(pool.activeCount).toBe(3);
    expect(pool.disposedCount).toBe(12);
    for (const entry of batchA) {
      expect(entry.texture.dispose).toHaveBeenCalledTimes(1);
    }
    for (const entry of batchB) {
      expect(entry.texture.dispose).not.toHaveBeenCalled();
    }

    // Upgrade slot b-0 from procedural CanvasTexture to WebP texture -> old texture disposed
    const webpReplacement = makeMockTexture('b-0-webp');
    pool.setSlot('b-0', webpReplacement);
    expect(batchB[0].texture.dispose).toHaveBeenCalledTimes(1);
    expect(pool.get('b-0')).toBe(webpReplacement);
    expect(pool.activeCount).toBe(3);

    // Empty filter result disposes all remaining textures
    pool.replaceBatch([]);
    expect(pool.activeCount).toBe(0);
    expect(webpReplacement.dispose).toHaveBeenCalledTimes(1);
    expect(batchB[1].texture.dispose).toHaveBeenCalledTimes(1);
    expect(batchB[2].texture.dispose).toHaveBeenCalledTimes(1);
  });

  it('evicts and disposes the oldest slot when setSlot exceeds capacity', () => {
    const pool = new SpiralTexturePool<DisposableTexture>(MAX_SPIRAL_TEXTURES);
    const textures = Array.from({ length: 17 }, (_, i) => makeMockTexture(`slot-${i}`));

    for (let i = 0; i < 16; i += 1) {
      pool.setSlot(`k-${i}`, textures[i]);
    }
    expect(pool.activeCount).toBe(16);
    expect(textures[0].dispose).not.toHaveBeenCalled();

    pool.setSlot('k-16', textures[16]);
    expect(pool.activeCount).toBe(16);
    expect(pool.get('k-0')).toBeUndefined();
    expect(pool.get('k-16')).toBe(textures[16]);
    expect(textures[0].dispose).toHaveBeenCalledTimes(1);
  });

  it('disposes every active texture cleanly on disposeAll()', () => {
    const pool = new SpiralTexturePool<DisposableTexture>();
    const textures = Array.from({ length: 5 }, (_, i) => makeMockTexture(`t-${i}`));
    pool.replaceBatch(textures.map((texture, i) => ({ key: `k-${i}`, texture })));

    pool.disposeAll();
    expect(pool.activeCount).toBe(0);
    expect(pool.disposedCount).toBe(5);
    for (const tex of textures) {
      expect(tex.dispose).toHaveBeenCalledTimes(1);
    }

    // Calling disposeAll again is safe and does not double-dispose
    pool.disposeAll();
    expect(pool.disposedCount).toBe(5);
  });
});

describe('computeSpiralSlotTransform & computeSpiralLayout', () => {
  it('returns an empty layout when total is 0 or negative', () => {
    expect(computeSpiralLayout(0)).toEqual([]);
    expect(computeSpiralLayout(-3)).toEqual([]);
  });

  it('shrinks helix cleanly for fewer than 16 items without duplicates', () => {
    const layout4 = computeSpiralLayout(4, 0);
    expect(layout4).toHaveLength(4);

    // Every slot position is unique and outside the Reactor Core collider radius (1.85m)
    const keys = new Set(
      layout4.map((s) => `${s.position[0].toFixed(3)},${s.position[1].toFixed(3)},${s.position[2].toFixed(3)}`),
    );
    expect(keys.size).toBe(4);
    for (const slot of layout4) {
      const xzDist = Math.hypot(slot.position[0], slot.position[2]);
      expect(xzDist).toBeGreaterThan(1.85);
    }

    // Vertical span for 4 items is strictly smaller than for 16 items
    const layout16 = computeSpiralLayout(16, 0);
    const span4 = Math.max(...layout4.map((s) => s.position[1])) - Math.min(...layout4.map((s) => s.position[1]));
    const span16 = Math.max(...layout16.map((s) => s.position[1])) - Math.min(...layout16.map((s) => s.position[1]));
    expect(span4).toBeLessThan(span16);
  });

  it('caps layout length at 16 and faces +Z toward spawn camera at angleOffset 0', () => {
    expect(computeSpiralLayout(24)).toHaveLength(16);

    const single = computeSpiralSlotTransform(0, 1, 0);
    expect(single.position[0]).toBeCloseTo(0, 5);
    expect(single.position[2]).toBeGreaterThan(1.85);
    expect(single.rotationY).toBeCloseTo(0, 5);
  });

  it('computes consistent angle steps matching computeSpiralSlotTransform', () => {
    for (const total of [2, 4, 6, 8, 12, 16]) {
      const step = getSpiralAngleStep(total);
      expect(step).toBeCloseTo((Math.PI * 2) / total, 6);
      const slot0 = computeSpiralSlotTransform(0, total, 0);
      const slot1 = computeSpiralSlotTransform(1, total, 0);
      expect(slot1.angle - slot0.angle).toBeCloseTo(step, 6);
    }
  });

  it('prevents card overlap on the XZ ring for every batch size from 2 to 16', () => {
    const minCardWidth = SPIRAL_CARD_WIDTH + SPIRAL_FRAME_PADDING;
    expect(getSpiralRingRadius(13)).toBeGreaterThan(getSpiralRingRadius(4));

    for (let n = 2; n <= MAX_SPIRAL_TEXTURES; n += 1) {
      const layout = computeSpiralLayout(n, 0);
      for (let i = 0; i < layout.length; i += 1) {
        for (let j = i + 1; j < layout.length; j += 1) {
          const distXZ = Math.hypot(
            layout[i].position[0] - layout[j].position[0],
            layout[i].position[2] - layout[j].position[2],
          );
          expect(distXZ, `overlap for n=${n}, pair (${i},${j})`).toBeGreaterThan(minCardWidth);
        }
      }
    }
  });
});

describe('Brand tech icons and Fight Club rules', () => {
  it('maps every default skill to a dedicated brand icon key (never code fallback)', () => {
    for (const skill of SKILLS) {
      expect(resolveTechIconKey(skill.iconKey, skill.name), skill.name).not.toBe('code');
    }
  });

  it('ships all 8 Fight Club rules in both EN and ID and uses the Wakil MPK hologram', () => {
    expect(DEFAULT_BASEMENT_PROFILE.hologramCutoutUrl).toBe('/images/lanyard-front-2.webp');
    expect(DEFAULT_BASEMENT_PROFILE.rules).toHaveLength(8);
    expect(DEFAULT_BASEMENT_PROFILE.rules[0].en).toContain('Fight Club');
    expect(DEFAULT_BASEMENT_PROFILE.rules[1].en).toContain('DO NOT talk about Fight Club');
    expect(DEFAULT_BASEMENT_PROFILE.rules[7].en).toContain('first night');
    for (const rule of DEFAULT_BASEMENT_PROFILE.rules) {
      expect(rule.en.trim().length).toBeGreaterThan(0);
      expect(rule.id.trim().length).toBeGreaterThan(0);
    }
  });
});
