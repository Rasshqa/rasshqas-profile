import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';
import { LuSearch } from 'react-icons/lu';
import { STATIONS_BY_ID, type StationId } from '../../lib/lab/constants';
import { useLabStore } from '../../lib/lab/store';
import { usePreferences } from '../../lib/preferences';

export interface LabInputState {
  moveForward: number;
  moveRight: number;
  yawDelta: number;
  pitchDelta: number;
}

export function createInitialLabInputState(): LabInputState {
  return {
    moveForward: 0,
    moveRight: 0,
    yawDelta: 0,
    pitchDelta: 0,
  };
}

interface LabControlsProps {
  inputRef: MutableRefObject<LabInputState>;
  onInteract: (station: StationId) => void;
  onUserGesture: () => void;
}

const MOUSE_LOOK_SENSITIVITY = 0.0022;
const TOUCH_LOOK_SENSITIVITY = 0.0052;
const JOYSTICK_RADIUS = 44;

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export default function LabControls({
  inputRef,
  onInteract,
  onUserGesture,
}: LabControlsProps) {
  const { locale } = usePreferences();
  const isId = locale === 'id';

  const floor = useLabStore((s) => s.floor);
  const activeStation = useLabStore((s) => s.activeStation);
  const nearbyStation = useLabStore((s) => s.nearbyStation);
  const transition = useLabStore((s) => s.transition);
  const pointerLocked = useLabStore((s) => s.pointerLocked);
  const setPointerLocked = useLabStore((s) => s.setPointerLocked);

  const [isTouchUI, setIsTouchUI] = useState(false);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });

  const keysRef = useRef<Set<string>>(new Set());
  const joystickPointerId = useRef<number | null>(null);
  const joystickOrigin = useRef({ x: 0, y: 0 });
  const lookPointerId = useRef<number | null>(null);
  const lookLastPos = useRef({ x: 0, y: 0 });

  const controlsBlocked = activeStation !== null || transition !== 'idle';

  const syncKeyboardVector = useCallback(() => {
    if (joystickPointerId.current !== null) return;
    const keys = keysRef.current;
    const forward =
      (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
      (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const right =
      (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
      (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
    inputRef.current.moveForward = forward;
    inputRef.current.moveRight = right;
  }, [inputRef]);

  // Detect touch-primary devices (or reveal automatically on first touch for hybrid laptops).
  useEffect(() => {
    if (window.matchMedia?.('(pointer: coarse)').matches) {
      setIsTouchUI(true);
    }

    const onFirstTouch = () => setIsTouchUI(true);
    window.addEventListener('touchstart', onFirstTouch, { once: true, passive: true });
    return () => window.removeEventListener('touchstart', onFirstTouch);
  }, []);

  // Release pointer lock and pause movement whenever a station overlay or transition opens.
  useEffect(() => {
    if (!controlsBlocked) return;
    keysRef.current.clear();
    joystickPointerId.current = null;
    lookPointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    inputRef.current.moveForward = 0;
    inputRef.current.moveRight = 0;
    inputRef.current.yawDelta = 0;
    inputRef.current.pitchDelta = 0;

    if (typeof document !== 'undefined' && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    setPointerLocked(false);
  }, [controlsBlocked, inputRef, setPointerLocked]);

  // Pointer Lock tracking + desktop mouse look + WASD / Arrow / E listeners.
  useEffect(() => {
    const handlePointerLockChange = () => {
      const locked = Boolean(document.pointerLockElement);
      setPointerLocked(locked);
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (!document.pointerLockElement) return;
      const state = useLabStore.getState();
      if (state.activeStation !== null || state.transition !== 'idle') return;
      inputRef.current.yawDelta -= event.movementX * MOUSE_LOOK_SENSITIVITY;
      inputRef.current.pitchDelta -= event.movementY * MOUSE_LOOK_SENSITIVITY;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isTypingTarget(event.target)) return;
      onUserGesture();

      const state = useLabStore.getState();
      if (state.activeStation !== null || state.transition !== 'idle') return;

      if (
        event.code === 'KeyW' ||
        event.code === 'KeyA' ||
        event.code === 'KeyS' ||
        event.code === 'KeyD' ||
        event.code === 'ArrowUp' ||
        event.code === 'ArrowDown' ||
        event.code === 'ArrowLeft' ||
        event.code === 'ArrowRight'
      ) {
        if (event.code.startsWith('Arrow')) {
          event.preventDefault();
        }
        if (state.glideTarget) state.clearGlideTarget();
        keysRef.current.add(event.code);
        syncKeyboardVector();
        return;
      }

      if (event.code === 'KeyE' && !event.repeat && state.nearbyStation) {
        event.preventDefault();
        onInteract(state.nearbyStation);
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (!keysRef.current.has(event.code)) return;
      keysRef.current.delete(event.code);
      syncKeyboardVector();
    };

    const handleBlur = () => {
      keysRef.current.clear();
      inputRef.current.moveForward = 0;
      inputRef.current.moveRight = 0;
    };

    document.addEventListener('pointerlockchange', handlePointerLockChange);
    document.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      document.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [inputRef, onInteract, onUserGesture, setPointerLocked, syncKeyboardVector]);

  const handleJoystickStart = (event: React.PointerEvent<HTMLDivElement>) => {
    if (controlsBlocked || joystickPointerId.current !== null) return;
    onUserGesture();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    const rect = event.currentTarget.getBoundingClientRect();
    joystickPointerId.current = event.pointerId;
    joystickOrigin.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    updateJoystick(event.clientX, event.clientY);
  };

  const updateJoystick = (clientX: number, clientY: number) => {
    const dx = clientX - joystickOrigin.current.x;
    const dy = clientY - joystickOrigin.current.y;
    const dist = Math.hypot(dx, dy);
    const clampedDist = Math.min(dist, JOYSTICK_RADIUS);
    const angle = dist > 0.0001 ? Math.atan2(dy, dx) : 0;
    const ox = Math.cos(angle) * clampedDist;
    const oy = Math.sin(angle) * clampedDist;

    setKnobOffset({ x: ox, y: oy });
    inputRef.current.moveRight = ox / JOYSTICK_RADIUS;
    inputRef.current.moveForward = -oy / JOYSTICK_RADIUS;
  };

  const handleJoystickMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== joystickPointerId.current) return;
    event.stopPropagation();
    updateJoystick(event.clientX, event.clientY);
  };

  const handleJoystickEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== joystickPointerId.current) return;
    event.stopPropagation();
    joystickPointerId.current = null;
    setKnobOffset({ x: 0, y: 0 });
    inputRef.current.moveRight = 0;
    inputRef.current.moveForward = 0;
  };

  const handleLookStart = (event: React.PointerEvent<HTMLDivElement>) => {
    if (controlsBlocked || lookPointerId.current !== null) return;
    onUserGesture();
    event.currentTarget.setPointerCapture(event.pointerId);
    lookPointerId.current = event.pointerId;
    lookLastPos.current = { x: event.clientX, y: event.clientY };
  };

  const handleLookMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== lookPointerId.current) return;
    const dx = event.clientX - lookLastPos.current.x;
    const dy = event.clientY - lookLastPos.current.y;
    lookLastPos.current = { x: event.clientX, y: event.clientY };
    inputRef.current.yawDelta -= dx * TOUCH_LOOK_SENSITIVITY;
    inputRef.current.pitchDelta -= dy * TOUCH_LOOK_SENSITIVITY;
  };

  const handleLookEnd = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== lookPointerId.current) return;
    lookPointerId.current = null;
  };

  if (controlsBlocked) return null;

  const activeMeta = nearbyStation ? STATIONS_BY_ID[nearbyStation] : null;

  return (
    <>
      {/* Desktop pointer-lock hint when unlocked */}
      {!isTouchUI && !pointerLocked && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-20 -translate-x-1/2">
          <p className="rounded-full border border-[#6B787B]/60 bg-[#0B0D0C]/85 px-4 py-2 text-xs font-medium tracking-wide text-[#E4E2D0]/90">
            {floor === 'L1'
              ? isId
                ? 'Seret untuk putar kamera · WASD gerakkan Karen · Klik kartu, stasiun, atau tur'
                : 'Drag to orbit · WASD to drive Karen · Click any card, station, or guide'
              : isId
                ? 'Seret untuk putar kamera · WASD gerakkan Karen · Klik objek, samsak, atau arkade'
                : 'Drag to orbit · WASD to drive Karen · Click props, punching bag, or arcade'}
          </p>
        </div>
      )}

      {/* Touch / Mobile Dual-Thumb Controls */}
      {isTouchUI && (
        <>
          {/* Right-side invisible touch-drag look zone */}
          <div
            data-testid="lab-touch-look-zone"
            onPointerDown={handleLookStart}
            onPointerMove={handleLookMove}
            onPointerUp={handleLookEnd}
            onPointerCancel={handleLookEnd}
            className="fixed inset-y-16 right-0 z-10 w-[56%] touch-none select-none"
            aria-label={isId ? 'Area geser kamera' : 'Touch drag to look around'}
          />

          {/* Left-thumb virtual joystick */}
          <div
            role="application"
            aria-label={isId ? 'Joystick gerak' : 'Movement joystick'}
            onPointerDown={handleJoystickStart}
            onPointerMove={handleJoystickMove}
            onPointerUp={handleJoystickEnd}
            onPointerCancel={handleJoystickEnd}
            className="fixed bottom-6 left-6 z-20 flex h-28 w-28 touch-none select-none items-center justify-center rounded-full border border-[#E4E2D0]/35 bg-[#0B0D0C]/55"
          >
            <div className="h-2 w-2 rounded-full bg-[#E4E2D0]/30" />
            <div
              className="pointer-events-none absolute h-12 w-12 rounded-full border border-[#E4E2D0]/80 bg-[#141819]/90 shadow-[0_6px_18px_rgba(0,0,0,0.45)]"
              style={{
                transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
              }}
            />
          </div>

          {/* Contextual Inspect button for touch */}
          {activeMeta && (
            <button
              type="button"
              onClick={() => {
                onUserGesture();
                onInteract(activeMeta.id);
              }}
              className="fixed right-6 bottom-8 z-20 inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-full border border-[#E05A6D]/80 bg-[#8A1C2B] px-6 text-sm font-semibold text-[#F5F3E6] shadow-[0_10px_28px_rgba(0,0,0,0.5)] transition-transform active:scale-95"
            >
              <LuSearch size={18} aria-hidden="true" />
              <span>{isId ? 'Periksa' : 'Inspect'}</span>
            </button>
          )}
        </>
      )}
    </>
  );
}
