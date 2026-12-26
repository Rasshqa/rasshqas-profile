import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { usePreferences } from '../lib/preferences';

function playHatchOpenSound() {
  if (typeof window === 'undefined') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // Metallic latch clunk
    const clunk = ctx.createOscillator();
    const clunkGain = ctx.createGain();
    clunk.type = 'triangle';
    clunk.frequency.setValueAtTime(160, now);
    clunk.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    clunkGain.gain.setValueAtTime(0.18, now);
    clunkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    clunk.connect(clunkGain);
    clunkGain.connect(ctx.destination);
    clunk.start(now);
    clunk.stop(now + 0.2);

    // Hydraulic release hiss
    const bufLen = Math.floor(ctx.sampleRate * 0.55);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(620, now + 0.14);
    bp.frequency.exponentialRampToValueAtTime(220, now + 0.65);
    bp.Q.setValueAtTime(2.1, now + 0.14);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now + 0.14);
    nGain.gain.linearRampToValueAtTime(0.09, now + 0.22);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now + 0.14);
    noise.stop(now + 0.7);

    // Deep hinge creak
    const creak = ctx.createOscillator();
    const creakGain = ctx.createGain();
    creak.type = 'sawtooth';
    creak.frequency.setValueAtTime(64, now + 0.26);
    creak.frequency.linearRampToValueAtTime(42, now + 0.85);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(140, now + 0.26);
    creakGain.gain.setValueAtTime(0.001, now + 0.26);
    creakGain.gain.linearRampToValueAtTime(0.065, now + 0.36);
    creakGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
    creak.connect(lp);
    lp.connect(creakGain);
    creakGain.connect(ctx.destination);
    creak.start(now + 0.26);
    creak.stop(now + 0.92);

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1200);
  } catch {
    // Ignore audio restrictions silently
  }
}

function createConcreteSlabTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#1f2324';
  ctx.fillRect(0, 0, 512, 512);

  let s = 4141;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < 650; i += 1) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 4 + rand() * 28;
    const shade = 26 + Math.floor(rand() * 26);
    ctx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 3}, 0.08)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Expansion joint grid
  ctx.strokeStyle = 'rgba(8, 10, 10, 0.55)';
  ctx.lineWidth = 3;
  for (let p = 128; p < 512; p += 128) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(512, p);
    ctx.stroke();
  }

  // Subtle hazard stripe framing near center aperture
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

function createIronLidTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#262d30';
  ctx.fillRect(0, 0, 512, 512);

  let s = 7771;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // Brushed iron grain
  for (let y = 0; y < 512; y += 2) {
    const shade = 34 + Math.floor((rand() - 0.5) * 16);
    ctx.fillStyle = `rgba(${shade}, ${shade + 5}, ${shade + 8}, 0.25)`;
    ctx.fillRect(0, y, 512, 1);
  }

  // Outer recessed steel frame
  ctx.strokeStyle = '#5a666a';
  ctx.lineWidth = 14;
  ctx.strokeRect(22, 22, 468, 468);
  ctx.strokeStyle = '#121617';
  ctx.lineWidth = 4;
  ctx.strokeRect(42, 42, 428, 428);

  // Subtle diamond-plate bumps
  ctx.fillStyle = 'rgba(200, 212, 216, 0.09)';
  for (let y = 64; y < 448; y += 36) {
    for (let x = 64; x < 448; x += 36) {
      ctx.save();
      ctx.translate(x + ((y / 36) % 2 === 0 ? 0 : 14), y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-5, -2, 10, 4);
      ctx.restore();
    }
  }

  // Stenciled top & bottom industrial markings
  ctx.fillStyle = '#8a1c2b';
  ctx.fillRect(156, 62, 200, 12);

  ctx.fillStyle = '#e4e2d0';
  ctx.font = '700 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('IRON HATCH', 256, 114);

  ctx.fillStyle = '#e05a6d';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText('/LAB  //  L1 & B1', 256, 424);

  ctx.fillStyle = 'rgba(228, 226, 208, 0.55)';
  ctx.font = '600 16px "JetBrains Mono", monospace';
  ctx.fillText('SECTOR 01  -  AUTHORIZED', 256, 454);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

interface HatchRigProps {
  opening: boolean;
  hovered: boolean;
  onHoverChange: (next: boolean) => void;
  onTriggerOpen: () => void;
  onOpenStartTimeRef: React.MutableRefObject<number | null>;
}

