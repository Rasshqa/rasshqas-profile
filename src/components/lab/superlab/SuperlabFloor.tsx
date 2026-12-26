import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ROOM_HEIGHT } from '../../../lib/lab/constants';
import { useLabStore } from '../../../lib/lab/store';
import { usePreferences } from '../../../lib/preferences';
import type { LabWorldData } from '../LabExperience';
import ExperimentDesk from './ExperimentDesk';
import LabTerminal from './LabTerminal';
import PeriodicBoard from './PeriodicBoard';
import ReactorCore from './ReactorCore';
import SpiralCarousel from './SpiralCarousel';

export interface SuperlabFloorProps {
  data?: LabWorldData;
}

const TILE_COLS = 10;
const TILE_ROWS = 10;
const TILE_COUNT = TILE_COLS * TILE_ROWS;
const TILE_SIZE = 1.96;
const DUST_COUNT = 90;

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createBrushedSteelWallTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const rand = seededRand(8101);
  ctx.fillStyle = '#92A2AA';
  ctx.fillRect(0, 0, 512, 256);

  // Horizontal brushed steel micro-grain
  for (let y = 0; y < 256; y += 2) {
    const shade = 136 + Math.floor((rand() - 0.5) * 18);
    ctx.fillStyle = `rgba(${shade}, ${shade + 8}, ${shade + 12}, 0.18)`;
    ctx.fillRect(0, y, 512, 1);
  }

  // Subtle vertical panel seams
  ctx.fillStyle = 'rgba(26, 36, 42, 0.35)';
  for (let x = 128; x < 512; x += 128) {
    ctx.fillRect(x, 0, 2, 256);
    ctx.fillStyle = 'rgba(235, 244, 248, 0.14)';
    ctx.fillRect(x + 2, 0, 1, 256);
    ctx.fillStyle = 'rgba(26, 36, 42, 0.35)';
  }

  // Soft floor/ceiling AO gradient for realistic vertical depth
  const topAo = ctx.createLinearGradient(0, 0, 0, 56);
  topAo.addColorStop(0, 'rgba(18, 25, 30, 0.42)');
  topAo.addColorStop(1, 'rgba(18, 25, 30, 0)');
  ctx.fillStyle = topAo;
  ctx.fillRect(0, 0, 512, 56);

  const botAo = ctx.createLinearGradient(0, 200, 0, 256);
  botAo.addColorStop(0, 'rgba(18, 25, 30, 0)');
  botAo.addColorStop(1, 'rgba(18, 25, 30, 0.35)');
  ctx.fillStyle = botAo;
  ctx.fillRect(0, 200, 512, 56);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(3, 1);
  tex.needsUpdate = true;
  return tex;
}

function createEpoxyTileTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const rand = seededRand(9921);
  ctx.fillStyle = '#E4E4E4';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle epoxy terrazzo flecks
  for (let i = 0; i < 420; i += 1) {
    const x = rand() * 256;
    const y = rand() * 256;
    const s = 1 + rand() * 2.2;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(255,255,255,0.1)' : 'rgba(24,10,12,0.1)';
    ctx.fillRect(x, y, s, s);
  }

  // Slight worn gloss center sheen
  const sheen = ctx.createRadialGradient(128, 128, 12, 128, 128, 160);
  sheen.addColorStop(0, 'rgba(255,255,255,0.08)');
  sheen.addColorStop(1, 'rgba(15,8,8,0.12)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, 256, 256);

  // Micro-grout bevel edge
  ctx.strokeStyle = 'rgba(20, 8, 10, 0.32)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 250);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSteelDeckCeilingTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#252E34';
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 32) {
    ctx.fillStyle = '#2E3940';
    ctx.fillRect(x, 0, 14, 256);
    ctx.fillStyle = '#1B2226';
    ctx.fillRect(x + 14, 0, 4, 256);
  }

  ctx.strokeStyle = 'rgba(12, 16, 18, 0.4)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(256, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.needsUpdate = true;
  return tex;
}

function createContactAoTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  grad.addColorStop(0, 'rgba(6, 9, 11, 0.56)');
  grad.addColorStop(0.6, 'rgba(6, 9, 11, 0.24)');
  grad.addColorStop(1, 'rgba(6, 9, 11, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSoftMoteTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.45)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createDustPointsGeometry(): THREE.BufferGeometry {
  const rand = seededRand(4411);
  const positions = new Float32Array(DUST_COUNT * 3);
  for (let i = 0; i < DUST_COUNT; i += 1) {
    positions[i * 3] = (rand() - 0.5) * 16.5;
    positions[i * 3 + 1] = 0.65 + rand() * 4.3;
    positions[i * 3 + 2] = (rand() - 0.5) * 16.5;
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  return geom;
}

function createElevatorSignTexture(
  title = 'BASEMENT',
  subtitle = 'ELEVATOR',
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#12181B';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#B3192B';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 176);

  ctx.fillStyle = '#B3192B';
  ctx.font = '700 84px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('B1', 150, 96);

  ctx.fillStyle = '#E4E2D0';
  ctx.font = '700 34px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(title, 248, 78);
  ctx.fillStyle = '#A4ACA9';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(subtitle, 248, 122);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function IndustrialElevatorFacade({
  title,
  subtitle,
}: {
  title?: string;
  subtitle?: string;
}) {
  const { locale } = usePreferences();
  const startElevatorTransition = useLabStore((s) => s.startElevatorTransition);
  const setHoveredLabel = useLabStore((s) => s.setHoveredLabel);
  const signTex = useMemo(() => createElevatorSignTexture(title, subtitle), [title, subtitle]);

  useEffect(() => {
    return () => {
      signTex?.dispose();
    };
  }, [signTex]);

  return (
    <group
      name="industrial-elevator-l1"
      position={[-8.25, 0, 8.25]}
      rotation={[0, (Math.PI * 3) / 4, 0]}
    >
      {/* Shaft housing */}
      <mesh position={[0, 1.8, -0.35]} frustumCulled={false}>
        <boxGeometry args={[2.5, 3.6, 1.8]} />
        <meshStandardMaterial color="#252E33" roughness={0.5} metalness={0.72} />
      </mesh>
      {/* Double brushed steel sliding doors */}
      <mesh position={[-0.46, 1.28, 0.56]} frustumCulled={false}>
        <boxGeometry args={[0.88, 2.52, 0.06]} />
        <meshStandardMaterial color="#4A575E" roughness={0.38} metalness={0.82} />
      </mesh>
      <mesh position={[0.46, 1.28, 0.56]} frustumCulled={false}>
        <boxGeometry args={[0.88, 2.52, 0.06]} />
        <meshStandardMaterial color="#4A575E" roughness={0.38} metalness={0.82} />
      </mesh>
      {/* Door center seam */}
      <mesh position={[0, 1.28, 0.595]} frustumCulled={false}>
        <boxGeometry args={[0.04, 2.52, 0.02]} />
        <meshStandardMaterial color="#0E1315" roughness={0.9} />
      </mesh>
      {/* Steel threshold bar */}
      <mesh position={[0, 0.04, 0.6]} frustumCulled={false}>
        <boxGeometry args={[1.95, 0.08, 0.14]} />
        <meshStandardMaterial color="#38BDF8" roughness={0.5} metalness={0.25} />
      </mesh>
      {/* Side frame mullions */}
      <mesh position={[-1.02, 1.32, 0.57]} frustumCulled={false}>
        <boxGeometry args={[0.24, 2.64, 0.14]} />
        <meshStandardMaterial color="#1B2226" roughness={0.48} metalness={0.72} />
      </mesh>
      <mesh position={[1.02, 1.32, 0.57]} frustumCulled={false}>
        <boxGeometry args={[0.24, 2.64, 0.14]} />
        <meshStandardMaterial color="#1B2226" roughness={0.48} metalness={0.72} />
      </mesh>
      {/* Lit B1 call button */}
      <mesh
        position={[1.02, 1.18, 0.66]}
        frustumCulled={false}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer';
          setHoveredLabel(locale === 'id' ? 'Lift ke B1 - Basement' : 'Elevator to B1 - Basement');
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
          setHoveredLabel(null);
        }}
        onClick={(e) => {
          e.stopPropagation();
          startElevatorTransition('B1');
        }}
      >
        <boxGeometry args={[0.1, 0.18, 0.05]} />
        <meshStandardMaterial
          color="#B3192B"
          emissive="#B3192B"
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>
      {/* Glowing B1 header sign */}
      <mesh position={[0, 2.98, 0.58]} frustumCulled={false}>
        <planeGeometry args={[1.56, 0.58]} />
        <meshBasicMaterial map={signTex ?? undefined} color="#FFFFFF" toneMapped={false} />
      </mesh>
      <pointLight position={[0, 2.95, 1.1]} intensity={0.9} distance={5} decay={2} color="#B3192B" />
    </group>
  );
}

