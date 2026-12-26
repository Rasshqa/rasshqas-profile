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

function createContactShadowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(128, 128, 56, 128, 128, 126);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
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

  // Diamond-plate surface relief
  ctx.fillStyle = 'rgba(200, 212, 216, 0.1)';
  for (let y = 64; y < 448; y += 36) {
    for (let x = 64; x < 448; x += 36) {
      ctx.save();
      ctx.translate(x + ((y / 36) % 2 === 0 ? 0 : 14), y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-5, -2, 10, 4);
      ctx.restore();
    }
  }

  // Clean crimson accent stripe (no guide text)
  ctx.fillStyle = '#b3192b';
  ctx.fillRect(156, 62, 200, 12);
  ctx.fillRect(156, 438, 200, 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

interface HatchRigProps {
  opening: boolean;
  hovered: boolean;
  scrollProgressRef: React.MutableRefObject<number>;
  onHoverChange: (next: boolean) => void;
  onTriggerOpen: () => void;
  onOpenStartTimeRef: React.MutableRefObject<number | null>;
}

const DEFAULT_CAM_POS = new THREE.Vector3(0, 3.35, 4.15);
const DEFAULT_LOOK_AT = new THREE.Vector3(0, -0.05, -0.1);

function HatchRig({
  opening,
  hovered,
  scrollProgressRef,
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

  const shadowTex = useMemo(() => createContactShadowTexture(), []);
  const lidTex = useMemo(() => createIronLidTexture(), []);

  // Pre-allocated scratch vectors (zero allocations inside useFrame)
  const lookTargetRef = useRef(DEFAULT_LOOK_AT.clone());
  const idleCamTargetRef = useRef(new THREE.Vector3());
  const openTargetPosRef = useRef(new THREE.Vector3(0, -1.75, 0.2));
  const openMidPosRef = useRef(new THREE.Vector3(0, 2.35, 1.35));
  const openLerpPosRef = useRef(new THREE.Vector3());

  useEffect(() => () => shadowTex?.dispose(), [shadowTex]);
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
        ledMatRef.current.color.set(hovered ? '#38bdf8' : '#b3192b');
        ledMatRef.current.emissive.set(hovered ? '#38bdf8' : '#b3192b');
        ledMatRef.current.emissiveIntensity = hovered ? 2.4 : pulse;
      }
      if (shaftLightRef.current) {
        shaftLightRef.current.intensity = THREE.MathUtils.lerp(
          shaftLightRef.current.intensity,
          hoverBoost ? 5.6 : 2.8,
          0.1,
        );
      }
      const sp = scrollProgressRef.current;
      idleCamTargetRef.current.set(
        Math.sin(t * 0.35) * 0.08,
        DEFAULT_CAM_POS.y + (1 - sp) * 0.42 + (hovered ? -0.14 : 0),
        DEFAULT_CAM_POS.z + (1 - sp) * 0.5 + (hovered ? -0.16 : 0),
      );
      camera.position.lerp(idleCamTargetRef.current, 0.08);
      lookTargetRef.current.lerp(DEFAULT_LOOK_AT, 0.1);
      camera.lookAt(lookTargetRef.current);
      return;
    }

    if (onOpenStartTimeRef.current === null) {
      onOpenStartTimeRef.current = now;
    }
    const elapsed = (now - onOpenStartTimeRef.current) / 1000;

    const wheelP = THREE.MathUtils.clamp(elapsed / 0.4, 0, 1);
    const wheelEase = 1 - Math.pow(1 - wheelP, 3);
    if (wheelRef.current) {
      wheelRef.current.rotation.y = wheelEase * Math.PI * 2;
    }

    const lidP = THREE.MathUtils.clamp((elapsed - 0.28) / 0.66, 0, 1);
    const lidEase =
      lidP < 0.5 ? 4 * lidP * lidP * lidP : 1 - Math.pow(-2 * lidP + 2, 3) / 2;
    if (lidPivotRef.current) {
      lidPivotRef.current.rotation.x = -lidEase * 1.72;
    }

    if (ledMatRef.current) {
      ledMatRef.current.color.set('#38bdf8');
      ledMatRef.current.emissive.set('#38bdf8');
      ledMatRef.current.emissiveIntensity = 3.0;
    }
    if (beaconMatRef.current) {
      beaconMatRef.current.emissiveIntensity = 2.0 + lidEase * 2.2;
    }
    if (shaftLightRef.current) {
      shaftLightRef.current.intensity = 3.2 + lidEase * 9.5;
    }

    const camP = THREE.MathUtils.clamp((elapsed - 0.62) / 0.62, 0, 1);
    const camEase = camP * camP * (3 - 2 * camP);
    if (camP > 0) {
      if (camEase < 0.45) {
        openLerpPosRef.current.lerpVectors(DEFAULT_CAM_POS, openMidPosRef.current, camEase / 0.45);
      } else {
        openLerpPosRef.current.lerpVectors(
          openMidPosRef.current,
          openTargetPosRef.current,
          (camEase - 0.45) / 0.55,
        );
      }
      camera.position.copy(openLerpPosRef.current);
      lookTargetRef.current.set(
        0,
        THREE.MathUtils.lerp(-0.05, -4.8, camEase),
        THREE.MathUtils.lerp(-0.1, 0, camEase),
      );
      camera.lookAt(lookTargetRef.current);

      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = THREE.MathUtils.lerp(42, 66, camEase);
        camera.updateProjectionMatrix();
      }
    }
  });

  return (
    <group>
      <ambientLight intensity={0.62} color="#e4e2d0" />
      <directionalLight position={[4.5, 7, 5]} intensity={2.0} color="#f5f3e6" />
      <directionalLight position={[-4.5, 4, -3]} intensity={0.95} color="#38bdf8" />
      <directionalLight position={[0, 3, -5]} intensity={0.75} color="#b3192b" />

      {/* Depth-only occlusion planes hide the underground shaft outside the aperture on transparent bg */}
      <group name="depth-occluders">
        <mesh position={[0, 0, -4.65]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={0}>
          <planeGeometry args={[18, 7]} />
          <meshBasicMaterial colorWrite={false} depthWrite />
        </mesh>
        <mesh position={[0, 0, 4.65]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={0}>
          <planeGeometry args={[18, 7]} />
          <meshBasicMaterial colorWrite={false} depthWrite />
        </mesh>
        <mesh position={[-4.65, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={0}>
          <planeGeometry args={[7, 2.3]} />
          <meshBasicMaterial colorWrite={false} depthWrite />
        </mesh>
        <mesh position={[4.65, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={0}>
          <planeGeometry args={[7, 2.3]} />
          <meshBasicMaterial colorWrite={false} depthWrite />
        </mesh>
      </group>

      {/* Subtle radial contact shadow grounding the bulkhead directly onto the page background */}
      {shadowTex && (
        <mesh position={[0, -0.01, 0.08]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
          <planeGeometry args={[4.85, 4.85]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} />
        </mesh>
      )}

      {/* Recessed vertical steel shaft leading down into /lab */}
      <group name="lab-shaft">
        <mesh position={[0, -2.55, 0]} renderOrder={1}>
          <boxGeometry args={[2.32, 5.1, 2.32]} />
          <meshStandardMaterial color="#10171a" roughness={0.72} metalness={0.58} side={THREE.BackSide} />
        </mesh>

        {[-0.8, -1.8, -2.8, -3.8].map((ry) => (
          <mesh key={ry} position={[0, ry, 0]} renderOrder={1}>
            <boxGeometry args={[2.24, 0.1, 2.24]} />
            <meshStandardMaterial color="#273238" roughness={0.5} metalness={0.75} side={THREE.BackSide} />
          </mesh>
        ))}

        <mesh position={[-0.36, -2.5, -1.02]} renderOrder={1}>
          <cylinderGeometry args={[0.032, 0.032, 4.9, 8]} />
          <meshStandardMaterial color="#7d898e" roughness={0.35} metalness={0.85} />
        </mesh>
        <mesh position={[0.36, -2.5, -1.02]} renderOrder={1}>
          <cylinderGeometry args={[0.032, 0.032, 4.9, 8]} />
          <meshStandardMaterial color="#7d898e" roughness={0.35} metalness={0.85} />
        </mesh>
        {[-0.4, -0.95, -1.5, -2.05, -2.6, -3.15, -3.7, -4.25].map((y) => (
          <mesh key={y} position={[0, y, -1.02]} rotation={[0, 0, Math.PI / 2]} renderOrder={1}>
            <cylinderGeometry args={[0.022, 0.022, 0.72, 8]} />
            <meshStandardMaterial color="#96a4a9" roughness={0.32} metalness={0.85} />
          </mesh>
        ))}

        <mesh position={[0, -4.95, 0]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
          <circleGeometry args={[1.05, 24]} />
          <meshStandardMaterial
            ref={beaconMatRef}
            color="#38bdf8"
            emissive="#38bdf8"
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, -0.32, 0]} renderOrder={1}>
          <boxGeometry args={[2.28, 0.06, 2.28]} />
          <meshStandardMaterial
            color="#b3192b"
            emissive="#b3192b"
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
        <mesh position={[0, 0.06, -1.3]} renderOrder={2}>
          <boxGeometry args={[3.04, 0.14, 0.44]} />
          <meshStandardMaterial color="#2a3235" roughness={0.45} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0.06, 1.3]} renderOrder={2}>
          <boxGeometry args={[3.04, 0.14, 0.44]} />
          <meshStandardMaterial color="#2a3235" roughness={0.45} metalness={0.8} />
        </mesh>
        <mesh position={[-1.3, 0.06, 0]} renderOrder={2}>
          <boxGeometry args={[0.44, 0.14, 2.16]} />
          <meshStandardMaterial color="#2a3235" roughness={0.45} metalness={0.8} />
        </mesh>
        <mesh position={[1.3, 0.06, 0]} renderOrder={2}>
          <boxGeometry args={[0.44, 0.14, 2.16]} />
          <meshStandardMaterial color="#2a3235" roughness={0.45} metalness={0.8} />
        </mesh>

        <mesh position={[0, 0.132, 1.44]} renderOrder={2}>
          <boxGeometry args={[2.3, 0.015, 0.08]} />
          <meshStandardMaterial color="#b3192b" roughness={0.5} metalness={0.2} />
        </mesh>

        <instancedMesh ref={boltsRef} args={[undefined, undefined, 12]} renderOrder={2}>
          <cylinderGeometry args={[0.055, 0.055, 0.05, 6]} />
          <meshStandardMaterial color="#7d8a8f" roughness={0.32} metalness={0.88} />
        </instancedMesh>

        <mesh position={[1.36, 0.16, 0.85]} renderOrder={2}>
          <boxGeometry args={[0.14, 0.08, 0.24]} />
          <meshStandardMaterial color="#181c1d" roughness={0.48} metalness={0.78} />
        </mesh>
        <mesh position={[1.36, 0.21, 0.85]} renderOrder={2}>
          <sphereGeometry args={[0.042, 12, 10]} />
          <meshStandardMaterial
            ref={ledMatRef}
            color="#b3192b"
            emissive="#b3192b"
            emissiveIntensity={1.2}
            toneMapped={false}
          />
        </mesh>

        {[-0.78, 0, 0.78].map((hx) => (
          <mesh key={hx} position={[hx, 0.17, -1.16]} rotation={[0, 0, Math.PI / 2]} renderOrder={2}>
            <cylinderGeometry args={[0.085, 0.085, 0.34, 14]} />
            <meshStandardMaterial color="#485358" roughness={0.38} metalness={0.86} />
          </mesh>
        ))}

        {[-1.08, 1.08].map((dx) => (
          <mesh key={dx} position={[dx, -0.18, -0.92]} rotation={[0.55, 0, 0]} renderOrder={2}>
            <cylinderGeometry args={[0.045, 0.052, 0.9, 10]} />
            <meshStandardMaterial color="#374247" roughness={0.4} metalness={0.82} />
          </mesh>
        ))}
      </group>

      {/* Hinged Iron Hatch Lid */}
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
        <mesh position={[0, 0.05, 1.15]} renderOrder={2}>
          <boxGeometry args={[2.3, 0.12, 2.3]} />
          <meshStandardMaterial
            map={lidTex ?? undefined}
            color="#4a565b"
            roughness={0.42}
            metalness={0.82}
          />
        </mesh>
        <mesh position={[0, 0.125, 1.15]} renderOrder={2}>
          <boxGeometry args={[2.18, 0.04, 0.18]} />
          <meshStandardMaterial color="#2f393d" roughness={0.46} metalness={0.84} />
        </mesh>
        <mesh position={[0, 0.125, 1.15]} renderOrder={2}>
          <boxGeometry args={[0.18, 0.04, 2.18]} />
          <meshStandardMaterial color="#2f393d" roughness={0.46} metalness={0.84} />
        </mesh>

        <group ref={wheelRef} position={[0, 0.25, 1.15]}>
          <mesh position={[0, -0.09, 0]} renderOrder={2}>
            <cylinderGeometry args={[0.16, 0.22, 0.12, 16]} />
            <meshStandardMaterial color="#1f2527" roughness={0.4} metalness={0.85} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} renderOrder={2}>
            <torusGeometry args={[0.42, 0.048, 12, 32]} />
            <meshStandardMaterial color="#d8d6c0" roughness={0.34} metalness={0.78} />
          </mesh>
          <mesh position={[0, 0.015, 0]} renderOrder={2}>
            <cylinderGeometry args={[0.12, 0.12, 0.06, 16]} />
            <meshStandardMaterial color="#b3192b" roughness={0.48} metalness={0.35} />
          </mesh>
          {[0, Math.PI / 2].map((rot) => (
            <mesh key={rot} rotation={[0, rot, Math.PI / 2]} renderOrder={2}>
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
  const scrollProgressRef = useRef(0.5);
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

    const onScroll = () => {
      const rect = node.getBoundingClientRect();
      const total = Math.max(1, window.innerHeight);
      scrollProgressRef.current = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / total));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', onScroll);
    };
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
      id="iron-hatch"
      ref={sectionRef}
      aria-label={isId ? 'Pintu besi 3D menuju Lab' : '3D iron hatch to Lab'}
      className="no-print relative border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] py-10 sm:py-14"
    >
      <div className="relative mx-auto flex max-w-5xl items-center justify-center px-4 sm:px-6">
        {/* Hand-drawn curved arrow pointing directly at the hatch valve wheel (zero text) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 180 130"
          fill="none"
          className={`pointer-events-none absolute top-2 left-[6%] z-10 h-20 w-28 text-[var(--text-primary)] transition-transform duration-300 sm:top-4 sm:left-[12%] sm:h-28 sm:w-40 ${
            hovered ? 'translate-x-1.5 translate-y-1' : ''
          }`}
        >
          <path
            d="M14 18 C 34 8, 56 34, 48 56 C 42 74, 24 62, 34 46 C 48 24, 102 52, 152 102"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M15 19 C 36 10, 58 35, 49 58 C 44 72, 26 61, 36 47 C 50 26, 101 54, 150 101"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.55"
          />
          <path
            d="M128 103 L 154 104 L 148 79"
            stroke="#b3192b"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <div className="relative h-[360px] w-full sm:h-[430px]">
          {mounted && (
            <Canvas
              frameloop={inView || opening ? 'always' : 'never'}
              dpr={[1, 1.5]}
              camera={{ position: [0, 3.35, 4.15], fov: 42, near: 0.1, far: 30 }}
              gl={{
                alpha: true,
                antialias: true,
                powerPreference: 'high-performance',
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.08,
              }}
            >
              <HatchRig
                opening={opening}
                hovered={hovered}
                scrollProgressRef={scrollProgressRef}
                onHoverChange={setHovered}
                onTriggerOpen={handleOpenHatch}
                onOpenStartTimeRef={openStartTimeRef}
              />
            </Canvas>
          )}
        </div>

        {/* Keyboard/screen-reader-only trigger (invisible until focused via Tab) */}
        <button
          type="button"
          onClick={handleOpenHatch}
          disabled={opening}
          className="sr-only focus:not-sr-only focus:fixed focus:bottom-6 focus:left-1/2 focus:z-50 focus:-translate-x-1/2 focus:bg-[var(--accent-fill)] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:uppercase focus:text-[var(--accent-contrast)]"
        >
          {isId ? 'Buka palka ke /lab' : 'Open hatch to /lab'}
        </button>

        {/* Descent blackout curtain */}
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed inset-0 z-[130] bg-[#050606] transition-opacity duration-300 ${
            fadeDark ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    </section>
  );
}