const DEFAULT_CAM_POS = new THREE.Vector3(0, 3.35, 3.95);
const DEFAULT_LOOK_AT = new THREE.Vector3(0, -0.05, -0.15);

function HatchRig({
  opening,
  hovered,
  onHoverChange,
  onTriggerOpen,
  onOpenStartTimeRef,
}: HatchRigProps) {
  const { camera } = useThree();
  const lidPivotRef = useRef<THREE.Group | null>(null);
  const wheelRef = useRef<THREE.Group | null>(null);
  const boltsRef = useRef<THREE.InstancedMesh | null>(null);
  const ledMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const beaconMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const shaftLightRef = useRef<THREE.PointLight | null>(null);

  const slabTex = useMemo(() => createConcreteSlabTexture(), []);
  const lidTex = useMemo(() => createIronLidTexture(), []);
  const lookTargetRef = useRef(DEFAULT_LOOK_AT.clone());

  useEffect(() => () => slabTex?.dispose(), [slabTex]);
  useEffect(() => () => lidTex?.dispose(), [lidTex]);

  useEffect(() => {
    const bolts = boltsRef.current;
    if (!bolts) return;
    const dummy = new THREE.Object3D();
    const coords: Array<[number, number]> = [
      [-1.34, -1.34],
      [-0.45, -1.34],
      [0.45, -1.34],
      [1.34, -1.34],
      [-1.34, 1.34],
      [-0.45, 1.34],
      [0.45, 1.34],
      [1.34, 1.34],
      [-1.34, -0.45],
      [-1.34, 0.45],
      [1.34, -0.45],
      [1.34, 0.45],
    ];
    coords.forEach(([x, z], i) => {
      dummy.position.set(x, 0.145, z);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      bolts.setMatrixAt(i, dummy.matrix);
    });
    bolts.instanceMatrix.needsUpdate = true;
  }, []);

  // Reset camera and hatch when returning via bfcache
  useEffect(() => {
    if (!opening) {
      camera.position.copy(DEFAULT_CAM_POS);
      camera.lookAt(DEFAULT_LOOK_AT);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = 42;
        camera.updateProjectionMatrix();
      }
      if (lidPivotRef.current) lidPivotRef.current.rotation.x = 0;
      if (wheelRef.current) wheelRef.current.rotation.y = 0;
    }
  }, [camera, opening]);

  useFrame(({ clock }) => {
    const now = performance.now();
    const t = clock.getElapsedTime();

    if (!opening) {
      // Gentle idle hover breath & valve twitch
      const hoverBoost = hovered ? 1 : 0;
      if (wheelRef.current) {
        const targetRot = hovered ? 0.24 + Math.sin(t * 2.4) * 0.04 : 0;
        wheelRef.current.rotation.y = THREE.MathUtils.lerp(
          wheelRef.current.rotation.y,
          targetRot,
          0.12,
        );
      }
      if (lidPivotRef.current) {
        const targetLift = hovered ? -0.045 : 0;
        lidPivotRef.current.rotation.x = THREE.MathUtils.lerp(
          lidPivotRef.current.rotation.x,
          targetLift,
          0.12,
        );
      }
      if (ledMatRef.current) {
        const pulse = 1.15 + Math.sin(t * 3.1) * 0.35;
        ledMatRef.current.color.set(hovered ? '#4ade80' : '#f59e0b');
        ledMatRef.current.emissive.set(hovered ? '#22c55e' : '#f59e0b');
        ledMatRef.current.emissiveIntensity = hovered ? 2.4 : pulse;
      }
      if (shaftLightRef.current) {
        shaftLightRef.current.intensity = THREE.MathUtils.lerp(
          shaftLightRef.current.intensity,
          hoverBoost ? 5.6 : 2.8,
          0.1,
        );
      }
      camera.position.lerp(
        new THREE.Vector3(
          Math.sin(t * 0.35) * 0.08,
          DEFAULT_CAM_POS.y + (hovered ? -0.14 : 0),
          DEFAULT_CAM_POS.z + (hovered ? -0.16 : 0),
        ),
        0.08,
      );
      lookTargetRef.current.lerp(DEFAULT_LOOK_AT, 0.1);
      camera.lookAt(lookTargetRef.current);
      return;
    }

    // Animated Open & Descent sequence
    if (onOpenStartTimeRef.current === null) {
      onOpenStartTimeRef.current = now;
    }
    const elapsed = (now - onOpenStartTimeRef.current) / 1000;

    // Phase 1: Valve wheel spins 360° (0.0 -> 0.40s)
    const wheelP = THREE.MathUtils.clamp(elapsed / 0.4, 0, 1);
    const wheelEase = 1 - Math.pow(1 - wheelP, 3);
    if (wheelRef.current) {
      wheelRef.current.rotation.y = wheelEase * Math.PI * 2;
    }

    // Phase 2: Heavy iron hatch lid swings open backward on rear hinge (0.28 -> 0.94s)
    const lidP = THREE.MathUtils.clamp((elapsed - 0.28) / 0.66, 0, 1);
    const lidEase =
      lidP < 0.5 ? 4 * lidP * lidP * lidP : 1 - Math.pow(-2 * lidP + 2, 3) / 2;
    if (lidPivotRef.current) {
      lidPivotRef.current.rotation.x = -lidEase * 1.72;
    }

    // Boost shaft illumination as doors reveal the Superlab below
    if (ledMatRef.current) {
      ledMatRef.current.color.set('#4ade80');
      ledMatRef.current.emissive.set('#22c55e');
      ledMatRef.current.emissiveIntensity = 3.0;
    }
    if (beaconMatRef.current) {
      beaconMatRef.current.emissiveIntensity = 2.0 + lidEase * 2.2;
    }
    if (shaftLightRef.current) {
      shaftLightRef.current.intensity = 3.2 + lidEase * 9.5;
    }

    // Phase 3: Camera arcs overhead and plunges down into the open shaft (0.62 -> 1.24s)
    const camP = THREE.MathUtils.clamp((elapsed - 0.62) / 0.62, 0, 1);
    const camEase = camP * camP * (3 - 2 * camP);
    if (camP > 0) {
      const targetPos = new THREE.Vector3(0, -1.75, 0.2);
      const midPos = new THREE.Vector3(0, 2.35, 1.35);
      const p = new THREE.Vector3();
      if (camEase < 0.45) {
        p.lerpVectors(DEFAULT_CAM_POS, midPos, camEase / 0.45);
      } else {
        p.lerpVectors(midPos, targetPos, (camEase - 0.45) / 0.55);
      }
      camera.position.copy(p);
      lookTargetRef.current.set(0, THREE.MathUtils.lerp(-0.05, -4.8, camEase), THREE.MathUtils.lerp(-0.15, 0, camEase));
      camera.lookAt(lookTargetRef.current);

      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = THREE.MathUtils.lerp(42, 66, camEase);
        camera.updateProjectionMatrix();
      }
    }
  });

  return (
    <group>
      <color attach="background" args={['#0b0e0f']} />
      <fog attach="fog" args={['#0b0e0f', 5.5, 15]} />

      <ambientLight intensity={0.48} color="#d6dde0" />
      <directionalLight position={[4.5, 7, 5]} intensity={1.85} color="#f5f3e6" />
      <directionalLight position={[-4.5, 4, -3]} intensity={0.85} color="#7dd3fc" />
      <directionalLight position={[0, 3, -5]} intensity={0.7} color="#e05a6d" />

      {/* Surrounding concrete bunker slab framed around the hatch aperture (4 planes with center opening) */}
      <group name="bunker-slab">
        <mesh position={[0, -0.02, -4.15]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[14, 6]} />
          <meshStandardMaterial map={slabTex ?? undefined} color="#282d2f" roughness={0.92} />
        </mesh>
        <mesh position={[0, -0.02, 4.15]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[14, 6]} />
          <meshStandardMaterial map={slabTex ?? undefined} color="#282d2f" roughness={0.92} />
        </mesh>
        <mesh position={[-4.15, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6, 2.3]} />
          <meshStandardMaterial map={slabTex ?? undefined} color="#282d2f" roughness={0.92} />
        </mesh>
        <mesh position={[4.15, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[6, 2.3]} />
          <meshStandardMaterial map={slabTex ?? undefined} color="#282d2f" roughness={0.92} />
        </mesh>
      </group>

      {/* Recessed vertical steel shaft leading down into /lab */}
      <group name="lab-shaft">
        <mesh position={[0, -2.55, 0]}>
          <boxGeometry args={[2.32, 5.1, 2.32]} />
          <meshStandardMaterial color="#10171a" roughness={0.72} metalness={0.58} side={THREE.BackSide} />
        </mesh>

        {/* Concentric steel shaft collar rings */}
        {[-0.8, -1.8, -2.8, -3.8].map((ry) => (
          <mesh key={ry} position={[0, ry, 0]}>
            <boxGeometry args={[2.24, 0.1, 2.24]} />
            <meshStandardMaterial color="#273238" roughness={0.5} metalness={0.75} side={THREE.BackSide} />
          </mesh>
        ))}

        {/* Vertical ladder rails & rungs on inner rear wall */}
        <mesh position={[-0.36, -2.5, -1.02]}>
          <cylinderGeometry args={[0.032, 0.032, 4.9, 8]} />
          <meshStandardMaterial color="#7d898e" roughness={0.35} metalness={0.85} />
        </mesh>
        <mesh position={[0.36, -2.5, -1.02]}>
          <cylinderGeometry args={[0.032, 0.032, 4.9, 8]} />
          <meshStandardMaterial color="#7d898e" roughness={0.35} metalness={0.85} />
        </mesh>
        {[-0.4, -0.95, -1.5, -2.05, -2.6, -3.15, -3.7, -4.25].map((y) => (
          <mesh key={y} position={[0, y, -1.02]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.022, 0.022, 0.72, 8]} />
            <meshStandardMaterial color="#96a4a9" roughness={0.32} metalness={0.85} />
          </mesh>
        ))}

        {/* Glowing Lab beacon at shaft bottom */}
        <mesh position={[0, -4.95, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.05, 24]} />
          <meshStandardMaterial
            ref={beaconMatRef}
            color="#7dd3fc"
            emissive="#0284c7"
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>
        {/* Subtle maroon hazard collar rim near upper shaft */}
        <mesh position={[0, -0.32, 0]}>
          <boxGeometry args={[2.28, 0.06, 2.28]} />
          <meshStandardMaterial
            color="#e05a6d"
            emissive="#8a1c2b"
            emissiveIntensity={1.2}
            side={THREE.BackSide}
          />
        </mesh>
        <pointLight
          ref={shaftLightRef}
          position={[0, -1.8, 0]}
          intensity={2.8}
          distance={7.5}
          decay={1.4}
          color="#38bdf8"
        />
      </group>

      {/* Heavy cast-iron bolted bulkhead frame around aperture */}
      <group name="hatch-frame">
        <mesh position={[0, 0.06, -1.3]}>
          <boxGeometry args={[3.04, 0.14, 0.44]} />
          <meshStandardMaterial color="#2a3235" roughness={0.45} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0.06, 1.3]}>
          <boxGeometry args={[3.04, 0.14, 0.44]} />
          <meshStandardMaterial color="#2a3235" roughness={0.45} metalness={0.8} />
        </mesh>
        <mesh position={[-1.3, 0.06, 0]}>
          <boxGeometry args={[0.44, 0.14, 2.16]} />
          <meshStandardMaterial color="#2a3235" roughness={0.45} metalness={0.8} />
        </mesh>
        <mesh position={[1.3, 0.06, 0]}>
          <boxGeometry args={[0.44, 0.14, 2.16]} />
          <meshStandardMaterial color="#2a3235" roughness={0.45} metalness={0.8} />
        </mesh>

        {/* Chemical yellow caution corner strips */}
        <mesh position={[0, 0.132, 1.44]}>
          <boxGeometry args={[2.3, 0.015, 0.08]} />
          <meshStandardMaterial color="#d4a017" roughness={0.5} metalness={0.2} />
        </mesh>

        {/* Instanced 12 hex bulkhead bolts */}
        <instancedMesh ref={boltsRef} args={[undefined, undefined, 12]}>
          <cylinderGeometry args={[0.055, 0.055, 0.05, 6]} />
          <meshStandardMaterial color="#7d8a8f" roughness={0.32} metalness={0.88} />
        </instancedMesh>

        {/* Status LED indicator housing on right frame */}
        <mesh position={[1.36, 0.16, 0.85]}>
          <boxGeometry args={[0.14, 0.08, 0.24]} />
          <meshStandardMaterial color="#181c1d" roughness={0.48} metalness={0.78} />
        </mesh>
        <mesh position={[1.36, 0.21, 0.85]}>
          <sphereGeometry args={[0.042, 12, 10]} />
          <meshStandardMaterial
            ref={ledMatRef}
            color="#f59e0b"
            emissive="#f59e0b"
            emissiveIntensity={1.2}
            toneMapped={false}
          />
        </mesh>

        {/* Rear heavy steel hinge knuckles */}
        {[-0.78, 0, 0.78].map((hx) => (
          <mesh key={hx} position={[hx, 0.17, -1.16]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.085, 0.085, 0.34, 14]} />
            <meshStandardMaterial color="#485358" roughness={0.38} metalness={0.86} />
          </mesh>
        ))}

        {/* Side hydraulic damper cylinders */}
        {[-1.08, 1.08].map((dx) => (
          <mesh key={dx} position={[dx, -0.18, -0.92]} rotation={[0.55, 0, 0]}>
            <cylinderGeometry args={[0.045, 0.052, 0.9, 10]} />
            <meshStandardMaterial color="#374247" roughness={0.4} metalness={0.82} />
          </mesh>
        ))}
      </group>

      {/* Hinged Iron Hatch Lid pivoted cleanly along rear edge (z = -1.15) */}
      <group
        ref={lidPivotRef}
        position={[0, 0.15, -1.15]}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverChange(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          onHoverChange(false);
          document.body.style.cursor = '';
        }}
        onClick={(e) => {
          e.stopPropagation();
          onTriggerOpen();
        }}
      >
        {/* Main thick iron hatch plate */}
        <mesh position={[0, 0.05, 1.15]} castShadow receiveShadow>
          <boxGeometry args={[2.3, 0.12, 2.3]} />
          <meshStandardMaterial
            map={lidTex ?? undefined}
            color="#4a565b"
            roughness={0.42}
            metalness={0.82}
          />
        </mesh>
        {/* Raised structural cross-ribs */}
        <mesh position={[0, 0.125, 1.15]}>
          <boxGeometry args={[2.18, 0.04, 0.18]} />
          <meshStandardMaterial color="#2f393d" roughness={0.46} metalness={0.84} />
        </mesh>
        <mesh position={[0, 0.125, 1.15]}>
          <boxGeometry args={[0.18, 0.04, 2.18]} />
          <meshStandardMaterial color="#2f393d" roughness={0.46} metalness={0.84} />
        </mesh>

        {/* Central 3D Locking Valve Wheel */}
        <group ref={wheelRef} position={[0, 0.25, 1.15]}>
          {/* Hub pedestal */}
          <mesh position={[0, -0.09, 0]}>
            <cylinderGeometry args={[0.16, 0.22, 0.12, 16]} />
            <meshStandardMaterial color="#1f2527" roughness={0.4} metalness={0.85} />
          </mesh>
          {/* Outer steel torus rim */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.42, 0.048, 12, 32]} />
            <meshStandardMaterial color="#d8d6c0" roughness={0.34} metalness={0.78} />
          </mesh>
          {/* Maroon central locking cap */}
          <mesh position={[0, 0.015, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 0.06, 16]} />
            <meshStandardMaterial color="#8a1c2b" roughness={0.48} metalness={0.35} />
          </mesh>
          {/* Four radial spokes */}
          {[0, Math.PI / 2].map((rot) => (
            <mesh key={rot} rotation={[0, rot, Math.PI / 2]}>
              <cylinderGeometry args={[0.032, 0.032, 0.82, 10]} />
              <meshStandardMaterial color="#b4bec1" roughness={0.34} metalness={0.84} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}

export default function IronHatch3D() {
  const { locale } = usePreferences();
  const isId = locale === 'id';

  const sectionRef = useRef<HTMLElement | null>(null);
  const openStartTimeRef = useRef<number | null>(null);
  const navTimerRef = useRef<number | null>(null);

  const [mounted, setMounted] = useState(false);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [opening, setOpening] = useState(false);
  const [fadeDark, setFadeDark] = useState(false);

  useEffect(() => {
    setMounted(true);

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        if (navTimerRef.current !== null) {
          window.clearTimeout(navTimerRef.current);
          navTimerRef.current = null;
        }
        openStartTimeRef.current = null;
        setOpening(false);
        setFadeDark(false);
      }
    };

    window.addEventListener('pageshow', handlePageShow);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      if (navTimerRef.current !== null) {
        window.clearTimeout(navTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '220px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const handleOpenHatch = () => {
    if (opening) return;
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    setOpening(true);
    openStartTimeRef.current = null;
    playHatchOpenSound();

    if (prefersReduced) {
      setFadeDark(true);
      navTimerRef.current = window.setTimeout(() => {
        window.location.href = '/lab';
      }, 220);
      return;
    }

    window.setTimeout(() => setFadeDark(true), 880);
    navTimerRef.current = window.setTimeout(() => {
      window.location.href = '/lab';
    }, 1260);
  };

  return (
    <section
      ref={sectionRef}
      aria-label={isId ? 'Pintu besi 3D menuju Lab & Basement' : '3D iron hatch to Lab & Basement'}
      className="no-print border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] py-10 sm:py-14"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono-code text-xs text-[var(--text-muted)]">
              07 // {isId ? 'AKSES BAWAH TANAH' : 'UNDERGROUND ACCESS'}
            </p>
            <h2 className="font-poster poster-slant mt-1 text-3xl uppercase text-[var(--text-primary)] sm:text-4xl">
              {isId ? 'BUKA PINTU BESI' : 'OPEN THE IRON HATCH'}
            </h2>
          </div>
          <p className="max-w-md text-xs leading-relaxed text-[var(--text-muted)] sm:text-sm">
            {isId
              ? 'Klik palka besi 3D di bawah untuk memutar katup, membuka pintu, dan turun ke Superlab & Basement.'
              : 'Click the 3D iron hatch below to turn the valve, swing it open, and drop straight into the Superlab and Basement.'}
          </p>
        </div>

        <div className="relative h-[380px] w-full overflow-hidden border-2 border-[var(--border-strong)] bg-[#0b0e0f] sm:h-[440px]">
          {mounted ? (
            <Canvas
              frameloop={inView || opening ? 'always' : 'never'}
              shadows
              dpr={[1, 1.75]}
              camera={{ position: [0, 3.35, 3.95], fov: 42, near: 0.1, far: 30 }}
              gl={{
                antialias: true,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.08,
              }}
            >
              <HatchRig
                opening={opening}
                hovered={hovered}
                onHoverChange={setHovered}
                onTriggerOpen={handleOpenHatch}
                onOpenStartTimeRef={openStartTimeRef}
              />
            </Canvas>
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <p className="font-mono-code text-xs text-[#a4aca9]">
                {isId ? 'Menyiapkan palka 3D...' : 'Loading 3D Iron Hatch...'}
              </p>
            </div>
          )}

          {/* Accessible trigger bar overlaid cleanly at the bottom edge */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-[#050606]/90 via-[#050606]/45 to-transparent p-4 sm:p-5">
            <span className="font-mono-code hidden text-[11px] tracking-wider uppercase text-[#cbd5d8] sm:inline">
              {opening
                ? isId
                  ? 'Membuka palka & turun ke /lab...'
                  : 'Opening hatch & descending to /lab...'
                : hovered
                  ? isId
                    ? 'Siap dibuka. Klik untuk masuk.'
                    : 'Unlocked. Click to descend.'
                  : isId
                    ? 'Klik palka besi untuk masuk ke ruang 3D'
                    : 'Click the hatch to enter the 3D space'}
            </span>

            <button
              type="button"
              onClick={handleOpenHatch}
              disabled={opening}
              className="pointer-events-auto tactile-lift ml-auto inline-flex min-h-[46px] cursor-pointer items-center gap-2.5 border border-[#e05a6d]/80 bg-[#8a1c2b] px-5 text-xs font-bold tracking-wider uppercase text-[#f5f3e6] hover:bg-[#a32234] disabled:opacity-70"
            >
              <span>
                {opening
                  ? isId
                    ? 'Membuka...'
                    : 'Opening...'
                  : isId
                    ? 'Buka Palka'
                    : 'Open Hatch'}
              </span>
              <span aria-hidden="true" className="font-mono-code opacity-85">
                /lab
              </span>
            </button>
          </div>

          {/* Descent blackout curtain */}
          <div
            aria-hidden="true"
            className={`pointer-events-none fixed inset-0 z-[130] bg-[#050606] transition-opacity duration-300 ${
              fadeDark ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>
      </div>
    </section>
  );
}
