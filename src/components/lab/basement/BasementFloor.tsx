import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { DEFAULT_BASEMENT_PROFILE, type BilingualText, type Locale } from '../../../data/portfolio';
import { ROOM_HEIGHT } from '../../../lib/lab/constants';
import { usePreferences } from '../../../lib/preferences';
import type { LabWorldData } from '../LabExperience';

export interface BasementFloorProps {
  data?: LabWorldData;
}

function makeSeededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createConcreteFloorTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const rand = makeSeededRandom(1999);
  ctx.fillStyle = '#252724';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle concrete mottling
  for (let i = 0; i < 650; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 6 + rand() * 34;
    const shade = 30 + Math.floor(rand() * 22);
    const alpha = 0.04 + rand() * 0.08;
    ctx.fillStyle = `rgba(${shade}, ${shade + 1}, ${shade - 1}, ${alpha})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hairline slab seams
  ctx.strokeStyle = 'rgba(12, 13, 12, 0.55)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    const pos = i * 128;
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, pos);
    ctx.lineTo(512, pos);
    ctx.stroke();
  }

  // Sparse fine aggregate specks
  for (let i = 0; i < 900; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const w = 1 + rand() * 2;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(228,226,208,0.03)' : 'rgba(8,9,8,0.14)';
    ctx.fillRect(x, y, w, w);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

function createConcreteWallTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const rand = makeSeededRandom(2049);
  ctx.fillStyle = '#2d302c';
  ctx.fillRect(0, 0, 512, 256);

  // Horizontal board-formed bands
  for (let y = 0; y < 256; y += 32) {
    const delta = Math.floor((rand() - 0.5) * 10);
    ctx.fillStyle = `rgb(${44 + delta}, ${47 + delta}, ${43 + delta})`;
    ctx.fillRect(0, y, 512, 31);
    ctx.fillStyle = 'rgba(12,13,12,0.35)';
    ctx.fillRect(0, y + 31, 512, 1);
  }

  // Subtle vertical damp streaks near top and bottom
  for (let i = 0; i < 28; i++) {
    const x = rand() * 512;
    const h = 40 + rand() * 110;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, 'rgba(10,11,10,0.22)');
    grad.addColorStop(1, 'rgba(10,11,10,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 6 + rand() * 14, h);
  }

  // Damp lower plinth gradient
  const plinth = ctx.createLinearGradient(0, 175, 0, 256);
  plinth.addColorStop(0, 'rgba(10,12,11,0)');
  plinth.addColorStop(1, 'rgba(10,12,11,0.45)');
  ctx.fillStyle = plinth;
  ctx.fillRect(0, 175, 512, 81);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(2, 1);
  tex.needsUpdate = true;
  return tex;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function createRulesWallTexture(
  rules: BilingualText[],
  locale: Locale,
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const isId = locale === 'id';
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const rand = makeSeededRandom(4242);
  ctx.fillStyle = '#1e211f';
  ctx.fillRect(0, 0, 1024, 480);

  // Subtle chalk smudge clouds
  for (let i = 0; i < 45; i++) {
    const x = rand() * 1024;
    const y = rand() * 480;
    const r = 24 + rand() * 80;
    ctx.fillStyle = `rgba(228, 226, 208, ${0.015 + rand() * 0.025})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Border frame lines
  ctx.strokeStyle = 'rgba(217, 130, 146, 0.55)';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 976, 432);

  // Stenciled Soap Pink accent bar
  ctx.fillStyle = '#C96478';
  ctx.fillRect(58, 60, 14, 44);

  ctx.fillStyle = '#E4E2D0';
  ctx.font = '700 44px "Chakra Petch", sans-serif';
  ctx.fillText(isId ? 'ATURAN BASEMENT' : 'BASEMENT RULES', 88, 97);

  ctx.strokeStyle = 'rgba(228, 226, 208, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(58, 128);
  ctx.lineTo(966, 128);
  ctx.stroke();

  const openingRules = rules.slice(0, 4);
  let y = 188;

  if (openingRules.length === 0) {
    ctx.fillStyle = '#A4ACA9';
    ctx.font = '500 28px "IBM Plex Sans", sans-serif';
    ctx.fillText(
      isId
        ? 'Periksa dinding ini untuk membaca catatan & aturan.'
        : 'Inspect this wall to read personal notes & rules.',
      64,
      y,
    );
  } else {
    openingRules.forEach((rule, index) => {
      if (y > 410) return;
      ctx.fillStyle = '#DC7D91';
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.fillText(`#${index + 1}`, 62, y);

      ctx.fillStyle = '#E4E2D0';
      ctx.font = '600 29px "IBM Plex Sans", sans-serif';
      const ruleText = isId ? rule.id || rule.en : rule.en || rule.id;
      const lines = wrapLines(ctx, ruleText, 815).slice(0, 2);
      lines.forEach((line, lineIdx) => {
        ctx.fillText(line, 128, y + lineIdx * 36);
      });

      y += lines.length > 1 ? 102 : 76;
    });
  }

  ctx.fillStyle = 'rgba(228, 226, 208, 0.45)';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText(isId ? '[ E ] BACA SELENGKAPNYA' : '[ E ] READ FULL WALL', isId ? 700 : 748, 434);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createCrtScreenTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#0c1f1c';
  ctx.fillRect(0, 0, 256, 192);

  // Phosphor radial wash
  const glow = ctx.createRadialGradient(128, 96, 18, 128, 96, 140);
  glow.addColorStop(0, 'rgba(120, 214, 198, 0.48)');
  glow.addColorStop(1, 'rgba(10, 24, 22, 0.1)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 192);

  // Scanlines
  ctx.fillStyle = 'rgba(6, 14, 12, 0.34)';
  for (let y = 0; y < 192; y += 4) {
    ctx.fillRect(0, y, 256, 2);
  }

  // Minimal retro signal bars & status cue
  ctx.fillStyle = '#8FE8D9';
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillText('CH 02 // B1', 20, 34);
  ctx.fillStyle = 'rgba(143, 232, 217, 0.6)';
  ctx.fillRect(20, 56, 120, 3);
  ctx.fillRect(20, 74, 186, 8);
  ctx.fillRect(20, 92, 152, 8);
  ctx.fillRect(20, 110, 168, 8);

  // Soap-pink tiny signal pip
  ctx.fillStyle = '#DC7D91';
  ctx.fillRect(20, 148, 42, 12);
  ctx.fillStyle = '#8FE8D9';
  ctx.font = '600 12px "JetBrains Mono", monospace';
  ctx.fillText('PLAYBACK READY', 72, 158);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createElevatorLedTexture(label: string): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#090b0b';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#6B787B';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 88);

  ctx.fillStyle = '#5BC8E8';
  ctx.font = '700 44px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`▲ ${label}`, 128, 50);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export default function BasementFloor({ data }: BasementFloorProps) {
  const { locale } = usePreferences();
  const height = ROOM_HEIGHT.B1;
  const rules = data?.basement?.rules ?? DEFAULT_BASEMENT_PROFILE.rules;

  const hangingBulbRef = useRef<THREE.Group | null>(null);
  const crtLightRef = useRef<THREE.PointLight | null>(null);
  const crtMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    reducedMotionRef.current = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  }, []);

  const floorTex = useMemo(() => createConcreteFloorTexture(), []);
  const wallTex = useMemo(() => createConcreteWallTexture(), []);
  const rulesTex = useMemo(() => createRulesWallTexture(rules, locale), [rules, locale]);
  const crtTex = useMemo(() => createCrtScreenTexture(), []);
  const elevatorLedTex = useMemo(() => createElevatorLedTexture('L1'), []);

  useEffect(() => () => floorTex?.dispose(), [floorTex]);
  useEffect(() => () => wallTex?.dispose(), [wallTex]);
  useEffect(() => () => rulesTex?.dispose(), [rulesTex]);
  useEffect(() => () => crtTex?.dispose(), [crtTex]);
  useEffect(() => () => elevatorLedTex?.dispose(), [elevatorLedTex]);

  useFrame(({ clock }) => {
    if (reducedMotionRef.current) return;
    const t = clock.getElapsedTime();

    if (hangingBulbRef.current) {
      hangingBulbRef.current.rotation.z = Math.sin(t * 0.85) * 0.045;
      hangingBulbRef.current.rotation.x = Math.cos(t * 0.62) * 0.025;
    }

    const crtPulse = 1 + Math.sin(t * 11.5) * 0.03 + Math.sin(t * 27.0) * 0.02;
    if (crtLightRef.current) {
      crtLightRef.current.intensity = 1.9 * crtPulse;
    }
    if (crtMaterialRef.current) {
      crtMaterialRef.current.emissiveIntensity = 0.88 * crtPulse;
    }
  });

  return (
    <group name="basement-floor-root">
      <color attach="background" args={['#111211']} />
      <fog attach="fog" args={['#111211', 5, 19]} />

      <ambientLight intensity={0.28} color="#cfc1a5" />

      {/* Hanging warm tungsten bulb on swaying cord */}
      <group ref={hangingBulbRef} position={[0, height, -0.4]}>
        {/* Ceiling mounting rose */}
        <mesh position={[0, -0.04, 0]} frustumCulled={false}>
          <cylinderGeometry args={[0.12, 0.14, 0.08, 12]} />
          <meshStandardMaterial color="#1f211f" roughness={0.65} metalness={0.5} />
        </mesh>
        {/* Cord */}
        <mesh position={[0, -0.62, 0]} frustumCulled={false}>
          <cylinderGeometry args={[0.015, 0.015, 1.15, 8]} />
          <meshStandardMaterial color="#141614" roughness={0.9} />
        </mesh>
        {/* Metal conical shade */}
        <mesh position={[0, -1.16, 0]} frustumCulled={false}>
          <coneGeometry args={[0.28, 0.18, 16, 1, true]} />
          <meshStandardMaterial
            color="#292c28"
            roughness={0.55}
            metalness={0.65}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Glowing filament bulb */}
        <mesh position={[0, -1.24, 0]} frustumCulled={false}>
          <sphereGeometry args={[0.085, 14, 12]} />
          <meshStandardMaterial
            color="#fff1cb"
            emissive="#f0b861"
            emissiveIntensity={2.6}
            roughness={0.18}
          />
        </mesh>
        {/* Warm tungsten pool light */}
        <pointLight
          position={[0, -1.35, 0]}
          intensity={5.4}
          distance={17}
          decay={1.25}
          color="#f0be73"
        />
      </group>

      {/* Cool phosphor CRT glow at Retro Corner */}
      <pointLight
        ref={crtLightRef}
        position={[4.25, 1.32, -1.35]}
        intensity={1.9}
        distance={7.5}
        decay={1.35}
        color="#78d6c6"
      />

      {/* Subtle maroon indicator glow at Contact Booth */}
      <pointLight
        position={[-4.55, 1.9, -1.0]}
        intensity={1.85}
        distance={6.8}
        decay={1.35}
        color="#d4596c"
      />

      {/* Subtle cool return light by Industrial Elevator */}
      <pointLight
        position={[-5.9, 2.35, 4.75]}
        intensity={1.1}
        distance={5.5}
        decay={1.4}
        color="#5bc8e8"
      />

      {/* Concrete Floor */}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, 0]}
        receiveShadow
        frustumCulled={false}
      >
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial
          map={floorTex ?? undefined}
          color="#2c2e2b"
          roughness={0.93}
          metalness={0.04}
        />
      </mesh>

      {/* Subtle floor drain grate */}
      <mesh position={[0, 0.008, -2.5]} rotation={[-Math.PI / 2, 0, 0]} frustumCulled={false}>
        <planeGeometry args={[0.9, 0.9]} />
        <meshStandardMaterial color="#151715" roughness={0.65} metalness={0.6} />
      </mesh>

      {/* Ceiling */}
      <mesh
        rotation={[Math.PI / 2, 0, 0]}
        position={[0, height, 0]}
        frustumCulled={false}
      >
        <planeGeometry args={[14, 14]} />
        <meshStandardMaterial color="#191b19" roughness={0.96} />
      </mesh>

      {/* Perimeter Walls (frustumCulled={false} prevents pop-in on fast turns) */}
      <mesh position={[0, height / 2, -7]} frustumCulled={false}>
        <planeGeometry args={[14, height]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#343733" roughness={0.92} />
      </mesh>
      <mesh position={[0, height / 2, 7]} rotation={[0, Math.PI, 0]} frustumCulled={false}>
        <planeGeometry args={[14, height]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#2f322e" roughness={0.92} />
      </mesh>
      <mesh position={[-7, height / 2, 0]} rotation={[0, Math.PI / 2, 0]} frustumCulled={false}>
        <planeGeometry args={[14, height]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#30332f" roughness={0.92} />
      </mesh>
      <mesh position={[7, height / 2, 0]} rotation={[0, -Math.PI / 2, 0]} frustumCulled={false}>
        <planeGeometry args={[14, height]} />
        <meshStandardMaterial map={wallTex ?? undefined} color="#30332f" roughness={0.92} />
      </mesh>

      {/* Structural corner concrete pilasters */}
      {[
        [-6.8, -6.8],
        [6.8, -6.8],
        [6.8, 6.8],
      ].map(([cx, cz]) => (
        <mesh key={`col-${cx}-${cz}`} position={[cx, height / 2, cz]} frustumCulled={false}>
          <boxGeometry args={[0.42, height, 0.42]} />
          <meshStandardMaterial color="#232522" roughness={0.94} />
        </mesh>
      ))}

      {/* Exposed ceiling steel I-beams */}
      {[-4.2, 0, 4.2].map((bz) => (
        <mesh key={`beam-${bz}`} position={[0, height - 0.16, bz]} frustumCulled={false}>
          <boxGeometry args={[14, 0.28, 0.24]} />
          <meshStandardMaterial color="#1f211f" roughness={0.78} metalness={0.45} />
        </mesh>
      ))}

      {/* Overhead galvanized utility pipes */}
      <mesh
        position={[-2.9, height - 0.42, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.075, 0.075, 13.8, 10]} />
        <meshStandardMaterial color="#454a47" roughness={0.58} metalness={0.62} />
      </mesh>
      <mesh
        position={[3.4, height - 0.36, 0]}
        rotation={[Math.PI / 2, 0, 0]}
        frustumCulled={false}
      >
        <cylinderGeometry args={[0.06, 0.06, 13.8, 10]} />
        <meshStandardMaterial color="#3c403d" roughness={0.6} metalness={0.58} />
      </mesh>

      {/* Chalky floor baseboard strip */}
      <mesh position={[0, 0.08, -6.97]} frustumCulled={false}>
        <boxGeometry args={[14, 0.16, 0.06]} />
        <meshStandardMaterial color="#1e201d" roughness={0.95} />
      </mesh>

      {/* ============================================================
          STATION 1: Industrial Elevator (-6, 6)
          Collider: x in [-7.0, -5.1], z in [5.1, 7.0]
         ============================================================ */}
      <group name="station-elevator-b1">
        {/* Main steel shaft housing */}
        <mesh position={[-6.05, 1.52, 6.05]} frustumCulled={false}>
          <boxGeometry args={[1.9, 3.04, 1.9]} />
          <meshStandardMaterial color="#212423" roughness={0.72} metalness={0.62} />
        </mesh>

        {/* Top steel lintel */}
        <mesh position={[-6.05, 2.9, 5.1]} frustumCulled={false}>
          <boxGeometry args={[1.94, 0.36, 0.18]} />
          <meshStandardMaterial color="#161918" roughness={0.65} metalness={0.7} />
        </mesh>

        {/* Double steel doors facing -Z into the room */}
        <mesh position={[-6.43, 1.28, 5.08]} frustumCulled={false}>
          <boxGeometry args={[0.68, 2.48, 0.06]} />
          <meshStandardMaterial color="#2b302e" roughness={0.55} metalness={0.72} />
        </mesh>
        <mesh position={[-5.69, 1.28, 5.08]} frustumCulled={false}>
          <boxGeometry args={[0.68, 2.48, 0.06]} />
          <meshStandardMaterial color="#2b302e" roughness={0.55} metalness={0.72} />
        </mesh>
        {/* Center seam bumper */}
        <mesh position={[-6.06, 1.28, 5.055]} frustumCulled={false}>
          <boxGeometry args={[0.04, 2.5, 0.04]} />
          <meshStandardMaterial color="#0b0c0c" roughness={0.85} />
        </mesh>

        {/* Overhead glowing L1 return indicator */}
        <mesh position={[-6.05, 2.74, 5.0]} rotation={[0, Math.PI, 0]} frustumCulled={false}>
          <planeGeometry args={[0.92, 0.34]} />
          <meshStandardMaterial
            map={elevatorLedTex ?? undefined}
            color="#0b1012"
            emissive="#5bc8e8"
            emissiveIntensity={0.85}
            emissiveMap={elevatorLedTex ?? undefined}
            roughness={0.25}
          />
        </mesh>

        {/* Call panel & button on right frame edge */}
        <mesh position={[-5.21, 1.24, 5.07]} frustumCulled={false}>
          <boxGeometry args={[0.16, 0.32, 0.08]} />
          <meshStandardMaterial color="#181b1a" roughness={0.5} metalness={0.75} />
        </mesh>
        <mesh position={[-5.21, 1.26, 5.025]} frustumCulled={false}>
          <boxGeometry args={[0.06, 0.06, 0.03]} />
          <meshStandardMaterial
            color="#5bc8e8"
            emissive="#5bc8e8"
            emissiveIntensity={1.5}
          />
        </mesh>
      </group>

      {/* ============================================================
          STATION 2: Rules Wall (0, -6)
          Collider: x in [-2.8, 2.8], z in [-7.0, -5.5]
         ============================================================ */}
      <group name="station-rules-wall">
        {/* Concrete backing board */}
        <mesh position={[0, 1.85, -6.72]} frustumCulled={false}>
          <boxGeometry args={[5.5, 2.6, 0.52]} />
          <meshStandardMaterial color="#232523" roughness={0.92} />
        </mesh>

        {/* Chalk / stencil display surface facing +Z */}
        <mesh position={[0, 1.88, -6.44]} frustumCulled={false}>
          <planeGeometry args={[5.2, 2.34]} />
          <meshStandardMaterial
            map={rulesTex ?? undefined}
            color="#e4e2d0"
            roughness={0.9}
            metalness={0.02}
          />
        </mesh>

        {/* Chalk tray ledge */}
        <mesh position={[0, 0.62, -6.34]} frustumCulled={false}>
          <boxGeometry args={[5.2, 0.08, 0.24]} />
          <meshStandardMaterial color="#38342e" roughness={0.82} />
        </mesh>
        {/* Two small chalk sticks & a soap-pink bar accent */}
        <mesh position={[-1.4, 0.69, -6.31]} rotation={[0, 0.2, Math.PI / 2]} frustumCulled={false}>
          <cylinderGeometry args={[0.02, 0.02, 0.18, 6]} />
          <meshStandardMaterial color="#e4e2d0" roughness={0.95} />
        </mesh>
        <mesh position={[1.55, 0.7, -6.31]} rotation={[0, -0.15, 0]} frustumCulled={false}>
          <boxGeometry args={[0.24, 0.08, 0.14]} />
          <meshStandardMaterial color="#dc7d91" roughness={0.62} />
        </mesh>

        {/* Overhead work lamp strip */}
        <mesh position={[0, 3.22, -6.22]} frustumCulled={false}>
          <boxGeometry args={[2.2, 0.1, 0.18]} />
          <meshStandardMaterial color="#1a1c1a" roughness={0.55} metalness={0.6} />
        </mesh>
        <mesh position={[0, 3.16, -6.2]} frustumCulled={false}>
          <boxGeometry args={[1.95, 0.03, 0.08]} />
          <meshStandardMaterial
            color="#fff0cc"
            emissive="#e5b869"
            emissiveIntensity={1.6}
          />
        </mesh>
      </group>

      {/* ============================================================
          STATION 3: Retro Corner (5, -1)
          Collider: x in [4.1, 6.2], z in [-2.5, 0.5]
         ============================================================ */}
      <group name="station-retro-corner">
        {/* Wooden crate table for CRT TV */}
        <mesh position={[5.2, 0.42, -1.35]} frustumCulled={false}>
          <boxGeometry args={[1.45, 0.84, 1.4]} />
          <meshStandardMaterial color="#4a3c2f" roughness={0.88} />
        </mesh>
        {/* Crate slat trim */}
        <mesh position={[4.46, 0.42, -1.35]} frustumCulled={false}>
          <boxGeometry args={[0.04, 0.1, 1.38]} />
          <meshStandardMaterial color="#362b21" roughness={0.9} />
        </mesh>

        {/* Smaller crate table for vintage radio */}
        <mesh position={[5.25, 0.3, -0.15]} frustumCulled={false}>
          <boxGeometry args={[1.22, 0.6, 0.84]} />
          <meshStandardMaterial color="#3f3429" roughness={0.9} />
        </mesh>

        {/* Low-poly CRT TV facing -X toward room center */}
        <group position={[5.18, 0.84, -1.35]} rotation={[0, -Math.PI / 2, 0]}>
          {/* Main beige-olive shell */}
          <mesh position={[0, 0.42, -0.06]} frustumCulled={false}>
            <boxGeometry args={[1.08, 0.82, 0.72]} />
            <meshStandardMaterial color="#3e3b33" roughness={0.78} metalness={0.08} />
          </mesh>
          {/* Rear tapered CRT tube housing */}
          <mesh position={[0, 0.42, -0.5]} frustumCulled={false}>
            <boxGeometry args={[0.72, 0.56, 0.24]} />
            <meshStandardMaterial color="#2f2d28" roughness={0.82} />
          </mesh>
          {/* Dark screen bezel */}
          <mesh position={[-0.08, 0.43, 0.305]} frustumCulled={false}>
            <boxGeometry args={[0.8, 0.62, 0.04]} />
            <meshStandardMaterial color="#151817" roughness={0.55} />
          </mesh>
          {/* Glowing phosphor CRT screen */}
          <mesh position={[-0.08, 0.43, 0.33]} frustumCulled={false}>
            <planeGeometry args={[0.72, 0.54]} />
            <meshStandardMaterial
              ref={crtMaterialRef}
              map={crtTex ?? undefined}
              color="#78d6c6"
              emissive="#78d6c6"
              emissiveMap={crtTex ?? undefined}
              emissiveIntensity={0.88}
              roughness={0.22}
            />
          </mesh>
          {/* Control dials */}
          <mesh position={[0.42, 0.56, 0.32]} rotation={[Math.PI / 2, 0, 0]} frustumCulled={false}>
            <cylinderGeometry args={[0.055, 0.055, 0.04, 12]} />
            <meshStandardMaterial color="#1f2120" roughness={0.5} metalness={0.4} />
          </mesh>
          <mesh position={[0.42, 0.4, 0.32]} rotation={[Math.PI / 2, 0, 0]} frustumCulled={false}>
            <cylinderGeometry args={[0.045, 0.045, 0.04, 12]} />
            <meshStandardMaterial color="#8a1c2b" roughness={0.55} />
          </mesh>
          {/* Rabbit-ear antenna rods */}
          <mesh position={[-0.18, 1.04, -0.04]} rotation={[0, 0, 0.48]} frustumCulled={false}>
            <cylinderGeometry args={[0.01, 0.012, 0.56, 6]} />
            <meshStandardMaterial color="#7d8482" roughness={0.35} metalness={0.85} />
          </mesh>
          <mesh position={[0.18, 1.04, -0.04]} rotation={[0, 0, -0.48]} frustumCulled={false}>
            <cylinderGeometry args={[0.01, 0.012, 0.56, 6]} />
            <meshStandardMaterial color="#7d8482" roughness={0.35} metalness={0.85} />
          </mesh>
        </group>

        {/* Vintage radio / boombox on lower side crate facing -X */}
        <group position={[5.22, 0.6, -0.15]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh position={[0, 0.18, 0]} frustumCulled={false}>
            <boxGeometry args={[0.68, 0.34, 0.3]} />
            <meshStandardMaterial color="#252826" roughness={0.68} metalness={0.28} />
          </mesh>
          {/* Dual speaker grilles */}
          <mesh position={[-0.21, 0.17, 0.156]} rotation={[Math.PI / 2, 0, 0]} frustumCulled={false}>
            <cylinderGeometry args={[0.1, 0.1, 0.02, 14]} />
            <meshStandardMaterial color="#141615" roughness={0.82} />
          </mesh>
          <mesh position={[0.21, 0.17, 0.156]} rotation={[Math.PI / 2, 0, 0]} frustumCulled={false}>
            <cylinderGeometry args={[0.1, 0.1, 0.02, 14]} />
            <meshStandardMaterial color="#141615" roughness={0.82} />
          </mesh>
          {/* Amber tuning strip */}
          <mesh position={[0, 0.23, 0.155]} frustumCulled={false}>
            <boxGeometry args={[0.18, 0.06, 0.015]} />
            <meshStandardMaterial
              color="#e5b869"
              emissive="#e5b869"
              emissiveIntensity={1.1}
            />
          </mesh>
          {/* Handle */}
          <mesh position={[0, 0.39, 0]} frustumCulled={false}>
            <boxGeometry args={[0.42, 0.035, 0.04]} />
            <meshStandardMaterial color="#585d5a" roughness={0.5} metalness={0.65} />
          </mesh>
        </group>

        {/* Small stacked VHS tape cases */}
        <mesh position={[4.68, 0.635, -0.02]} rotation={[0, 0.22, 0]} frustumCulled={false}>
          <boxGeometry args={[0.2, 0.07, 0.32]} />
          <meshStandardMaterial color="#8a1c2b" roughness={0.75} />
        </mesh>
        <mesh position={[4.68, 0.705, -0.04]} rotation={[0, -0.1, 0]} frustumCulled={false}>
          <boxGeometry args={[0.2, 0.07, 0.32]} />
          <meshStandardMaterial color="#2b3335" roughness={0.75} />
        </mesh>
      </group>

      {/* ============================================================
          STATION 4: Contact Booth (-5, -1)
          Collider: x in [-6.2, -4.1], z in [-2.3, 0.3]
         ============================================================ */}
      <group name="station-contact-booth">
        {/* Booth back divider wall */}
        <mesh position={[-5.95, 1.18, -1.0]} frustumCulled={false}>
          <boxGeometry args={[0.18, 2.36, 2.46]} />
          <meshStandardMaterial color="#2f2728" roughness={0.86} />
        </mesh>

        {/* Side divider wings */}
        <mesh position={[-5.32, 1.14, -2.18]} frustumCulled={false}>
          <boxGeometry args={[1.28, 2.28, 0.14]} />
          <meshStandardMaterial color="#282122" roughness={0.86} />
        </mesh>
        <mesh position={[-5.32, 1.14, 0.18]} frustumCulled={false}>
          <boxGeometry args={[1.28, 2.28, 0.14]} />
          <meshStandardMaterial color="#282122" roughness={0.86} />
        </mesh>

        {/* Roof header & maroon indicator lamp */}
        <mesh position={[-5.32, 2.3, -1.0]} frustumCulled={false}>
          <boxGeometry args={[1.34, 0.12, 2.5]} />
          <meshStandardMaterial color="#1f1c1d" roughness={0.78} metalness={0.35} />
        </mesh>
        <mesh position={[-5.26, 2.19, -1.0]} frustumCulled={false}>
          <cylinderGeometry args={[0.1, 0.12, 0.1, 12]} />
          <meshStandardMaterial
            color="#e05a6d"
            emissive="#c94b5d"
            emissiveIntensity={2.0}
          />
        </mesh>

        {/* Booth desk counter */}
        <mesh position={[-5.24, 0.92, -1.0]} frustumCulled={false}>
          <boxGeometry args={[1.26, 0.08, 2.26]} />
          <meshStandardMaterial color="#3c342e" roughness={0.84} />
        </mesh>
        {/* Support apron */}
        <mesh position={[-5.78, 0.44, -1.0]} frustumCulled={false}>
          <boxGeometry args={[0.12, 0.88, 2.1]} />
          <meshStandardMaterial color="#22201e" roughness={0.9} />
        </mesh>

        {/* Low-poly wall-mounted payphone facing +X */}
        <group position={[-5.82, 1.48, -1.52]} rotation={[0, Math.PI / 2, 0]}>
          {/* Steel coin box */}
          <mesh position={[0, 0, 0.08]} frustumCulled={false}>
            <boxGeometry args={[0.38, 0.54, 0.16]} />
            <meshStandardMaterial color="#2a2f30" roughness={0.48} metalness={0.72} />
          </mesh>
          {/* Keypad plate */}
          <mesh position={[0.06, 0.04, 0.168]} frustumCulled={false}>
            <boxGeometry args={[0.16, 0.2, 0.02]} />
            <meshStandardMaterial color="#8f9694" roughness={0.4} metalness={0.55} />
          </mesh>
          {/* Handset cradle & receiver */}
          <mesh position={[-0.14, 0.04, 0.18]} frustumCulled={false}>
            <boxGeometry args={[0.08, 0.34, 0.08]} />
            <meshStandardMaterial color="#121414" roughness={0.62} />
          </mesh>
          <mesh position={[-0.14, 0.18, 0.21]} frustumCulled={false}>
            <boxGeometry args={[0.09, 0.08, 0.09]} />
            <meshStandardMaterial color="#171919" roughness={0.58} />
          </mesh>
          <mesh position={[-0.14, -0.1, 0.21]} frustumCulled={false}>
            <boxGeometry args={[0.09, 0.08, 0.09]} />
            <meshStandardMaterial color="#171919" roughness={0.58} />
          </mesh>
          {/* Subtle active LED pip */}
          <mesh position={[0.06, 0.2, 0.17]} frustumCulled={false}>
            <sphereGeometry args={[0.022, 8, 8]} />
            <meshStandardMaterial
              color="#e05a6d"
              emissive="#e05a6d"
              emissiveIntensity={1.9}
            />
          </mesh>
        </group>

        {/* Low-poly typewriter silhouette on desk facing +X */}
        <group position={[-5.16, 0.96, -0.58]} rotation={[0, Math.PI / 2, 0]}>
          {/* Stepped cast-iron chassis */}
          <mesh position={[0, 0.07, 0]} frustumCulled={false}>
            <boxGeometry args={[0.56, 0.12, 0.44]} />
            <meshStandardMaterial color="#1b1d1d" roughness={0.62} metalness={0.55} />
          </mesh>
          <mesh position={[0, 0.16, -0.09]} frustumCulled={false}>
            <boxGeometry args={[0.5, 0.12, 0.24]} />
            <meshStandardMaterial color="#232625" roughness={0.58} metalness={0.58} />
          </mesh>
          {/* Sloped keyboard bank */}
          <mesh position={[0, 0.1, 0.14]} rotation={[0.35, 0, 0]} frustumCulled={false}>
            <boxGeometry args={[0.46, 0.05, 0.2]} />
            <meshStandardMaterial color="#343836" roughness={0.7} metalness={0.35} />
          </mesh>
          {/* Maroon spacebar accent */}
          <mesh position={[0, 0.1, 0.21]} frustumCulled={false}>
            <boxGeometry args={[0.24, 0.026, 0.035]} />
            <meshStandardMaterial color="#8a1c2b" roughness={0.55} />
          </mesh>
          {/* Platen roller */}
          <mesh position={[0, 0.24, -0.11]} rotation={[0, 0, Math.PI / 2]} frustumCulled={false}>
            <cylinderGeometry args={[0.048, 0.048, 0.62, 12]} />
            <meshStandardMaterial color="#121414" roughness={0.75} />
          </mesh>
          {/* Olive-parchment sheet poking out of roller */}
          <mesh position={[0, 0.38, -0.15]} rotation={[-0.22, 0, 0]} frustumCulled={false}>
            <boxGeometry args={[0.34, 0.32, 0.012]} />
            <meshStandardMaterial color="#e4e2d0" roughness={0.92} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
