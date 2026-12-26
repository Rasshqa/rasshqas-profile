import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { PortfolioItemRecord } from '../../../data/portfolio';
import { useLabStore } from '../../../lib/lab/store';
import { usePreferences } from '../../../lib/preferences';
import {
  MAX_SPIRAL_TEXTURES,
  SPIRAL_CARD_HEIGHT,
  SPIRAL_CARD_WIDTH,
  SPIRAL_FRAME_PADDING,
  SpiralTexturePool,
  computeSpiralSlotTransform,
  createProceduralPosterTexture,
  getSpiralAngleStep,
  loadPosterWebpTexture,
} from './PosterTexture';
import { useSpiralDataStore } from './spiralData';

export interface SpiralCarouselProps {
  initialItems: PortfolioItemRecord[];
  initialTotal: number;
  initialTotalPages: number;
}

const CARD_WIDTH = SPIRAL_CARD_WIDTH;
const CARD_HEIGHT = SPIRAL_CARD_HEIGHT;
const FRAME_PADDING = SPIRAL_FRAME_PADDING;
const FRAME_DEPTH = 0.036;
const FOCUS_EYE_Y = 1.88;

function wrappedAngleDiff(a: number, b: number): number {
  const diff = a - b;
  return Math.atan2(Math.sin(diff), Math.cos(diff));
}

