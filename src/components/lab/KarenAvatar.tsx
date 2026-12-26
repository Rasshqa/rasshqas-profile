import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import type { FloorId } from '../../lib/lab/constants';

export interface KarenPoseState {
  x: number;
  z: number;
  avatarYaw: number;
  speed: number;
  accel: number;
  turnRate: number;
  wheelAngle: number;
  nearby: boolean;
  hidden: boolean;
}

interface KarenAvatarProps {
  floor: FloorId;
  poseRef: MutableRefObject<KarenPoseState>;
  stepRef: MutableRefObject<((dt: number) => void) | null>;
  superlabLabel?: string;
  basementLabel?: string;
}

const CASTER_OFFSETS: ReadonlyArray<[number, number]> = [
  [-0.24, -0.22],
  [0.24, -0.22],
  [-0.24, 0.22],
  [0.24, 0.22],
];

const SCREEN_W = 256;
const SCREEN_H = 160;
const SCREEN_UPDATE_INTERVAL = 1 / 16;

function drawKarenScreen(
  ctx: CanvasRenderingContext2D,
  floor: FloorId,
  time: number,
  speedNorm: number,
  nearby: boolean,
  customLabel?: string,
): void {
  const isBasement = floor === 'B1';
  const bg = isBasement ? '#18080B' : '#051618';
  const grid = isBasement ? 'rgba(179, 25, 43, 0.22)' : 'rgba(56, 189, 248, 0.16)';
  const waveColor = isBasement ? '#B3192B' : '#38BDF8';
  const waveGlow = isBasement ? 'rgba(179, 25, 43, 0.42)' : 'rgba(56, 189, 248, 0.36)';
  const dimText = '#E4E2D0';

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

  // Subtle phosphor grid
  ctx.strokeStyle = grid;
  ctx.lineWidth = 1;
  for (let gx = 16; gx < SCREEN_W; gx += 24) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, SCREEN_H);
    ctx.stroke();
  }
  for (let gy = 16; gy < SCREEN_H; gy += 24) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(SCREEN_W, gy);
    ctx.stroke();
  }

  // CRT scanlines
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  for (let sy = 0; sy < SCREEN_H; sy += 4) {
    ctx.fillRect(0, sy, SCREEN_W, 1);
  }

  // Corner brackets
  const pad = 11;
  const brk = 13;
  ctx.strokeStyle = waveColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  // Top-left
  ctx.moveTo(pad, pad + brk);
  ctx.lineTo(pad, pad);
  ctx.lineTo(pad + brk, pad);
  // Top-right
  ctx.moveTo(SCREEN_W - pad - brk, pad);
  ctx.lineTo(SCREEN_W - pad, pad);
  ctx.lineTo(SCREEN_W - pad, pad + brk);
  // Bottom-left
  ctx.moveTo(pad, SCREEN_H - pad - brk);
  ctx.lineTo(pad, SCREEN_H - pad);
  ctx.lineTo(pad + brk, SCREEN_H - pad);
  // Bottom-right
  ctx.moveTo(SCREEN_W - pad - brk, SCREEN_H - pad);
  ctx.lineTo(SCREEN_W - pad, SCREEN_H - pad);
  ctx.lineTo(SCREEN_W - pad, SCREEN_H - pad - brk);
  ctx.stroke();

  // Status text
  ctx.font = '700 9px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillStyle = dimText;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText(
    customLabel || (isBasement ? 'B1 // KAREN-OS' : 'L1 // KAREN-OS'),
    17,
    15,
  );

  ctx.textAlign = 'right';
  const statusLabel = nearby ? 'SCAN' : speedNorm > 0.12 ? 'MOVE' : 'IDLE';
  ctx.fillStyle = nearby ? '#E4E2D0' : waveColor;
  ctx.fillText(statusLabel, SCREEN_W - 17, 15);

  // Iconic oscilloscope waveform (fast double-stroke glow, zero shadowBlur CPU spikes)
  const midY = SCREEN_H * 0.52;
  const amplitudeBase = 8 + speedNorm * 21 + (nearby ? 13 : 0);
  const pulse = 0.78 + 0.22 * Math.sin(time * (nearby ? 9.5 : 3.2));

  // Center baseline
  ctx.strokeStyle = grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(16, midY);
  ctx.lineTo(SCREEN_W - 16, midY);
  ctx.stroke();

  const left = 18;
  const right = SCREEN_W - 18;
  const steps = 48;
  ctx.beginPath();
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = left + (right - left) * t;
    const envelope = Math.sin(t * Math.PI);
    const freq1 = nearby ? 18 : 11 + speedNorm * 6;
    const freq2 = 24 + speedNorm * 10;
    const spike =
      Math.exp(-Math.pow((t - 0.5) * 7.5, 2)) *
      (nearby ? 24 : 10 + speedNorm * 16) *
      Math.sin(time * 8 + t * 28);
    const y =
      midY +
      (Math.sin(t * freq1 - time * (5.2 + speedNorm * 4.5)) * amplitudeBase * pulse +
        Math.sin(t * freq2 + time * 7.8) * amplitudeBase * 0.34 * speedNorm +
        spike) *
        envelope;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = waveGlow;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.strokeStyle = nearby ? '#E4E2D0' : waveColor;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Bottom bar telemetry
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.font = '600 8px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillStyle = dimText;
  const lockText = nearby ? 'TARGET LOCK' : isBasement ? 'UNDERGROUND LINK' : 'LAB UNIT 01';
  ctx.fillText(lockText, 17, SCREEN_H - 14);
}