/**
 * Procedural 20m × 20m Breaking Bad Superlab (L1):
 * - Epoxy Red floor tiles (InstancedMesh, frustumCulled={false})
 * - Brushed Steel walls + structural I-beam ribs (InstancedMesh)
 * - Chemical Yellow overhead pipes + structural bolts (InstancedMesh)
 * - Cold clinical neon strips + central Reactor Core cyan lighting
 * - Mounts ReactorCore, SpiralCarousel, PeriodicBoard, ExperimentDesk, LabTerminal, IndustrialElevatorFacade
 */
export default function SuperlabFloor({ data }: SuperlabFloorProps) {
  const height = ROOM_HEIGHT.L1;

  const tilesRef = useRef<THREE.InstancedMesh | null>(null);
  const ribsRef = useRef<THREE.InstancedMesh | null>(null);
  const pipesRef = useRef<THREE.InstancedMesh | null>(null);
  const flangesRef = useRef<THREE.InstancedMesh | null>(null);
  const boltsRef = useRef<THREE.InstancedMesh | null>(null);
  const neonStripsRef = useRef<THREE.InstancedMesh | null>(null);
  const lightConesRef = useRef<THREE.InstancedMesh | null>(null);
  const conduitsRef = useRef<THREE.InstancedMesh | null>(null);
  const drumsRef = useRef<THREE.InstancedMesh | null>(null);
  const drumBandsRef = useRef<THREE.InstancedMesh | null>(null);
  const dustRef = useRef<THREE.Points | null>(null);
  const reducedMotionRef = useRef(false);

  const wallTex = useMemo(() => createBrushedSteelWallTexture(), []);
  const tileTex = useMemo(() => createEpoxyTileTexture(), []);
  const ceilingTex = useMemo(() => createSteelDeckCeilingTexture(), []);
  const aoTex = useMemo(() => createContactAoTexture(), []);
  const moteTex = useMemo(() => createSoftMoteTexture(), []);
  const dustGeom = useMemo(() => createDustPointsGeometry(), []);

  useEffect(() => {
    reducedMotionRef.current =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }, []);

  useEffect(() => () => wallTex?.dispose(), [wallTex]);
  useEffect(() => () => tileTex?.dispose(), [tileTex]);
  useEffect(() => () => ceilingTex?.dispose(), [ceilingTex]);
  useEffect(() => () => aoTex?.dispose(), [aoTex]);
  useEffect(() => () => moteTex?.dispose(), [moteTex]);
  useEffect(() => () => dustGeom.dispose(), [dustGeom]);

  useFrame(({ clock }) => {
    if (reducedMotionRef.current || !dustRef.current) return;
    const t = clock.getElapsedTime();
    dustRef.current.rotation.y = t * 0.015;
    dustRef.current.position.y = Math.sin(t * 0.35) * 0.08;
  });

  // Epoxy Red floor tiles (10×10 grid with subtle tonal variation)
  useEffect(() => {
    const mesh = tilesRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const palette = ['#6F2427', '#76282B', '#682124', '#7C2B2E'];

    let idx = 0;
    for (let r = 0; r < TILE_ROWS; r += 1) {
      for (let c = 0; c < TILE_COLS; c += 1) {
        const x = -9 + c * 2;
        const z = -9 + r * 2;
        dummy.position.set(x, 0.008, z);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx, dummy.matrix);

        const hash = (r * 17 + c * 31) % palette.length;
        color.set(palette[hash]);
        mesh.setColorAt(idx, color);
        idx += 1;
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  // Brushed Steel vertical structural ribs along all four walls (20 ribs total)
  useEffect(() => {
    const mesh = ribsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const positions = [-8, -4, 0, 4, 8];
    let idx = 0;

    // North & South walls
    for (const x of positions) {
      dummy.position.set(x, height / 2, -9.86);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx++, dummy.matrix);

      dummy.position.set(x, height / 2, 9.86);
      dummy.rotation.set(0, Math.PI, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx++, dummy.matrix);
    }
    // West & East walls
    for (const z of positions) {
      dummy.position.set(-9.86, height / 2, z);
      dummy.rotation.set(0, Math.PI / 2, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx++, dummy.matrix);

      dummy.position.set(9.86, height / 2, z);
      dummy.rotation.set(0, -Math.PI / 2, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(idx++, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [height]);

  // Chemical Yellow overhead pipes + flanges + structural bolts
  useEffect(() => {
    const pipes = pipesRef.current;
    const flanges = flangesRef.current;
    const bolts = boltsRef.current;
    const dummy = new THREE.Object3D();

    if (pipes) {
      let idx = 0;
      const xRuns = [-6.8, -3.8, 3.8, 6.8];
      for (const x of xRuns) {
        dummy.position.set(x, height - 0.58, 0);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        pipes.setMatrixAt(idx++, dummy.matrix);
      }
      const zRuns = [-6.4, -3.6, 3.6, 6.4];
      for (const z of zRuns) {
        dummy.position.set(0, height - 0.92, z);
        dummy.rotation.set(0, 0, Math.PI / 2);
        dummy.scale.set(0.85, 1, 0.85);
        dummy.updateMatrix();
        pipes.setMatrixAt(idx++, dummy.matrix);
      }
      pipes.instanceMatrix.needsUpdate = true;
    }

    if (flanges) {
      let idx = 0;
      const xRuns = [-6.8, -3.8, 3.8, 6.8];
      const zOffsets = [-6, 0, 6];
      for (const x of xRuns) {
        for (const z of zOffsets) {
          dummy.position.set(x, height - 0.58, z);
          dummy.rotation.set(Math.PI / 2, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          flanges.setMatrixAt(idx++, dummy.matrix);
        }
      }
      const zRuns = [-6.4, -3.6, 3.6, 6.4];
      const xOffsets = [-6, 0, 6];
      for (const z of zRuns) {
        for (const x of xOffsets) {
          dummy.position.set(x, height - 0.92, z);
          dummy.rotation.set(0, 0, Math.PI / 2);
          dummy.scale.set(0.88, 1, 0.88);
          dummy.updateMatrix();
          flanges.setMatrixAt(idx++, dummy.matrix);
        }
      }
      flanges.instanceMatrix.needsUpdate = true;
    }

    if (bolts) {
      let idx = 0;
      const wallPositions = [-8, -4, 0, 4, 8];
      for (const p of wallPositions) {
        // Two bolts near top dado of each rib on north/south/east/west
        const coords: Array<[number, number, number, number, number]> = [
          [p, 1.32, -9.71, Math.PI / 2, 0],
          [p, 1.32, 9.71, -Math.PI / 2, 0],
          [-9.71, 1.32, p, 0, Math.PI / 2],
          [9.71, 1.32, p, 0, -Math.PI / 2],
        ];
        for (const [bx, by, bz, rx, rz] of coords) {
          dummy.position.set(bx, by, bz);
          dummy.rotation.set(rx, 0, rz);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          bolts.setMatrixAt(idx++, dummy.matrix);
        }
      }
      bolts.instanceMatrix.needsUpdate = true;
    }
  }, [height]);

  // Cold clinical neon ceiling strip fixtures + soft volumetric light cones + conduits + corner drums
  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (neonStripsRef.current) {
      const xs = [-5.4, 5.4];
      const zs = [-5.5, 0, 5.5];
      let idx = 0;
      for (const x of xs) {
        for (const z of zs) {
          dummy.position.set(x, height - 0.14, z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          neonStripsRef.current.setMatrixAt(idx++, dummy.matrix);
        }
      }
      neonStripsRef.current.instanceMatrix.needsUpdate = true;
    }

    if (lightConesRef.current) {
      const xs = [-5.4, 5.4];
      const zs = [-5.5, 0, 5.5];
      let idx = 0;
      for (const x of xs) {
        for (const z of zs) {
          dummy.position.set(x, height * 0.5 + 0.1, z);
          dummy.rotation.set(0, 0, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          lightConesRef.current.setMatrixAt(idx++, dummy.matrix);
        }
      }
      lightConesRef.current.instanceMatrix.needsUpdate = true;
    }

    if (conduitsRef.current) {
      const cRuns = [-8.2, -1.9, 1.9, 8.2];
      let idx = 0;
      for (const x of cRuns) {
        dummy.position.set(x, height - 0.34, 0);
        dummy.rotation.set(Math.PI / 2, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        conduitsRef.current.setMatrixAt(idx++, dummy.matrix);
      }
      conduitsRef.current.instanceMatrix.needsUpdate = true;
    }

    const drumCoords: Array<[number, number]> = [
      [-8.6, -8.6],
      [-7.85, -8.8],
      [8.6, -8.6],
      [7.85, -8.8],
    ];
    if (drumsRef.current) {
      drumCoords.forEach(([dx, dz], i) => {
        dummy.position.set(dx, 0.46, dz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        drumsRef.current?.setMatrixAt(i, dummy.matrix);
      });
      drumsRef.current.instanceMatrix.needsUpdate = true;
    }
    if (drumBandsRef.current) {
      drumCoords.forEach(([dx, dz], i) => {
        dummy.position.set(dx, 0.52, dz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        drumBandsRef.current?.setMatrixAt(i, dummy.matrix);
      });
      drumBandsRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [height]);

  const initialItems = data?.initialItems ?? [];
  const featuredProjects =
    data?.featuredProjects && data.featuredProjects.length > 0
      ? data.featuredProjects
      : initialItems;
  const initialTotal = data?.initialItemsTotal ?? initialItems.length;
  const initialTotalPages = data?.initialItemsTotalPages ?? 1;
  const skills = data?.skills ?? [];
  const records = data?.records ?? [];
  const books = data?.books ?? [];
  const hologramCutoutUrl = data?.basement.hologramCutoutUrl;

  return (
    <group name="superlab-floor-root">
      <color attach="background" args={['#1D272C']} />
      <fog attach="fog" args={['#1D272C', 12, 29]} />

      {/* Deeper clinical industrial lighting with cool overhead neon + warm red epoxy bounce */}
      <hemisphereLight args={['#DDF1FA', '#3D1719', 0.68]} />
      <directionalLight position={[4, 5.2, 6]} intensity={0.72} color="#EBF6FC" />
      <pointLight position={[-5.4, 4.7, 0]} intensity={1.15} distance={15} decay={2} color="#DFF4FF" />
      <pointLight position={[5.4, 4.7, 0]} intensity={1.15} distance={15} decay={2} color="#DFF4FF" />
      <pointLight position={[0, 4.5, -6.2]} intensity={1.05} distance={13} decay={2} color="#E6F8FF" />
      <pointLight position={[0, 4.2, 6.2]} intensity={0.75} distance={12} decay={2} color="#D8EEFA" />

      {/* Dark Epoxy grout sub-floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow frustumCulled={false}>
        <planeGeometry args={[20.2, 20.2]} />
        <meshStandardMaterial color="#240E10" roughness={0.85} />
      </mesh>

      {/* Instanced Epoxy Red floor tiles with procedural terrazzo grain */}
      <instancedMesh
        ref={tilesRef}
        args={[undefined, undefined, TILE_COUNT]}
        receiveShadow
        frustumCulled={false}
      >
        <planeGeometry args={[TILE_SIZE, TILE_SIZE]} />
        <meshStandardMaterial map={tileTex ?? undefined} roughness={0.32} metalness={0.16} />
      </instancedMesh>

      {/* Soft radial contact-AO shadow planes grounding major stations */}
      {aoTex && (
        <group name="superlab-contact-ao">
          <mesh position={[0, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} frustumCulled={false}>
            <planeGeometry args={[4.8, 4.8]} />
            <meshBasicMaterial map={aoTex} transparent depthWrite={false} opacity={0.82} />
          </mesh>
          <mesh position={[8.1, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} frustumCulled={false}>
            <planeGeometry args={[3.2, 5.2]} />
            <meshBasicMaterial map={aoTex} transparent depthWrite={false} opacity={0.76} />
          </mesh>
          <mesh position={[-8.1, 0.015, 0]} rotation={[-Math.PI / 2, 0, 0]} frustumCulled={false}>
            <planeGeometry args={[3.0, 4.4]} />
            <meshBasicMaterial map={aoTex} transparent depthWrite={false} opacity={0.76} />
          </mesh>
          <mesh position={[-8.2, 0.015, -8.6]} rotation={[-Math.PI / 2, 0, 0]} frustumCulled={false}>
            <planeGeometry args={[2.5, 1.8]} />
            <meshBasicMaterial map={aoTex} transparent depthWrite={false} opacity={0.68} />
          </mesh>
          <mesh position={[8.2, 0.015, -8.6]} rotation={[-Math.PI / 2, 0, 0]} frustumCulled={false}>
            <planeGeometry args={[2.5, 1.8]} />
            <meshBasicMaterial map={aoTex} transparent depthWrite={false} opacity={0.68} />
          </mesh>
        </group>
      )}

      {/* Industrial ribbed steel ceiling deck */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, height, 0]} frustumCulled={false}>
        <planeGeometry args={[20.2, 20.2]} />
        <meshStandardMaterial
          map={ceilingTex ?? undefined}
          color="#6A7880"
          roughness={0.72}
          metalness={0.44}
        />
      </mesh>

      {/* Brushed Steel outer walls with vertical seams & AO gradient */}
      <mesh position={[0, height / 2, -10]} frustumCulled={false}>
        <planeGeometry args={[20.2, height]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#A6B4BA" roughness={0.46} metalness={0.52} />
      </mesh>
      <mesh position={[0, height / 2, 10]} rotation={[0, Math.PI, 0]} frustumCulled={false}>
        <planeGeometry args={[20.2, height]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#A6B4BA" roughness={0.46} metalness={0.52} />
      </mesh>
      <mesh position={[-10, height / 2, 0]} rotation={[0, Math.PI / 2, 0]} frustumCulled={false}>
        <planeGeometry args={[20.2, height]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#9BAAB0" roughness={0.46} metalness={0.52} />
      </mesh>
      <mesh position={[10, height / 2, 0]} rotation={[0, -Math.PI / 2, 0]} frustumCulled={false}>
        <planeGeometry args={[20.2, height]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#9BAAB0" roughness={0.46} metalness={0.52} />
      </mesh>

      {/* Dark brushed steel dado lower wainscot band along all walls */}
      <mesh position={[0, 0.65, -9.97]} frustumCulled={false}>
        <planeGeometry args={[20, 1.3]} />
        <meshStandardMaterial color="#48545B" roughness={0.5} metalness={0.58} />
      </mesh>
      <mesh position={[0, 0.65, 9.97]} rotation={[0, Math.PI, 0]} frustumCulled={false}>
        <planeGeometry args={[20, 1.3]} />
        <meshStandardMaterial color="#48545B" roughness={0.5} metalness={0.58} />
      </mesh>
      <mesh position={[-9.97, 0.65, 0]} rotation={[0, Math.PI / 2, 0]} frustumCulled={false}>
        <planeGeometry args={[20, 1.3]} />
        <meshStandardMaterial color="#48545B" roughness={0.5} metalness={0.58} />
      </mesh>
      <mesh position={[9.97, 0.65, 0]} rotation={[0, -Math.PI / 2, 0]} frustumCulled={false}>
        <planeGeometry args={[20, 1.3]} />
        <meshStandardMaterial color="#48545B" roughness={0.5} metalness={0.58} />
      </mesh>

      {/* Subtle cyan wall datum stripe */}
      <mesh position={[0, 1.34, -9.96]} frustumCulled={false}>
        <planeGeometry args={[20, 0.08]} />
        <meshStandardMaterial color="#38BDF8" roughness={0.48} metalness={0.22} />
      </mesh>
      <mesh position={[0, 1.34, 9.96]} rotation={[0, Math.PI, 0]} frustumCulled={false}>
        <planeGeometry args={[20, 0.08]} />
        <meshStandardMaterial color="#38BDF8" roughness={0.48} metalness={0.22} />
      </mesh>
      <mesh position={[-9.96, 1.34, 0]} rotation={[0, Math.PI / 2, 0]} frustumCulled={false}>
        <planeGeometry args={[20, 0.08]} />
        <meshStandardMaterial color="#38BDF8" roughness={0.48} metalness={0.22} />
      </mesh>
      <mesh position={[9.96, 1.34, 0]} rotation={[0, -Math.PI / 2, 0]} frustumCulled={false}>
        <planeGeometry args={[20, 0.08]} />
        <meshStandardMaterial color="#38BDF8" roughness={0.48} metalness={0.22} />
      </mesh>

      {/* Instanced structural I-beam wall ribs */}
      <instancedMesh ref={ribsRef} args={[undefined, undefined, 20]} frustumCulled={false}>
        <boxGeometry args={[0.26, height, 0.28]} />
        <meshStandardMaterial color="#586770" roughness={0.44} metalness={0.68} />
      </instancedMesh>

      {/* Instanced structural bolts on wall ribs */}
      <instancedMesh ref={boltsRef} args={[undefined, undefined, 20]} frustumCulled={false}>
        <cylinderGeometry args={[0.04, 0.04, 0.08, 6]} />
        <meshStandardMaterial color="#A0B0B8" roughness={0.32} metalness={0.86} />
      </instancedMesh>

      {/* Instanced cyan overhead industrial pipes */}
      <instancedMesh ref={pipesRef} args={[undefined, undefined, 8]} frustumCulled={false}>
        <cylinderGeometry args={[0.16, 0.16, 20, 14]} />
        <meshStandardMaterial color="#38BDF8" roughness={0.42} metalness={0.36} />
      </instancedMesh>

      {/* Instanced pipe flanges */}
      <instancedMesh ref={flangesRef} args={[undefined, undefined, 24]} frustumCulled={false}>
        <cylinderGeometry args={[0.24, 0.24, 0.12, 14]} />
        <meshStandardMaterial color="#404D54" roughness={0.4} metalness={0.78} />
      </instancedMesh>

      {/* Instanced cold clinical neon ceiling strip lights */}
      <instancedMesh ref={neonStripsRef} args={[undefined, undefined, 6]} frustumCulled={false}>
        <boxGeometry args={[1.35, 0.08, 3.2]} />
        <meshStandardMaterial
          color="#FFFFFF"
          emissive="#E8F6FF"
          emissiveIntensity={1.65}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Instanced subtle additive volumetric light cones under neon bays (1 draw call) */}
      <instancedMesh ref={lightConesRef} args={[undefined, undefined, 6]} frustumCulled={false}>
        <coneGeometry args={[2.35, height - 0.5, 16, 1, true]} />
        <meshBasicMaterial
          color="#BCEBFF"
          transparent
          opacity={0.042}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </instancedMesh>

      {/* Faint cyan halo column around the Reactor Core */}
      <mesh position={[0, height * 0.5, 0]} frustumCulled={false}>
        <cylinderGeometry args={[2.05, 2.55, height - 0.4, 24, 1, true]} />
        <meshBasicMaterial
          color="#38BDF8"
          transparent
          opacity={0.045}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Instanced overhead dark steel conduit rails */}
      <instancedMesh ref={conduitsRef} args={[undefined, undefined, 4]} frustumCulled={false}>
        <cylinderGeometry args={[0.055, 0.055, 20, 8]} />
        <meshStandardMaterial color="#252E34" roughness={0.55} metalness={0.76} />
      </instancedMesh>

      {/* Instanced stainless steel chemical drums tucked cleanly in back corners */}
      <instancedMesh ref={drumsRef} args={[undefined, undefined, 4]} frustumCulled={false}>
        <cylinderGeometry args={[0.28, 0.28, 0.92, 14]} />
        <meshStandardMaterial color="#3A4A54" roughness={0.38} metalness={0.74} />
      </instancedMesh>
      <instancedMesh ref={drumBandsRef} args={[undefined, undefined, 4]} frustumCulled={false}>
        <cylinderGeometry args={[0.292, 0.292, 0.16, 14]} />
        <meshStandardMaterial color="#38BDF8" roughness={0.48} metalness={0.28} />
      </instancedMesh>

      {/* Lightweight cleanroom floating ionization/dust motes (1 draw call) */}
      <points ref={dustRef} geometry={dustGeom} frustumCulled={false}>
        <pointsMaterial
          color="#38BDF8"
          map={moteTex ?? undefined}
          size={0.085}
          transparent
          opacity={0.48}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          sizeAttenuation
        />
      </points>

      {/* Core & Stations */}
      <ReactorCore hologramCutoutUrl={hologramCutoutUrl} />
      <SpiralCarousel
        initialItems={initialItems}
        initialTotal={initialTotal}
        initialTotalPages={initialTotalPages}
      />
      <PeriodicBoard skills={skills} title={data?.lab?.periodicBoardTitle} />
      <ExperimentDesk items={featuredProjects} />
      <LabTerminal
        records={records}
        books={books}
        header={data?.lab?.terminalHeader}
      />
      <IndustrialElevatorFacade
        title={data?.lab?.elevatorTitle}
        subtitle={data?.lab?.elevatorSubtitle}
      />
    </group>
  );
}
