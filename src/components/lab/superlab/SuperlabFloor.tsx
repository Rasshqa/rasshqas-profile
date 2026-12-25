import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { ROOM_HEIGHT } from '../../../lib/lab/constants';
import { useLabStore } from '../../../lib/lab/store';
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

function createElevatorSignTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#12181B';
  ctx.fillRect(0, 0, 512, 192);
  ctx.strokeStyle = '#E05A6D';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 176);

  ctx.fillStyle = '#E05A6D';
  ctx.font = '700 84px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('B1', 150, 96);

  ctx.fillStyle = '#E4E2D0';
  ctx.font = '700 34px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('BASEMENT', 248, 78);
  ctx.fillStyle = '#A4ACA9';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText('ELEVATOR', 248, 122);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function IndustrialElevatorFacade() {
  const startElevatorTransition = useLabStore((s) => s.startElevatorTransition);
  const signTex = useMemo(() => createElevatorSignTexture(), []);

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
      {/* Chemical Yellow threshold caution bar */}
      <mesh position={[0, 0.04, 0.6]} frustumCulled={false}>
        <boxGeometry args={[1.95, 0.08, 0.14]} />
        <meshStandardMaterial color="#D4A017" roughness={0.5} metalness={0.25} />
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
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
        }}
        onClick={(e) => {
          e.stopPropagation();
          startElevatorTransition('B1');
        }}
      >
        <boxGeometry args={[0.1, 0.18, 0.05]} />
        <meshStandardMaterial
          color="#E05A6D"
          emissive="#E05A6D"
          emissiveIntensity={1.6}
          toneMapped={false}
        />
      </mesh>
      {/* Glowing B1 header sign */}
      <mesh position={[0, 2.98, 0.58]} frustumCulled={false}>
        <planeGeometry args={[1.56, 0.58]} />
        <meshBasicMaterial map={signTex ?? undefined} color="#FFFFFF" toneMapped={false} />
      </mesh>
      <pointLight position={[0, 2.95, 1.1]} intensity={0.9} distance={5} decay={2} color="#E05A6D" />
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

  // Cold clinical neon ceiling strip fixtures
  useEffect(() => {
    const mesh = neonStripsRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const xs = [-5.4, 5.4];
    const zs = [-5.5, 0, 5.5];
    let idx = 0;
    for (const x of xs) {
      for (const z of zs) {
        dummy.position.set(x, height - 0.14, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(idx++, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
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
      <color attach="background" args={['#CBD6DB']} />
      <fog attach="fog" args={['#CBD6DB', 13, 30]} />

      {/* Cold clinical ambient + directional + neon bay fill */}
      <hemisphereLight args={['#F0F8FC', '#4A1E20', 0.92]} />
      <directionalLight position={[4, 5.2, 6]} intensity={0.78} color="#F5FAFD" />
      <pointLight position={[-5.4, 4.8, 0]} intensity={0.9} distance={14} decay={2} color="#E6F6FF" />
      <pointLight position={[5.4, 4.8, 0]} intensity={0.9} distance={14} decay={2} color="#E6F6FF" />
      <pointLight position={[0, 4.6, -6]} intensity={0.75} distance={12} decay={2} color="#E6F6FF" />

      {/* Dark Epoxy grout sub-floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow frustumCulled={false}>
        <planeGeometry args={[20.2, 20.2]} />
        <meshStandardMaterial color="#2D1214" roughness={0.85} />
      </mesh>

      {/* Instanced Epoxy Red floor tiles */}
      <instancedMesh
        ref={tilesRef}
        args={[undefined, undefined, TILE_COUNT]}
        receiveShadow
        frustumCulled={false}
      >
        <planeGeometry args={[TILE_SIZE, TILE_SIZE]} />
        <meshStandardMaterial roughness={0.34} metalness={0.14} />
      </instancedMesh>

      {/* Industrial steel ceiling deck */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, height, 0]} frustumCulled={false}>
        <planeGeometry args={[20.2, 20.2]} />
        <meshStandardMaterial color="#2D373D" roughness={0.72} metalness={0.42} />
      </mesh>

      {/* Brushed Steel outer walls (frustumCulled={false} prevents pop-in on rapid turns) */}
      <mesh position={[0, height / 2, -10]} frustumCulled={false}>
        <planeGeometry args={[20.2, height]} />
        <meshStandardMaterial color="#B5C2C8" roughness={0.48} metalness={0.45} />
      </mesh>
      <mesh position={[0, height / 2, 10]} rotation={[0, Math.PI, 0]} frustumCulled={false}>
        <planeGeometry args={[20.2, height]} />
        <meshStandardMaterial color="#B5C2C8" roughness={0.48} metalness={0.45} />
      </mesh>
      <mesh position={[-10, height / 2, 0]} rotation={[0, Math.PI / 2, 0]} frustumCulled={false}>
        <planeGeometry args={[20.2, height]} />
        <meshStandardMaterial color="#AAB8BE" roughness={0.48} metalness={0.45} />
      </mesh>
      <mesh position={[10, height / 2, 0]} rotation={[0, -Math.PI / 2, 0]} frustumCulled={false}>
        <planeGeometry args={[20.2, height]} />
        <meshStandardMaterial color="#AAB8BE" roughness={0.48} metalness={0.45} />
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

      {/* Subtle Chemical Yellow wall safety stripe */}
      <mesh position={[0, 1.34, -9.96]} frustumCulled={false}>
        <planeGeometry args={[20, 0.08]} />
        <meshStandardMaterial color="#D4A017" roughness={0.48} metalness={0.22} />
      </mesh>
      <mesh position={[0, 1.34, 9.96]} rotation={[0, Math.PI, 0]} frustumCulled={false}>
        <planeGeometry args={[20, 0.08]} />
        <meshStandardMaterial color="#D4A017" roughness={0.48} metalness={0.22} />
      </mesh>
      <mesh position={[-9.96, 1.34, 0]} rotation={[0, Math.PI / 2, 0]} frustumCulled={false}>
        <planeGeometry args={[20, 0.08]} />
        <meshStandardMaterial color="#D4A017" roughness={0.48} metalness={0.22} />
      </mesh>
      <mesh position={[9.96, 1.34, 0]} rotation={[0, -Math.PI / 2, 0]} frustumCulled={false}>
        <planeGeometry args={[20, 0.08]} />
        <meshStandardMaterial color="#D4A017" roughness={0.48} metalness={0.22} />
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

      {/* Instanced Chemical Yellow overhead industrial pipes */}
      <instancedMesh ref={pipesRef} args={[undefined, undefined, 8]} frustumCulled={false}>
        <cylinderGeometry args={[0.16, 0.16, 20, 14]} />
        <meshStandardMaterial color="#D4A017" roughness={0.42} metalness={0.36} />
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

      {/* Core & Stations */}
      <ReactorCore hologramCutoutUrl={hologramCutoutUrl} />
      <SpiralCarousel
        initialItems={initialItems}
        initialTotal={initialTotal}
        initialTotalPages={initialTotalPages}
      />
      <PeriodicBoard skills={skills} />
      <ExperimentDesk items={featuredProjects} />
      <LabTerminal records={records} books={books} />
      <IndustrialElevatorFacade />
    </group>
  );
}