/**
 * Playable Karen-from-SpongeBob inspired rolling CRT computer avatar.
 * Local front faces -Z; rear telemetry panel faces +Z toward the default 3rd-person camera.
 */
export default function KarenAvatar({
  floor,
  poseRef,
  stepRef,
  superlabLabel,
  basementLabel,
}: KarenAvatarProps) {
  const rootRef = useRef<THREE.Group | null>(null);
  const bodyGroupRef = useRef<THREE.Group | null>(null);
  const neckRef = useRef<THREE.Group | null>(null);
  const headRef = useRef<THREE.Group | null>(null);
  const antennaRef = useRef<THREE.Group | null>(null);
  const ledMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const casterForkRefs = useRef<Array<THREE.Group | null>>([null, null, null, null]);
  const wheelRefs = useRef<Array<THREE.Group | null>>([null, null, null, null]);

  const timeRef = useRef(0);
  const accumRef = useRef(SCREEN_UPDATE_INTERVAL);
  const reducedMotionRef = useRef(false);

  // Frame-rate-independent damped motion state
  const smoothSpeedRef = useRef(0);
  const smoothAccelRef = useRef(0);
  const smoothTurnRef = useRef(0);
  const rollPhaseRef = useRef(0);
  const bodyPitchRef = useRef(0);
  const bodyRollRef = useRef(0);
  const headPitchRef = useRef(0);
  const headRollRef = useRef(0);
  const headLagYawRef = useRef(0);
  const headBobRef = useRef(0);
  const antennaPitchRef = useRef(0);
  const antennaRollRef = useRef(0);
  const casterSwivelRef = useRef(0);

  const screenResource = useMemo(() => {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = SCREEN_W;
    canvas.height = SCREEN_H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    drawKarenScreen(ctx, floor, 0, 0, false);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
    return { canvas, ctx, texture };
    // Create once and redraw on floor change inside useFrame
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    reducedMotionRef.current =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    return () => {
      screenResource?.texture.dispose();
    };
  }, [screenResource]);

  const accentHex = floor === 'B1' ? '#B3192B' : '#38BDF8';
  const phosphorHex = floor === 'B1' ? '#B3192B' : '#38BDF8';

  useEffect(() => {
    const step = (dt: number) => {
      const pose = poseRef.current;
      const root = rootRef.current;
      if (!root) return;

      root.visible = !pose.hidden;
      if (pose.hidden) return;

      root.position.set(pose.x, 0, pose.z);
      root.rotation.y = pose.avatarYaw;

      timeRef.current += dt;
      const motionScale = reducedMotionRef.current ? 0 : 1;
      const damp = (cur: number, target: number, lambda: number) =>
        THREE.MathUtils.lerp(cur, target, 1 - Math.exp(-lambda * dt));

      smoothSpeedRef.current = damp(smoothSpeedRef.current, pose.speed, 7.5);
      smoothAccelRef.current = damp(smoothAccelRef.current, pose.accel, 6.5);
      smoothTurnRef.current = damp(smoothTurnRef.current, pose.turnRate, 7.0);

      const smoothSpeed = smoothSpeedRef.current;
      const smoothAccel = smoothAccelRef.current;
      const smoothTurn = smoothTurnRef.current;

      rollPhaseRef.current += smoothSpeed * dt * 2.4;
      const speedNorm = Math.min(1, smoothSpeed / 4.6);
      const accelNorm = THREE.MathUtils.clamp(smoothAccel / 8, -1, 1);

      // Wheel spin (negative X rotation rolls forward along -Z)
      for (let i = 0; i < wheelRefs.current.length; i += 1) {
        const wheel = wheelRefs.current[i];
        if (wheel) wheel.rotation.x = -pose.wheelAngle;
      }

      // Subtle caster swivel into turns
      casterSwivelRef.current = damp(
        casterSwivelRef.current,
        THREE.MathUtils.clamp(-smoothTurn * 0.14, -0.42, 0.42) * motionScale,
        9.0,
      );
      for (let i = 0; i < casterForkRefs.current.length; i += 1) {
        const fork = casterForkRefs.current[i];
        if (fork) fork.rotation.y = casterSwivelRef.current;
      }

      // Upper chassis tilt/bank while casters stay planted on floor
      bodyPitchRef.current = damp(
        bodyPitchRef.current,
        (-speedNorm * 0.042 - accelNorm * 0.052) * motionScale,
        8.5,
      );
      bodyRollRef.current = damp(
        bodyRollRef.current,
        THREE.MathUtils.clamp(smoothTurn * 0.03, -0.07, 0.07) * motionScale,
        8.5,
      );
      if (bodyGroupRef.current) {
        bodyGroupRef.current.rotation.x = bodyPitchRef.current;
        bodyGroupRef.current.rotation.z = bodyRollRef.current;
      }

      // Smooth suspension bob (idle breathing + distance-coupled rolling cushion)
      const bobTarget =
        (Math.sin(timeRef.current * 2.1) * 0.011 +
          Math.sin(rollPhaseRef.current) * 0.014 * speedNorm) *
        motionScale;
      headBobRef.current = damp(headBobRef.current, bobTarget, 9.0);

      if (neckRef.current) {
        neckRef.current.position.y = headBobRef.current * 0.45;
      }

      // Monitor head secondary follow-through with subtle yaw lag
      headPitchRef.current = damp(
        headPitchRef.current,
        (-speedNorm * 0.035 - accelNorm * 0.045) * motionScale,
        6.5,
      );
      headRollRef.current = damp(
        headRollRef.current,
        THREE.MathUtils.clamp(smoothTurn * 0.042, -0.09, 0.09) * motionScale,
        6.5,
      );
      headLagYawRef.current = damp(
        headLagYawRef.current,
        THREE.MathUtils.clamp(-smoothTurn * 0.05, -0.14, 0.14) * motionScale,
        6.5,
      );
      if (headRef.current) {
        headRef.current.position.y = 0.9 + headBobRef.current;
        headRef.current.rotation.x = headPitchRef.current;
        headRef.current.rotation.y = headLagYawRef.current;
        headRef.current.rotation.z = headRollRef.current;
      }

      // Antenna secondary spring trail
      const antennaPitchTarget =
        (Math.sin(timeRef.current * 3.8) * 0.03 * (0.2 + speedNorm) +
          speedNorm * 0.11 +
          accelNorm * 0.08) *
        motionScale;
      const antennaRollTarget =
        THREE.MathUtils.clamp(-smoothTurn * 0.065, -0.16, 0.16) * motionScale;
      antennaPitchRef.current = damp(antennaPitchRef.current, antennaPitchTarget, 5.5);
      antennaRollRef.current = damp(antennaRollRef.current, antennaRollTarget, 5.5);
      if (antennaRef.current) {
        antennaRef.current.rotation.x = antennaPitchRef.current;
        antennaRef.current.rotation.z = antennaRollRef.current;
      }

      if (ledMatRef.current) {
        const pulse = 0.75 + 0.55 * Math.sin(timeRef.current * (pose.nearby ? 9 : 3.2));
        ledMatRef.current.emissiveIntensity = pose.nearby ? 2.1 : pulse;
      }

      // Refresh live oscilloscope CanvasTexture at ~16Hz (zero shadowBlur spikes)
      if (screenResource) {
        accumRef.current += dt;
        if (accumRef.current >= SCREEN_UPDATE_INTERVAL) {
          accumRef.current = 0;
          drawKarenScreen(
            screenResource.ctx,
            floor,
            timeRef.current,
            speedNorm,
            pose.nearby,
            floor === 'B1' ? basementLabel : superlabLabel,
          );
          screenResource.texture.needsUpdate = true;
        }
      }
    };

    stepRef.current = step;
    step(0);
    return () => {
      if (stepRef.current === step) {
        stepRef.current = null;
      }
    };
  }, [floor, poseRef, screenResource, stepRef, superlabLabel, basementLabel]);

  return (
    <group ref={rootRef} name="karen-avatar">
      {/* Ground contact shadow + subtle accent underglow ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <circleGeometry args={[0.46, 28]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.38} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <ringGeometry args={[0.37, 0.43, 32]} />
        <meshBasicMaterial
          color={accentHex}
          transparent
          opacity={0.42}
          toneMapped={false}
          depthWrite={false}
        />
      </mesh>

      {/* 4 caster struts + swiveling forks + spoked rotating omni-wheels */}
      {CASTER_OFFSETS.map(([ox, oz], idx) => (
        <group
          key={`caster-${idx}`}
          ref={(el) => {
            casterForkRefs.current[idx] = el;
          }}
          position={[ox, 0, oz]}
        >
          <mesh position={[0, 0.11, 0]}>
            <boxGeometry args={[0.045, 0.08, 0.045]} />
            <meshStandardMaterial color="#4D5D66" roughness={0.42} metalness={0.78} />
          </mesh>
          <group
            ref={(el) => {
              wheelRefs.current[idx] = el;
            }}
            position={[0, 0.065, 0]}
          >
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.065, 0.065, 0.046, 12]} />
              <meshStandardMaterial color="#12171A" roughness={0.78} metalness={0.22} />
            </mesh>
            {/* Outer steel hubcap */}
            <mesh position={[ox < 0 ? -0.025 : 0.025, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.028, 0.028, 0.01, 10]} />
              <meshStandardMaterial color="#9BAAB2" roughness={0.28} metalness={0.9} />
            </mesh>
            {/* Perpendicular spokes so rolling spin reads clearly */}
            <mesh position={[ox < 0 ? -0.026 : 0.026, 0, 0]}>
              <boxGeometry args={[0.008, 0.098, 0.012]} />
              <meshStandardMaterial color="#7C8E98" roughness={0.3} metalness={0.86} />
            </mesh>
            <mesh position={[ox < 0 ? -0.026 : 0.026, 0, 0]}>
              <boxGeometry args={[0.008, 0.012, 0.098]} />
              <meshStandardMaterial color="#7C8E98" roughness={0.3} metalness={0.86} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Upper chassis group tilts/banks gently while casters stay planted */}
      <group ref={bodyGroupRef}>
        {/* Flared 8-sided wheeled pedestal base */}
        <mesh position={[0, 0.18, 0]}>
          <cylinderGeometry args={[0.16, 0.34, 0.24, 8]} />
          <meshStandardMaterial color="#28333A" roughness={0.48} metalness={0.72} />
        </mesh>
        <mesh position={[0, 0.31, 0]}>
          <cylinderGeometry args={[0.18, 0.17, 0.045, 16]} />
          <meshStandardMaterial color="#6E808B" roughness={0.32} metalness={0.85} />
        </mesh>

        {/* Segmented telescoping neck */}
      <group ref={neckRef}>
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.058, 0.072, 0.58, 12]} />
          <meshStandardMaterial color="#3A4952" roughness={0.38} metalness={0.8} />
        </mesh>
        {[0.44, 0.59, 0.74].map((cy) => (
          <mesh key={`collar-${cy}`} position={[0, cy, 0]}>
            <cylinderGeometry args={[0.082, 0.082, 0.03, 14]} />
            <meshStandardMaterial color="#83959F" roughness={0.28} metalness={0.88} />
          </mesh>
        ))}
      </group>

      {/* Monitor head assembly (pivots at y = 0.90) */}
      <group ref={headRef} position={[0, 0.9, 0]}>
        {/* Main brushed dark titanium bezel */}
        <mesh position={[0, 0.25, 0]}>
          <boxGeometry args={[0.8, 0.54, 0.26]} />
          <meshStandardMaterial color="#2E3A42" roughness={0.38} metalness={0.74} />
        </mesh>

        {/* Inner dark screen recess lip */}
        <mesh position={[0, 0.25, -0.125]}>
          <boxGeometry args={[0.72, 0.46, 0.022]} />
          <meshStandardMaterial color="#12191D" roughness={0.55} metalness={0.45} />
        </mesh>

        {/* Tapered retro CRT rear shell (+Z side visible to 3rd-person camera) */}
        <mesh position={[0, 0.25, 0.2]}>
          <boxGeometry args={[0.58, 0.4, 0.16]} />
          <meshStandardMaterial color="#222C33" roughness={0.46} metalness={0.68} />
        </mesh>

        {/* Side metallic rotary knobs */}
        {[-0.42, 0.42].map((kx) => (
          <mesh key={`knob-${kx}`} position={[kx, 0.22, -0.02]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.052, 0.056, 0.055, 14]} />
            <meshStandardMaterial color="#8C9EA8" roughness={0.26} metalness={0.88} />
          </mesh>
        ))}

        {/* Front CRT oscilloscope face (-Z) */}
        {screenResource && (
          <mesh position={[0, 0.25, -0.138]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[0.68, 0.42]} />
            <meshBasicMaterial map={screenResource.texture} toneMapped={false} />
          </mesh>
        )}

        {/* Rear telemetry panel (+Z) visible while driving */}
        <mesh position={[0, 0.25, 0.281]}>
          <planeGeometry args={[0.48, 0.28]} />
          <meshStandardMaterial color="#171E23" roughness={0.5} metalness={0.62} />
        </mesh>

        {/* Rear cooling louver bars */}
        {[0.175, 0.215, 0.255].map((ly) => (
          <mesh key={`louver-${ly}`} position={[0, ly, 0.287]}>
            <boxGeometry args={[0.38, 0.014, 0.01]} />
            <meshStandardMaterial color="#4C5D66" roughness={0.38} metalness={0.82} />
          </mesh>
        ))}

        {/* Rear live mini-waveform strip sharing the oscilloscope texture */}
        {screenResource && (
          <mesh position={[0, 0.34, 0.286]}>
            <planeGeometry args={[0.4, 0.085]} />
            <meshBasicMaterial map={screenResource.texture} toneMapped={false} />
          </mesh>
        )}

        {/* Rear status LED */}
        <mesh position={[0.2, 0.145, 0.286]}>
          <sphereGeometry args={[0.018, 10, 10]} />
          <meshStandardMaterial
            ref={ledMatRef}
            color={phosphorHex}
            emissive={phosphorHex}
            emissiveIntensity={1.2}
            toneMapped={false}
          />
        </mesh>

        {/* Top antenna mast + glowing tip orb */}
        <group ref={antennaRef} position={[0, 0.52, -0.02]}>
          <mesh position={[0, 0.03, 0]}>
            <cylinderGeometry args={[0.035, 0.045, 0.06, 12]} />
            <meshStandardMaterial color="#5A6C76" roughness={0.32} metalness={0.85} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.01, 0.014, 0.3, 8]} />
            <meshStandardMaterial color="#9BAAB2" roughness={0.22} metalness={0.92} />
          </mesh>
          <mesh position={[0, 0.365, 0]}>
            <sphereGeometry args={[0.036, 12, 12]} />
            <meshStandardMaterial
              color={phosphorHex}
              emissive={phosphorHex}
              emissiveIntensity={1.5}
              toneMapped={false}
            />
          </mesh>
        </group>
      </group>
      </group>
    </group>
  );
}
