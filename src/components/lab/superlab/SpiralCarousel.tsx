import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { PortfolioItemRecord } from '../../../data/portfolio';
import { useLabStore } from '../../../lib/lab/store';
import { usePreferences } from '../../../lib/preferences';
import {
  MAX_SPIRAL_TEXTURES,
  SpiralTexturePool,
  computeSpiralSlotTransform,
  createProceduralPosterTexture,
  loadPosterWebpTexture,
} from './PosterTexture';
import { useSpiralDataStore } from './spiralData';

export interface SpiralCarouselProps {
  initialItems: PortfolioItemRecord[];
  initialTotal: number;
  initialTotalPages: number;
}

const CARD_WIDTH = 0.94;
const CARD_HEIGHT = 0.59;
const FRAME_PADDING = 0.055;
const FRAME_DEPTH = 0.032;

export default function SpiralCarousel({
  initialItems,
  initialTotal,
  initialTotalPages,
}: SpiralCarouselProps) {
  const { locale } = usePreferences();

  const activeStation = useLabStore((s) => s.activeStation);
  const spiralFilter = useLabStore((s) => s.spiralFilter);
  const spiralPage = useLabStore((s) => s.spiralPage);
  const setSelectedItemId = useLabStore((s) => s.setSelectedItemId);
  const enterStation = useLabStore((s) => s.enterStation);

  const items = useSpiralDataStore((s) => s.items);
  const seedInitial = useSpiralDataStore((s) => s.seedInitial);
  const fetchBatch = useSpiralDataStore((s) => s.fetchBatch);

  const framesRef = useRef<THREE.InstancedMesh | null>(null);
  const cardPlaneRefs = useRef<Array<THREE.Mesh | null>>(
    Array.from({ length: MAX_SPIRAL_TEXTURES }, () => null),
  );
  const poolRef = useRef<SpiralTexturePool<THREE.Texture>>(
    new SpiralTexturePool<THREE.Texture>(MAX_SPIRAL_TEXTURES),
  );
  const batchTokenRef = useRef(0);
  const displayedAngleRef = useRef(0);
  const hoveredIndexRef = useRef<number | null>(null);

  const [textureVersion, setTextureVersion] = useState(0);

  // Seed initial SSR batch immediately so the first frame shows cards with zero waterfall.
  useEffect(() => {
    seedInitial(initialItems, initialTotal, initialTotalPages);
  }, [initialItems, initialTotal, initialTotalPages, seedInitial]);

  // Fetch paginated/filtered batch whenever filter or page changes.
  useEffect(() => {
    if (spiralFilter === 'ALL' && spiralPage === 1 && useSpiralDataStore.getState().seeded) {
      // Initial SSR seed already covers ALL page 1 unless user navigated away & back.
      const state = useSpiralDataStore.getState();
      if (state.activeKey === 'ALL:1' && state.error === null) {
        return;
      }
    }
    void fetchBatch(spiralFilter, spiralPage);
  }, [fetchBatch, spiralFilter, spiralPage]);

  // Cap visible cards strictly at MAX_SPIRAL_TEXTURES (16).
  const activeItems = useMemo(() => items.slice(0, MAX_SPIRAL_TEXTURES), [items]);
  const activeCount = activeItems.length;

  // Build & swap bounded texture pool cleanly whenever the batch or locale changes.
  useEffect(() => {
    const token = batchTokenRef.current + 1;
    batchTokenRef.current = token;
    const pool = poolRef.current;

    if (activeItems.length === 0) {
      pool.replaceBatch([]);
      setTextureVersion((v) => v + 1);
      return;
    }

    // Step 1: Immediately swap in crisp procedural CanvasTextures so cards never flash black,
    // disposing every previous batch texture (both WebP and CanvasTexture).
    const initialEntries: Array<{ key: string; texture: THREE.Texture }> = [];
    for (const item of activeItems) {
      const fallback = createProceduralPosterTexture(item, locale);
      if (fallback) {
        initialEntries.push({ key: item.id, texture: fallback });
      }
    }
    pool.replaceBatch(initialEntries);
    setTextureVersion((v) => v + 1);

    // Step 2: Upgrade slots that have a WebP thumbnail URL; dispose procedural texture on swap.
    // Dispose any late-arriving WebP texture if the batch/filter changed mid-flight.
    for (const item of activeItems) {
      if (!item.thumbUrl) continue;
      const thumbUrl = item.thumbUrl;
      loadPosterWebpTexture(thumbUrl)
        .then((webpTexture) => {
          if (batchTokenRef.current !== token) {
            webpTexture.dispose();
            return;
          }
          pool.setSlot(item.id, webpTexture);
          setTextureVersion((v) => v + 1);
        })
        .catch(() => {
          // Keep procedural poster CanvasTexture fallback silently.
        });
    }
  }, [activeItems, locale]);

  // Dispose every GPU texture in the pool on unmount.
  useEffect(() => {
    const pool = poolRef.current;
    return () => {
      batchTokenRef.current += 1;
      pool.disposeAll();
    };
  }, []);

  // Rebind textures directly to the fixed pool of card materials whenever textureVersion updates.
  useEffect(() => {
    const pool = poolRef.current;
    for (let i = 0; i < MAX_SPIRAL_TEXTURES; i += 1) {
      const mesh = cardPlaneRefs.current[i];
      if (!mesh) continue;
      const mat = mesh.material as THREE.MeshBasicMaterial;
      const item = activeItems[i];
      const nextTex = item ? (pool.get(item.id) ?? null) : null;
      if (mat.map !== nextTex) {
        mat.map = nextTex;
        mat.needsUpdate = true;
      }
    }
  }, [activeItems, textureVersion]);

  // Reusable scratch Object3D to avoid GC allocations in useFrame.
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const state = useLabStore.getState();
    const inFocus = state.activeStation === 'reactor';

    if (inFocus) {
      const target = state.spiralAngle;
      const diff = target - displayedAngleRef.current;
      displayedAngleRef.current += diff * Math.min(1, dt * 8.5);
    } else if (state.activeStation === null && state.transition === 'idle') {
      displayedAngleRef.current += dt * 0.14;
    }

    const frames = framesRef.current;
    if (frames) {
      frames.count = activeCount;
    }

    if (activeCount === 0) {
      if (frames) frames.instanceMatrix.needsUpdate = true;
      return;
    }

    for (let i = 0; i < activeCount; i += 1) {
      const transform = computeSpiralSlotTransform(i, activeCount, displayedAngleRef.current);
      const isHovered = inFocus && hoveredIndexRef.current === i;
      const hoverScale = isHovered ? 1.07 : 1;

      if (frames) {
        dummy.position.set(transform.position[0], transform.position[1], transform.position[2]);
        dummy.rotation.set(0, transform.rotationY, 0);
        dummy.scale.set(hoverScale, hoverScale, 1);
        dummy.updateMatrix();
        frames.setMatrixAt(i, dummy.matrix);
      }

      const plane = cardPlaneRefs.current[i];
      if (plane) {
        const offset = FRAME_DEPTH * 0.5 + 0.008;
        plane.position.set(
          transform.position[0] + Math.sin(transform.rotationY) * offset,
          transform.position[1],
          transform.position[2] + Math.cos(transform.rotationY) * offset,
        );
        plane.rotation.set(0, transform.rotationY, 0);
        plane.scale.set(hoverScale, hoverScale, 1);
      }
    }

    if (frames) {
      frames.instanceMatrix.needsUpdate = true;
    }
  });

  // Dispose card plane materials on unmount.
  useEffect(() => {
    const meshes = cardPlaneRefs.current;
    return () => {
      for (const mesh of meshes) {
        if (!mesh) continue;
        const mat = mesh.material as THREE.Material;
        mat?.dispose();
      }
    };
  }, []);

  const handleCardClick = (item: PortfolioItemRecord, event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation();
    if (activeStation !== 'reactor') {
      enterStation('reactor');
    }
    setSelectedItemId(item.id);
  };

  return (
    <group name="spiral-carousel" visible={activeCount > 0}>
      {/* Instanced metallic backing frames for up to 16 cards */}
      <instancedMesh
        ref={framesRef}
        args={[undefined, undefined, MAX_SPIRAL_TEXTURES]}
        frustumCulled={false}
      >
        <boxGeometry
          args={[CARD_WIDTH + FRAME_PADDING, CARD_HEIGHT + FRAME_PADDING, FRAME_DEPTH]}
        />
        <meshStandardMaterial color="#1F2C33" roughness={0.35} metalness={0.78} />
      </instancedMesh>

      {/* Fixed pool of up to 16 clickable poster planes (zero duplicates when < 16) */}
      {Array.from({ length: MAX_SPIRAL_TEXTURES }, (_, index) => {
        const item = activeItems[index];
        const visible = index < activeCount && Boolean(item);
        return (
          <mesh
            key={`spiral-slot-${index}`}
            ref={(el) => {
              cardPlaneRefs.current[index] = el;
            }}
            visible={visible}
            frustumCulled={false}
            onPointerOver={(e) => {
              if (!visible || activeStation !== 'reactor') return;
              e.stopPropagation();
              hoveredIndexRef.current = index;
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={() => {
              if (hoveredIndexRef.current === index) {
                hoveredIndexRef.current = null;
                document.body.style.cursor = '';
              }
            }}
            onClick={(e) => {
              if (!item) return;
              handleCardClick(item, e);
            }}
          >
            <planeGeometry args={[CARD_WIDTH, CARD_HEIGHT]} />
            <meshBasicMaterial color="#ffffff" toneMapped={false} />
          </mesh>
        );
      })}
    </group>
  );
}
