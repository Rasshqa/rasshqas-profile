import { useEffect, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  PLAYER_EYE_HEIGHT,
  PLAYER_WALK_SPEED,
  SPAWN_POINTS,
  type FloorId,
} from '../../lib/lab/constants';
import { findNearbyStation, resolvePlayerMovement } from '../../lib/lab/collision';
import { useLabStore } from '../../lib/lab/store';
import type { LabWorldData } from './LabExperience';
import type { LabInputState } from './LabControls';
import BasementFloor from './basement/BasementFloor';
import SuperlabFloor from './superlab/SuperlabFloor';

interface LabCanvasProps {
  floor: FloorId;
  data: LabWorldData;
  inputRef: MutableRefObject<LabInputState>;
  onContextLost: () => void;
  onUserGesture: () => void;
}

const MAX_PITCH = 1.15;
const MAX_FRAME_DT = 0.05;

interface PlayerCameraRigProps {
  floor: FloorId;
  inputRef: MutableRefObject<LabInputState>;
}

function PlayerCameraRig({ floor, inputRef }: PlayerCameraRigProps) {
  const { camera } = useThree();
  const posRef = useRef({ ...SPAWN_POINTS[floor].position });
  const yawRef = useRef(SPAWN_POINTS[floor].yaw);
  const pitchRef = useRef(0);

  useEffect(() => {
    const spawn = SPAWN_POINTS[floor];
    posRef.current = { x: spawn.position.x, z: spawn.position.z };
    yawRef.current = spawn.yaw;
    pitchRef.current = 0;

    camera.rotation.order = 'YXZ';
    camera.position.set(spawn.position.x, PLAYER_EYE_HEIGHT, spawn.position.z);
    camera.rotation.set(0, spawn.yaw, 0, 'YXZ');

    const nearby = findNearbyStation(floor, posRef.current);
    useLabStore.getState().setNearbyStation(nearby);
  }, [camera, floor]);

  useFrame((_, rawDelta) => {
    const state = useLabStore.getState();
    const dt = Math.min(rawDelta, MAX_FRAME_DT);

    if (state.activeStation !== null || state.transition !== 'idle') {
      inputRef.current.yawDelta = 0;
      inputRef.current.pitchDelta = 0;
      return;
    }

    // Consume look deltas
    if (inputRef.current.yawDelta !== 0 || inputRef.current.pitchDelta !== 0) {
      yawRef.current += inputRef.current.yawDelta;
      pitchRef.current = Math.max(
        -MAX_PITCH,
        Math.min(MAX_PITCH, pitchRef.current + inputRef.current.pitchDelta),
      );
      inputRef.current.yawDelta = 0;
      inputRef.current.pitchDelta = 0;
    }

    // Advance XZ movement with normalized input & deterministic collision
    const fwdInput = inputRef.current.moveForward;
    const rightInput = inputRef.current.moveRight;
    if (fwdInput !== 0 || rightInput !== 0) {
      const mag = Math.hypot(fwdInput, rightInput);
      const scale = mag > 1 ? 1 / mag : 1;
      const nf = fwdInput * scale;
      const nr = rightInput * scale;

      const sinY = Math.sin(yawRef.current);
      const cosY = Math.cos(yawRef.current);
      // Forward = (-sinY, -cosY), Right = (cosY, -sinY)
      const dirX = -sinY * nf + cosY * nr;
      const dirZ = -cosY * nf - sinY * nr;

      const step = PLAYER_WALK_SPEED * dt;
      posRef.current = resolvePlayerMovement(state.floor, posRef.current, {
        x: dirX * step,
        z: dirZ * step,
      });

      const nearby = findNearbyStation(state.floor, posRef.current);
      if (nearby !== state.nearbyStation) {
        state.setNearbyStation(nearby);
      }
    }

    camera.rotation.order = 'YXZ';
    camera.position.set(posRef.current.x, PLAYER_EYE_HEIGHT, posRef.current.z);
    camera.rotation.set(pitchRef.current, yawRef.current, 0, 'YXZ');
  });

  return null;
}

export default function LabCanvas({
  floor,
  data,
  inputRef,
  onContextLost,
  onUserGesture,
}: LabCanvasProps) {
  const cleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  return (
    <div className="absolute inset-0 z-0">
      <Canvas
        dpr={[1, 2]}
        camera={{
          fov: 68,
          near: 0.1,
          far: 60,
          position: [
            SPAWN_POINTS[floor].position.x,
            PLAYER_EYE_HEIGHT,
            SPAWN_POINTS[floor].position.z,
          ],
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
        }}
        onCreated={({ gl }) => {
          const dom = gl.domElement;

          const handleContextLost = (event: Event) => {
            event.preventDefault();
            onContextLost();
          };

          const handlePointerDown = () => {
            onUserGesture();
            const state = useLabStore.getState();
            if (state.activeStation !== null || state.transition !== 'idle') return;
            const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
            if (isCoarse) return;
            if (!document.pointerLockElement && typeof dom.requestPointerLock === 'function') {
              try {
                const res = dom.requestPointerLock() as unknown as Promise<void> | undefined;
                if (res && typeof res.catch === 'function') {
                  res.catch(() => {});
                }
              } catch {
                // Ignore browser pointer lock rejections
              }
            }
          };

          dom.addEventListener('webglcontextlost', handleContextLost, false);
          dom.addEventListener('pointerdown', handlePointerDown);

          cleanupRef.current = () => {
            dom.removeEventListener('webglcontextlost', handleContextLost, false);
            dom.removeEventListener('pointerdown', handlePointerDown);
          };
        }}
      >
        <PlayerCameraRig floor={floor} inputRef={inputRef} />
        {floor === 'L1' ? <SuperlabFloor data={data} /> : <BasementFloor data={data} />}
      </Canvas>
    </div>
  );
}
