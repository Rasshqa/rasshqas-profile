import { useEffect, useRef, type MutableRefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import {
  PLAYER_WALK_SPEED,
  SPAWN_POINTS,
  type FloorId,
} from '../../lib/lab/constants';
import {
  clampThirdPersonCamera,
  findNearbyStation,
  resolvePlayerMovement,
} from '../../lib/lab/collision';
import { useLabStore } from '../../lib/lab/store';
import KarenAvatar, { type KarenPoseState } from './KarenAvatar';
import type { LabWorldData } from './LabExperience';
import type { LabInputState } from './LabControls';
import BasementFloor from './basement/BasementFloor';
import { getSpiralRingRadius } from './superlab/PosterTexture';
import SuperlabFloor from './superlab/SuperlabFloor';
import { useSpiralDataStore } from './superlab/spiralData';

interface LabCanvasProps {
  floor: FloorId;
  data: LabWorldData;
  inputRef: MutableRefObject<LabInputState>;
  onContextLost: () => void;
  onUserGesture: () => void;
}

const MIN_FRAME_DT = 1 / 240;
const MAX_FRAME_DT = 0.033;
const THIRD_PERSON_TARGET_Y = 1.28;
const THIRD_PERSON_DIST_L1 = 2.75;
const THIRD_PERSON_DIST_B1 = 2.35;
const DEFAULT_THIRD_PERSON_PITCH = -0.25;
const MIN_PITCH = -0.72;
const MAX_PITCH = 0.22;
const REACTOR_FOCUS_HEIGHT = 1.88;
const DRAG_LOOK_SENSITIVITY = 0.0046;
const WHEEL_RADIUS = 0.065;

function shortestAngleDelta(from: number, to: number): number {
  const diff = to - from;
  return Math.atan2(Math.sin(diff), Math.cos(diff));
}

function computeDesiredThirdPersonCamera(
  floor: FloorId,
  posX: number,
  posZ: number,
  yaw: number,
  pitch: number,
): { target: { x: number; y: number; z: number }; clamped: { x: number; y: number; z: number } } {
  const camDist = floor === 'L1' ? THIRD_PERSON_DIST_L1 : THIRD_PERSON_DIST_B1;
  const target = { x: posX, y: THIRD_PERSON_TARGET_Y, z: posZ };
  const cosP = Math.cos(pitch);
  const desired = {
    x: target.x + Math.sin(yaw) * cosP * camDist,
    y: target.y - Math.sin(pitch) * camDist,
    z: target.z + Math.cos(yaw) * cosP * camDist,
  };
  const clamped = clampThirdPersonCamera(floor, target, desired);
  return { target, clamped };
}

interface PlayerCameraRigProps {
  floor: FloorId;
  inputRef: MutableRefObject<LabInputState>;
  superlabLabel?: string;
  basementLabel?: string;
}

function PlayerCameraRig({
  floor,
  inputRef,
  superlabLabel,
  basementLabel,
}: PlayerCameraRigProps) {
  const { camera } = useThree();
  const posRef = useRef({ ...SPAWN_POINTS[floor].position });
  const followPosRef = useRef({ ...SPAWN_POINTS[floor].position });
  const velRef = useRef({ x: 0, z: 0 });
  const smoothSpeedRef = useRef(0);
  const prevSpeedRef = useRef(0);
  const yawRef = useRef(SPAWN_POINTS[floor].yaw);
  const pitchRef = useRef(DEFAULT_THIRD_PERSON_PITCH);
  const karenStepRef = useRef<((dt: number) => void) | null>(null);

  const poseRef = useRef<KarenPoseState>({
    x: SPAWN_POINTS[floor].position.x,
    z: SPAWN_POINTS[floor].position.z,
    avatarYaw: SPAWN_POINTS[floor].yaw,
    speed: 0,
    accel: 0,
    turnRate: 0,
    wheelAngle: 0,
    nearby: false,
    hidden: false,
  });

  const initCam = computeDesiredThirdPersonCamera(
    floor,
    SPAWN_POINTS[floor].position.x,
    SPAWN_POINTS[floor].position.z,
    SPAWN_POINTS[floor].yaw,
    DEFAULT_THIRD_PERSON_PITCH,
  );
  const camPosRef = useRef(new THREE.Vector3(initCam.clamped.x, initCam.clamped.y, initCam.clamped.z));
  const camLookRef = useRef(new THREE.Vector3(initCam.target.x, initCam.target.y, initCam.target.z));
  const focusThetaRef = useRef(0);
  const inReactorFocusRef = useRef(false);

  useEffect(() => {
    const spawn = SPAWN_POINTS[floor];
    posRef.current = { x: spawn.position.x, z: spawn.position.z };
    followPosRef.current = { x: spawn.position.x, z: spawn.position.z };
    velRef.current = { x: 0, z: 0 };
    smoothSpeedRef.current = 0;
    prevSpeedRef.current = 0;
    yawRef.current = spawn.yaw;
    pitchRef.current = DEFAULT_THIRD_PERSON_PITCH;

    const nearby = findNearbyStation(floor, posRef.current);
    poseRef.current = {
      x: spawn.position.x,
      z: spawn.position.z,
      avatarYaw: spawn.yaw,
      speed: 0,
      accel: 0,
      turnRate: 0,
      wheelAngle: 0,
      nearby: Boolean(nearby),
      hidden: false,
    };

    const nextCam = computeDesiredThirdPersonCamera(
      floor,
      spawn.position.x,
      spawn.position.z,
      spawn.yaw,
      DEFAULT_THIRD_PERSON_PITCH,
    );
    camPosRef.current.set(nextCam.clamped.x, nextCam.clamped.y, nextCam.clamped.z);
    camLookRef.current.set(nextCam.target.x, nextCam.target.y, nextCam.target.z);
    inReactorFocusRef.current = false;

    camera.position.copy(camPosRef.current);
    camera.lookAt(camLookRef.current);

    useLabStore.getState().setNearbyStation(nearby);
  }, [camera, floor]);

  useFrame((_, rawDelta) => {
    const state = useLabStore.getState();
    const dt = Math.min(Math.max(rawDelta, MIN_FRAME_DT), MAX_FRAME_DT);

    const shouldFocusReactor = state.floor === 'L1' && state.activeStation === 'reactor';

    if (shouldFocusReactor) {
      inputRef.current.yawDelta = 0;
      inputRef.current.pitchDelta = 0;
      velRef.current = { x: 0, z: 0 };
      smoothSpeedRef.current = 0;
      prevSpeedRef.current = 0;
      poseRef.current.hidden = true;
      poseRef.current.speed = 0;
      poseRef.current.accel = 0;
      poseRef.current.turnRate = 0;
      karenStepRef.current?.(dt);

      if (!inReactorFocusRef.current) {
        inReactorFocusRef.current = true;
        const dist = Math.hypot(camera.position.x, camera.position.z);
        const theta = dist > 0.25 ? Math.atan2(camera.position.x, camera.position.z) : 0;
        focusThetaRef.current = theta;
        useSpiralDataStore.getState().setFocusTheta(theta);
      }

      const itemCount = Math.max(1, useSpiralDataStore.getState().items.length);
      const focusRadius = Math.min(6.35, getSpiralRingRadius(itemCount) + 2.35);
      const targetX = Math.sin(focusThetaRef.current) * focusRadius;
      const targetZ = Math.cos(focusThetaRef.current) * focusRadius;
      const lerpFactor = 1 - Math.exp(-8.5 * dt);

      camPosRef.current.x += (targetX - camPosRef.current.x) * lerpFactor;
      camPosRef.current.y += (REACTOR_FOCUS_HEIGHT - camPosRef.current.y) * lerpFactor;
      camPosRef.current.z += (targetZ - camPosRef.current.z) * lerpFactor;

      camLookRef.current.x += (0 - camLookRef.current.x) * lerpFactor;
      camLookRef.current.y += (REACTOR_FOCUS_HEIGHT - camLookRef.current.y) * lerpFactor;
      camLookRef.current.z += (0 - camLookRef.current.z) * lerpFactor;

      camera.position.copy(camPosRef.current);
      camera.lookAt(camLookRef.current);
      return;
    }

    if (inReactorFocusRef.current) {
      inReactorFocusRef.current = false;
    }

    if (state.activeStation !== null || state.transition !== 'idle') {
      inputRef.current.yawDelta = 0;
      inputRef.current.pitchDelta = 0;
      velRef.current = { x: 0, z: 0 };
      smoothSpeedRef.current = 0;
      prevSpeedRef.current = 0;
      poseRef.current.hidden = false;
      poseRef.current.speed = 0;
      poseRef.current.accel = 0;
      poseRef.current.turnRate = 0;
      karenStepRef.current?.(dt);
      return;
    }

    poseRef.current.hidden = false;

    const fwdInput = inputRef.current.moveForward;
    const rightInput = inputRef.current.moveRight;
    const hasManualMove = fwdInput !== 0 || rightInput !== 0;
    const hasManualLook = inputRef.current.yawDelta !== 0 || inputRef.current.pitchDelta !== 0;

    // Cancel autopilot glide immediately when the user takes manual control
    if (state.glideTarget && (hasManualMove || hasManualLook)) {
      state.clearGlideTarget();
    }

    // Silencio-inspired smooth autopilot glide driving Karen to checklist station
    const activeGlide = useLabStore.getState().glideTarget;
    if (activeGlide) {
      const prevX = posRef.current.x;
      const prevZ = posRef.current.z;
      const lerpFactor = 1 - Math.exp(-5.8 * dt);

      posRef.current.x += (activeGlide.position.x - posRef.current.x) * lerpFactor;
      posRef.current.z += (activeGlide.position.z - posRef.current.z) * lerpFactor;
      yawRef.current += shortestAngleDelta(yawRef.current, activeGlide.yaw) * lerpFactor;
      pitchRef.current += (DEFAULT_THIRD_PERSON_PITCH - pitchRef.current) * lerpFactor;

      const actualDx = posRef.current.x - prevX;
      const actualDz = posRef.current.z - prevZ;
      const actualDist = Math.hypot(actualDx, actualDz);
      const distToGoal = Math.hypot(
        activeGlide.position.x - posRef.current.x,
        activeGlide.position.z - posRef.current.z,
      );

      const desiredAvatarYaw =
        distToGoal > 0.35 && actualDist > 1e-4
          ? Math.atan2(-actualDx, -actualDz)
          : activeGlide.yaw;
      const dAvatarYaw = shortestAngleDelta(poseRef.current.avatarYaw, desiredAvatarYaw);
      const glideTurnBlend = 1 - Math.exp(-8.5 * dt);
      poseRef.current.avatarYaw += dAvatarYaw * glideTurnBlend;
      const glideSpeed = dt > 1e-5 ? actualDist / dt : 0;
      const glideTurnRate = THREE.MathUtils.clamp(
        (dAvatarYaw * glideTurnBlend) / Math.max(dt, 1e-4),
        -4.5,
        4.5,
      );
      const glideAccel = THREE.MathUtils.clamp(
        (glideSpeed - prevSpeedRef.current) / Math.max(dt, 1e-4),
        -12,
        12,
      );
      prevSpeedRef.current = glideSpeed;
      velRef.current = dt > 1e-5 ? { x: actualDx / dt, z: actualDz / dt } : { x: 0, z: 0 };
      poseRef.current.x = posRef.current.x;
      poseRef.current.z = posRef.current.z;
      poseRef.current.speed = glideSpeed;
      poseRef.current.accel = glideAccel;
      poseRef.current.turnRate = glideTurnRate;
      poseRef.current.wheelAngle += actualDist / WHEEL_RADIUS;

      const followBlend = 1 - Math.exp(-14.0 * dt);
      followPosRef.current.x += (posRef.current.x - followPosRef.current.x) * followBlend;
      followPosRef.current.z += (posRef.current.z - followPosRef.current.z) * followBlend;

      karenStepRef.current?.(dt);

      const nextCam = computeDesiredThirdPersonCamera(
        state.floor,
        followPosRef.current.x,
        followPosRef.current.z,
        yawRef.current,
        pitchRef.current,
      );
      const camPosLerp = 1 - Math.exp(-12.0 * dt);
      const camLookLerp = 1 - Math.exp(-16.0 * dt);
      camPosRef.current.x += (nextCam.clamped.x - camPosRef.current.x) * camPosLerp;
      camPosRef.current.y += (nextCam.clamped.y - camPosRef.current.y) * camPosLerp;
      camPosRef.current.z += (nextCam.clamped.z - camPosRef.current.z) * camPosLerp;
      camLookRef.current.x += (nextCam.target.x - camLookRef.current.x) * camLookLerp;
      camLookRef.current.y += (nextCam.target.y - camLookRef.current.y) * camLookLerp;
      camLookRef.current.z += (nextCam.target.z - camLookRef.current.z) * camLookLerp;

      camera.position.copy(camPosRef.current);
      camera.lookAt(camLookRef.current);

      const nearby = findNearbyStation(state.floor, posRef.current);
      poseRef.current.nearby = Boolean(nearby);
      if (nearby !== state.nearbyStation) {
        state.setNearbyStation(nearby);
      }

      const yawErr = Math.abs(shortestAngleDelta(yawRef.current, activeGlide.yaw));
      if (distToGoal < 0.08 && yawErr < 0.05) {
        posRef.current = { x: activeGlide.position.x, z: activeGlide.position.z };
        followPosRef.current = { x: activeGlide.position.x, z: activeGlide.position.z };
        velRef.current = { x: 0, z: 0 };
        smoothSpeedRef.current = 0;
        prevSpeedRef.current = 0;
        poseRef.current.x = posRef.current.x;
        poseRef.current.z = posRef.current.z;
        poseRef.current.avatarYaw = activeGlide.yaw;
        poseRef.current.speed = 0;
        poseRef.current.accel = 0;
        poseRef.current.turnRate = 0;
        yawRef.current = activeGlide.yaw;
        const targetStation = activeGlide.openStation;
        state.clearGlideTarget();

        if (targetStation === 'elevator_l1') {
          state.startElevatorTransition('B1');
        } else if (targetStation === 'elevator_b1') {
          state.startElevatorTransition('L1');
        } else if (targetStation) {
          state.enterStation(targetStation);
        }
      }
      return;
    }

    // Consume orbit look deltas
    if (hasManualLook) {
      yawRef.current += inputRef.current.yawDelta;
      pitchRef.current = Math.max(
        MIN_PITCH,
        Math.min(MAX_PITCH, pitchRef.current + inputRef.current.pitchDelta),
      );
      inputRef.current.yawDelta = 0;
      inputRef.current.pitchDelta = 0;
    }

    // Drive Karen across XZ plane with smooth exponential inertia & deterministic collision
    let targetVx = 0;
    let targetVz = 0;
    if (hasManualMove) {
      const mag = Math.hypot(fwdInput, rightInput);
      const scale = mag > 1 ? 1 / mag : 1;
      const nf = fwdInput * scale;
      const nr = rightInput * scale;

      const sinY = Math.sin(yawRef.current);
      const cosY = Math.cos(yawRef.current);
      const dirX = -sinY * nf + cosY * nr;
      const dirZ = -cosY * nf - sinY * nr;
      targetVx = dirX * PLAYER_WALK_SPEED;
      targetVz = dirZ * PLAYER_WALK_SPEED;
    }

    const rampRate = hasManualMove ? 8.5 : 7.2;
    const velBlend = 1 - Math.exp(-rampRate * dt);
    velRef.current.x += (targetVx - velRef.current.x) * velBlend;
    velRef.current.z += (targetVz - velRef.current.z) * velBlend;

    if (!hasManualMove && Math.hypot(velRef.current.x, velRef.current.z) < 0.015) {
      velRef.current.x = 0;
      velRef.current.z = 0;
    }

    let rawSpeed = 0;
    let turnRate = 0;
    if (Math.hypot(velRef.current.x, velRef.current.z) > 1e-4) {
      const prevX = posRef.current.x;
      const prevZ = posRef.current.z;
      const intendedDx = velRef.current.x * dt;
      const intendedDz = velRef.current.z * dt;
      posRef.current = resolvePlayerMovement(state.floor, posRef.current, {
        x: intendedDx,
        z: intendedDz,
      });

      const actualDx = posRef.current.x - prevX;
      const actualDz = posRef.current.z - prevZ;
      const actualDist = Math.hypot(actualDx, actualDz);
      const deflected = Math.hypot(actualDx - intendedDx, actualDz - intendedDz) > 1e-4;

      if (deflected && dt > 1e-5) {
        velRef.current.x = actualDx / dt;
        velRef.current.z = actualDz / dt;
        rawSpeed = actualDist / dt;
      } else {
        rawSpeed = Math.hypot(velRef.current.x, velRef.current.z);
      }

      if (rawSpeed > 0.12 && actualDist > 1e-5) {
        const targetYaw = Math.atan2(-actualDx, -actualDz);
        const dYaw = shortestAngleDelta(poseRef.current.avatarYaw, targetYaw);
        const turnBlend = 1 - Math.exp(-8.5 * dt);
        poseRef.current.avatarYaw += dYaw * turnBlend;
        turnRate = THREE.MathUtils.clamp((dYaw * turnBlend) / Math.max(dt, 1e-4), -4.5, 4.5);
      }

      poseRef.current.wheelAngle += actualDist / WHEEL_RADIUS;

      const nearby = findNearbyStation(state.floor, posRef.current);
      poseRef.current.nearby = Boolean(nearby);
      if (nearby !== state.nearbyStation) {
        state.setNearbyStation(nearby);
      }
    }

    const speedBlend = 1 - Math.exp(-12.0 * dt);
    smoothSpeedRef.current += (rawSpeed - smoothSpeedRef.current) * speedBlend;
    const accel = THREE.MathUtils.clamp(
      (smoothSpeedRef.current - prevSpeedRef.current) / Math.max(dt, 1e-4),
      -12,
      12,
    );
    prevSpeedRef.current = smoothSpeedRef.current;

    poseRef.current.x = posRef.current.x;
    poseRef.current.z = posRef.current.z;
    poseRef.current.speed = smoothSpeedRef.current;
    poseRef.current.accel = accel;
    poseRef.current.turnRate = turnRate;

    const followBlend = 1 - Math.exp(-14.0 * dt);
    followPosRef.current.x += (posRef.current.x - followPosRef.current.x) * followBlend;
    followPosRef.current.z += (posRef.current.z - followPosRef.current.z) * followBlend;

    // Step Karen synchronously before positioning the camera (zero 1-frame lag)
    karenStepRef.current?.(dt);

    const nextCam = computeDesiredThirdPersonCamera(
      state.floor,
      followPosRef.current.x,
      followPosRef.current.z,
      yawRef.current,
      pitchRef.current,
    );
    const camPosLerp = 1 - Math.exp(-12.0 * dt);
    const camLookLerp = 1 - Math.exp(-16.0 * dt);
    camPosRef.current.x += (nextCam.clamped.x - camPosRef.current.x) * camPosLerp;
    camPosRef.current.y += (nextCam.clamped.y - camPosRef.current.y) * camPosLerp;
    camPosRef.current.z += (nextCam.clamped.z - camPosRef.current.z) * camPosLerp;
    camLookRef.current.x += (nextCam.target.x - camLookRef.current.x) * camLookLerp;
    camLookRef.current.y += (nextCam.target.y - camLookRef.current.y) * camLookLerp;
    camLookRef.current.z += (nextCam.target.z - camLookRef.current.z) * camLookLerp;

    camera.position.copy(camPosRef.current);
    camera.lookAt(camLookRef.current);
  });

  return (
    <KarenAvatar
      floor={floor}
      poseRef={poseRef}
      stepRef={karenStepRef}
      superlabLabel={superlabLabel}
      basementLabel={basementLabel}
    />
  );
}

export default function LabCanvas({
  floor,
  data,
  inputRef,
  onContextLost,
  onUserGesture,
}: LabCanvasProps) {
  const cleanupRef = useRef<(() => void) | null>(null);
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    };
  }, []);

  const handleDragStart = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return;
    const state = useLabStore.getState();
    if (state.activeStation !== null || state.transition !== 'idle') return;
    onUserGesture();
    dragRef.current = { active: true, lastX: event.clientX, lastY: event.clientY };
  };

  const handleDragMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active || event.pointerType === 'touch') return;
    const state = useLabStore.getState();
    if (state.activeStation !== null || state.transition !== 'idle') {
      dragRef.current.active = false;
      return;
    }
    const dx = event.clientX - dragRef.current.lastX;
    const dy = event.clientY - dragRef.current.lastY;
    dragRef.current.lastX = event.clientX;
    dragRef.current.lastY = event.clientY;
    if (dx !== 0 || dy !== 0) {
      inputRef.current.yawDelta -= dx * DRAG_LOOK_SENSITIVITY;
      inputRef.current.pitchDelta -= dy * DRAG_LOOK_SENSITIVITY;
    }
  };

  const handleDragEnd = () => {
    dragRef.current.active = false;
  };

  return (
    <div
      className="absolute inset-0 z-0 cursor-grab active:cursor-grabbing"
      onPointerDown={handleDragStart}
      onPointerMove={handleDragMove}
      onPointerUp={handleDragEnd}
      onPointerLeave={handleDragEnd}
      onPointerCancel={handleDragEnd}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{
          fov: 62,
          near: 0.1,
          far: 60,
          position: [
            SPAWN_POINTS[floor].position.x +
              Math.sin(SPAWN_POINTS[floor].yaw) *
                Math.cos(DEFAULT_THIRD_PERSON_PITCH) *
                (floor === 'L1' ? THIRD_PERSON_DIST_L1 : THIRD_PERSON_DIST_B1),
            THIRD_PERSON_TARGET_Y -
              Math.sin(DEFAULT_THIRD_PERSON_PITCH) *
                (floor === 'L1' ? THIRD_PERSON_DIST_L1 : THIRD_PERSON_DIST_B1),
            SPAWN_POINTS[floor].position.z +
              Math.cos(SPAWN_POINTS[floor].yaw) *
                Math.cos(DEFAULT_THIRD_PERSON_PITCH) *
                (floor === 'L1' ? THIRD_PERSON_DIST_L1 : THIRD_PERSON_DIST_B1),
          ],
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        onCreated={({ gl }) => {
          const dom = gl.domElement;

          const handleContextLost = (event: Event) => {
            event.preventDefault();
            onContextLost();
          };

          dom.addEventListener('webglcontextlost', handleContextLost, false);

          cleanupRef.current = () => {
            dom.removeEventListener('webglcontextlost', handleContextLost, false);
          };
        }}
      >
        <PlayerCameraRig
          floor={floor}
          inputRef={inputRef}
          superlabLabel={data.lab?.karenSuperlabLabel}
          basementLabel={data.lab?.karenBasementLabel}
        />
        {floor === 'L1' ? <SuperlabFloor data={data} /> : <BasementFloor data={data} />}
      </Canvas>
    </div>
  );
}