export default function SpiralCarousel({
  initialItems,
  initialTotal,
  initialTotalPages,
}: SpiralCarouselProps) {
  const { locale } = usePreferences();
  const { camera } = useThree();

  const activeStation = useLabStore((s) => s.activeStation);
  const spiralFilter = useLabStore((s) => s.spiralFilter);
  const spiralPage = useLabStore((s) => s.spiralPage);
  const setSelectedItemId = useLabStore((s) => s.setSelectedItemId);
  const setSpiralAngle = useLabStore((s) => s.setSpiralAngle);
  const enterStation = useLabStore((s) => s.enterStation);
  const setHoveredLabel = useLabStore((s) => s.setHoveredLabel);

  const items = useSpiralDataStore((s) => s.items);
  const seedInitial = useSpiralDataStore((s) => s.seedInitial);
  const fetchBatch = useSpiralDataStore((s) => s.fetchBatch);

  const framesRef = useRef<THREE.InstancedMesh | null>(null);
  const highlightFrameRef = useRef<THREE.Mesh | null>(null);
  const cardPlaneRefs = useRef<Array<THREE.Mesh | null>>(
    Array.from({ length: MAX_SPIRAL_TEXTURES }, () => null),
  );
  const poolRef = useRef<SpiralTexturePool<THREE.Texture>>(
    new SpiralTexturePool<THREE.Texture>(MAX_SPIRAL_TEXTURES),
  );
  const batchTokenRef = useRef(0);
  const displayedAngleRef = useRef(0);
  const hoveredIndexRef = useRef<number | null>(null);
  const prevInFocusRef = useRef(false);
  const clickedToCenterRef = useRef(false);
  const lastFocusedIdxRef = useRef(-1);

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
    const spiralState = useSpiralDataStore.getState();
    const inFocus = state.activeStation === 'reactor';
    const focusTheta = spiralState.focusTheta;

    // On entering Focus Mode via Reactor station (not a direct card click),
    // snap target spiralAngle so the closest card lines up cleanly in front of the camera.
    if (inFocus && !prevInFocusRef.current) {
      if (clickedToCenterRef.current) {
        clickedToCenterRef.current = false;
      } else if (activeCount > 0) {
        const step = getSpiralAngleStep(activeCount);
        let nearestIdx = 0;
        let smallest = Infinity;
        for (let i = 0; i < activeCount; i += 1) {
          const angle = i * step + displayedAngleRef.current;
          const dist = Math.abs(wrappedAngleDiff(angle, focusTheta));
          if (dist < smallest) {
            smallest = dist;
            nearestIdx = i;
          }
        }
        const snappedAngle = focusTheta - nearestIdx * step;
        state.setSpiralAngle(snappedAngle);
        lastFocusedIdxRef.current = nearestIdx;
        spiralState.setFocusedIndex(nearestIdx);
      }
    }
    prevInFocusRef.current = inFocus;

    if (inFocus) {
      const target = state.spiralAngle;
      const diff = target - displayedAngleRef.current;
      displayedAngleRef.current += diff * Math.min(1, dt * 8.5);
    } else if (state.activeStation === null && state.transition === 'idle') {
      displayedAngleRef.current += dt * 0.1;
    }

    const frames = framesRef.current;
    if (frames) {
      frames.count = activeCount;
    }

    const highlightMesh = highlightFrameRef.current;
    if (activeCount === 0) {
      if (frames) frames.instanceMatrix.needsUpdate = true;
      if (highlightMesh) highlightMesh.visible = false;
      return;
    }

    // Pass 1: compute slot transforms and locate the single closest card to focusTheta.
    const slotTransforms: Array<ReturnType<typeof computeSpiralSlotTransform>> = [];
    const slotAngDeltas: number[] = [];
    let closestIdx = 0;
    let closestDist = Infinity;

    for (let i = 0; i < activeCount; i += 1) {
      const transform = computeSpiralSlotTransform(i, activeCount, displayedAngleRef.current);
      const angDelta = wrappedAngleDiff(transform.angle, focusTheta);
      const absDelta = Math.abs(angDelta);
      slotTransforms.push(transform);
      slotAngDeltas.push(angDelta);
      if (absDelta < closestDist) {
        closestDist = absDelta;
        closestIdx = i;
      }
    }

    const highlightIdx =
      hoveredIndexRef.current !== null && hoveredIndexRef.current < activeCount
        ? hoveredIndexRef.current
        : closestIdx;
    let highlightTransform: {
      x: number;
      y: number;
      z: number;
      rotY: number;
      scale: number;
    } | null = null;

    // Pass 2: position each frame & poster plane; only the single closestIdx card pops forward in Focus Mode.
    for (let i = 0; i < activeCount; i += 1) {
      const transform = slotTransforms[i];
      const angDelta = slotAngDeltas[i];
      const isHovered = hoveredIndexRef.current === i;
      const isActiveFocus = inFocus && i === closestIdx;
      const focusPop = isActiveFocus ? Math.pow(Math.max(0, Math.cos(angDelta)), 2) : 0;
      const extraRadius = isActiveFocus
        ? focusPop * 0.55
        : inFocus
          ? -0.06
          : isHovered
            ? 0.1
            : 0;
      const radius = transform.radius + extraRadius;

      const x = Math.sin(transform.rotationY) * radius;
      const z = Math.cos(transform.rotationY) * radius;
      const y = isActiveFocus
        ? THREE.MathUtils.lerp(transform.position[1], FOCUS_EYE_Y, focusPop * 0.92)
        : transform.position[1];

      const cardScale = 1 + (isActiveFocus ? focusPop * 0.14 : isHovered ? 0.05 : 0);

      if (frames) {
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, transform.rotationY, 0);
        dummy.scale.set(cardScale, cardScale, 1);
        dummy.updateMatrix();
        frames.setMatrixAt(i, dummy.matrix);
      }

      const plane = cardPlaneRefs.current[i];
      if (plane) {
        const offset = FRAME_DEPTH * 0.5 + 0.01;
        plane.position.set(
          x + Math.sin(transform.rotationY) * offset,
          y,
          z + Math.cos(transform.rotationY) * offset,
        );
        plane.rotation.set(0, transform.rotationY, 0);
        plane.scale.set(cardScale, cardScale, 1);
      }

      if (i === highlightIdx) {
        highlightTransform = { x, y, z, rotY: transform.rotationY, scale: cardScale };
      }
    }

    if (highlightMesh) {
      const showHighlight = inFocus || hoveredIndexRef.current !== null;
      highlightMesh.visible = showHighlight && Boolean(highlightTransform);
      if (showHighlight && highlightTransform) {
        const backOffset = FRAME_DEPTH * 0.5 + 0.004;
        highlightMesh.position.set(
          highlightTransform.x - Math.sin(highlightTransform.rotY) * backOffset,
          highlightTransform.y,
          highlightTransform.z - Math.cos(highlightTransform.rotY) * backOffset,
        );
        highlightMesh.rotation.set(0, highlightTransform.rotY, 0);
        highlightMesh.scale.set(highlightTransform.scale, highlightTransform.scale, 1);
      }
    }

    if (inFocus && closestIdx !== lastFocusedIdxRef.current) {
      lastFocusedIdxRef.current = closestIdx;
      spiralState.setFocusedIndex(closestIdx);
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

  const handleCardClick = (
    item: PortfolioItemRecord,
    index: number,
    event: ThreeEvent<MouseEvent>,
  ) => {
    event.stopPropagation();
    const step = getSpiralAngleStep(activeCount);
    const camDist = Math.hypot(camera.position.x, camera.position.z);
    const theta =
      activeStation === 'reactor'
        ? useSpiralDataStore.getState().focusTheta
        : camDist > 0.25
          ? Math.atan2(camera.position.x, camera.position.z)
          : 0;

    clickedToCenterRef.current = activeStation !== 'reactor';
    useSpiralDataStore.getState().setFocusTheta(theta);
    useSpiralDataStore.getState().setFocusedIndex(index);
    lastFocusedIdxRef.current = index;
    setSpiralAngle(theta - index * step);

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

      {/* Cyan highlight backing frame behind active/hovered panel */}
      <mesh ref={highlightFrameRef} visible={false} frustumCulled={false}>
        <planeGeometry args={[CARD_WIDTH + FRAME_PADDING + 0.08, CARD_HEIGHT + FRAME_PADDING + 0.08]} />
        <meshBasicMaterial
          color="#38BDF8"
          transparent
          opacity={0.42}
          toneMapped={false}
          side={THREE.DoubleSide}
        />
      </mesh>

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
              if (!visible || !item) return;
              e.stopPropagation();
              hoveredIndexRef.current = index;
              document.body.style.cursor = 'pointer';
              setHoveredLabel(locale === 'id' ? item.titleId : item.titleEn);
            }}
            onPointerOut={() => {
              if (hoveredIndexRef.current === index) {
                hoveredIndexRef.current = null;
                document.body.style.cursor = '';
                setHoveredLabel(null);
              }
            }}
            onClick={(e) => {
              if (!item) return;
              handleCardClick(item, index, e);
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
