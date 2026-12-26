import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  BasementProfilePayload,
  BookWork,
  PortfolioItemRecord,
  ProfileData,
  ServiceItem,
  TrackRecordItem,
  UnifiedSkillRecord,
} from '../../data/portfolio';
import { TRANSITION_TIMINGS_MS, type StationId } from '../../lib/lab/constants';
import { labAudioEngine } from '../../lib/lab/audio';
import { useLabStore } from '../../lib/lab/store';
import LabCanvas from './LabCanvas';
import LabControls, { createInitialLabInputState } from './LabControls';
import LabFallback from './LabFallback';
import LabHud from './LabHud';
import BasementOverlays from './basement/BasementOverlays';
import ElevatorTransitionOverlay from './basement/ElevatorTransitionOverlay';
import SuperlabOverlays from './superlab/SuperlabOverlays';

export interface LabWorldData {
  profile: ProfileData;
  services: ServiceItem[];
  books: BookWork[];
  records: TrackRecordItem[];
  basement: BasementProfilePayload;
  lab?: import('../../data/portfolio').LabWorldContentPayload;
  skills: UnifiedSkillRecord[];
  initialItems: PortfolioItemRecord[];
  initialItemsTotal: number;
  initialItemsTotalPages: number;
  featuredProjects?: PortfolioItemRecord[];
}

export interface LabExperienceProps {
  data: LabWorldData;
}

type WebGLStatus = 'checking' | 'ready' | 'unsupported' | 'context-lost';

function detectWebGLSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const ctx =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(ctx);
  } catch {
    return false;
  }
}

export default function LabExperience({ data }: LabExperienceProps) {
  const [webglStatus, setWebglStatus] = useState<WebGLStatus>('checking');
  const [canvasKey, setCanvasKey] = useState(0);
  const inputRef = useRef(createInitialLabInputState());

  const floor = useLabStore((s) => s.floor);
  const transition = useLabStore((s) => s.transition);
  const targetFloor = useLabStore((s) => s.targetFloor);
  const isMuted = useLabStore((s) => s.isMuted);
  const activeStation = useLabStore((s) => s.activeStation);
  const enterStation = useLabStore((s) => s.enterStation);
  const exitStation = useLabStore((s) => s.exitStation);
  const startElevatorTransition = useLabStore((s) => s.startElevatorTransition);
  const advanceTransition = useLabStore((s) => s.advanceTransition);
  const toggleMute = useLabStore((s) => s.toggleMute);
  const unlockAudio = useLabStore((s) => s.unlockAudio);

  // Initial WebGL check & unmount cleanup
  useEffect(() => {
    setWebglStatus(detectWebGLSupport() ? 'ready' : 'unsupported');

    return () => {
      labAudioEngine.dispose();
    };
  }, []);

  // Sync mute state with Web Audio engine
  useEffect(() => {
    labAudioEngine.setMuted(isMuted);
  }, [isMuted]);

  // Sync floor ambient mix with Web Audio engine
  useEffect(() => {
    labAudioEngine.setFloor(floor);
  }, [floor]);

  // Drive Industrial Elevator transition state machine
  useEffect(() => {
    if (transition === 'idle') return;

    if (transition === 'closing') {
      labAudioEngine.playElevatorSlide();
    } else if (transition === 'opening') {
      labAudioEngine.playElevatorDing();
    }

    const durationMs = TRANSITION_TIMINGS_MS[transition];
    const timer = window.setTimeout(() => {
      advanceTransition();
    }, durationMs);

    return () => window.clearTimeout(timer);
  }, [transition, advanceTransition]);

  const handleUserGesture = useCallback(() => {
    labAudioEngine.unlock();
    labAudioEngine.setFloor(useLabStore.getState().floor);
    labAudioEngine.setMuted(useLabStore.getState().isMuted);
    unlockAudio();
  }, [unlockAudio]);

  const handleInteract = useCallback(
    (station: StationId) => {
      handleUserGesture();
      if (station === 'elevator_l1') {
        startElevatorTransition('B1');
        return;
      }
      if (station === 'elevator_b1') {
        startElevatorTransition('L1');
        return;
      }
      enterStation(station);
    },
    [enterStation, handleUserGesture, startElevatorTransition],
  );

  const handleToggleMute = useCallback(() => {
    toggleMute();
  }, [toggleMute]);

  const handleContextLost = useCallback(() => {
    if (typeof document !== 'undefined' && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    useLabStore.getState().setPointerLocked(false);
    setWebglStatus('context-lost');
  }, []);

  const handleRetryWebGL = useCallback(() => {
    if (!detectWebGLSupport()) {
      setWebglStatus('unsupported');
      return;
    }
    setCanvasKey((k) => k + 1);
    setWebglStatus('ready');
  }, []);

  if (webglStatus === 'unsupported' || webglStatus === 'context-lost') {
    return (
      <LabFallback
        reason={webglStatus}
        onRetry={webglStatus === 'context-lost' ? handleRetryWebGL : undefined}
      />
    );
  }

  if (webglStatus === 'checking') {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center bg-[#0B0D0C] text-[#A4ACA9]">
        <span className="font-mono-code text-xs tracking-[0.2em]">LOADING LAB...</span>
      </div>
    );
  }

  return (
    <div
      className="relative h-dvh w-screen overflow-hidden bg-[#0B0D0C]"
      onPointerDown={handleUserGesture}
    >
      <LabCanvas
        key={canvasKey}
        floor={floor}
        data={data}
        inputRef={inputRef}
        onContextLost={handleContextLost}
        onUserGesture={handleUserGesture}
      />

      <LabHud
        onToggleMute={handleToggleMute}
        onUserGesture={handleUserGesture}
        labContent={data.lab}
      />

      <LabControls
        inputRef={inputRef}
        onInteract={handleInteract}
        onUserGesture={handleUserGesture}
      />

      <ElevatorTransitionOverlay
        transition={transition}
        floor={floor}
        targetFloor={targetFloor}
        subliminalImageUrl={data.basement.subliminalImageUrl}
      />

      {floor === 'L1' ? (
        <SuperlabOverlays
          activeStation={activeStation}
          onClose={exitStation}
          data={data}
        />
      ) : (
        <BasementOverlays
          activeStation={activeStation}
          onClose={exitStation}
          data={data}
        />
      )}
    </div>
  );
}
