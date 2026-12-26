import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { UnifiedSkillRecord } from '../data/portfolio';
import { usePreferences } from '../lib/preferences';
import {
  getLocalizedSkillCategory,
  getLocalizedSkillSummary,
  hasExplicitSkillLevel,
} from '../lib/pro-sync';

interface StackSceneProps {
  skills: UnifiedSkillRecord[];
}

function playKeyClickSound() {
  if (typeof window === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(68, ctx.currentTime + 0.038);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.042);
    window.setTimeout(() => ctx.close().catch(() => {}), 100);
  } catch {
    // Ignore autoplay restrictions cleanly
  }
}

function drawTechIcon(ctx: CanvasRenderingContext2D, iconKey: string, fg: string) {
  ctx.save();
  ctx.strokeStyle = fg;
  ctx.fillStyle = fg;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const cx = 128;
  const cy = 112;

  switch (iconKey) {
    case 'js':
    case 'ts': {
      ctx.strokeRect(cx - 42, cy - 42, 84, 84);
      ctx.font = '900 44px sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillText(iconKey.toUpperCase(), cx + 34, cy + 36);
      break;
    }
    case 'php': {
      ctx.beginPath();
      ctx.ellipse(cx, cy, 56, 30, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = 'italic 900 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('php', cx, cy + 2);
      break;
    }
    case 'dart': {
      ctx.beginPath();
      ctx.moveTo(cx - 38, cy - 10);
      ctx.lineTo(cx - 6, cy - 42);
      ctx.lineTo(cx + 38, cy - 10);
      ctx.lineTo(cx + 38, cy + 30);
      ctx.lineTo(cx - 6, cy + 38);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 38, cy - 10);
      ctx.lineTo(cx + 38, cy + 30);
      ctx.stroke();
      break;
    }
    case 'next': {
      ctx.beginPath();
      ctx.arc(cx, cy, 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 18, cy + 22);
      ctx.lineTo(cx - 18, cy - 22);
      ctx.lineTo(cx + 26, cy + 32);
      ctx.moveTo(cx + 18, cy - 22);
      ctx.lineTo(cx + 18, cy + 4);
      ctx.stroke();
      break;
    }
    case 'flutter': {
      ctx.beginPath();
      ctx.moveTo(cx + 12, cy - 44);
      ctx.lineTo(cx - 34, cy + 2);
      ctx.lineTo(cx - 16, cy + 20);
      ctx.lineTo(cx + 38, cy - 34);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy + 16);
      ctx.lineTo(cx + 22, cy - 10);
      ctx.lineTo(cx + 38, cy + 6);
      ctx.lineTo(cx + 12, cy + 32);
      ctx.lineTo(cx + 38, cy + 46);
      ctx.lineTo(cx + 10, cy + 46);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'laravel': {
      ctx.beginPath();
      ctx.moveTo(cx - 36, cy - 28);
      ctx.lineTo(cx - 36, cy + 24);
      ctx.lineTo(cx + 2, cy + 42);
      ctx.lineTo(cx + 38, cy + 22);
      ctx.lineTo(cx + 38, cy - 2);
      ctx.lineTo(cx + 4, cy + 14);
      ctx.lineTo(cx + 4, cy - 12);
      ctx.lineTo(cx - 18, cy - 2);
      ctx.lineTo(cx - 18, cy - 36);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case 'astro': {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 42);
      ctx.lineTo(cx + 34, cy + 32);
      ctx.lineTo(cx + 16, cy + 32);
      ctx.lineTo(cx + 8, cy + 12);
      ctx.lineTo(cx - 8, cy + 12);
      ctx.lineTo(cx - 16, cy + 32);
      ctx.lineTo(cx - 34, cy + 32);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy + 30, 10, 0, Math.PI);
      ctx.fill();
      break;
    }
    case 'go': {
      ctx.beginPath();
      ctx.moveTo(cx - 52, cy - 12);
      ctx.lineTo(cx - 30, cy - 12);
      ctx.moveTo(cx - 58, cy + 2);
      ctx.lineTo(cx - 34, cy + 2);
      ctx.moveTo(cx - 48, cy + 16);
      ctx.lineTo(cx - 30, cy + 16);
      ctx.stroke();
      ctx.font = 'italic 900 48px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText('GO', cx - 22, cy + 2);
      break;
    }
    case 'rust': {
      ctx.beginPath();
      ctx.arc(cx, cy, 32, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(angle) * 32, cy + Math.sin(angle) * 32);
        ctx.lineTo(cx + Math.cos(angle) * 44, cy + Math.sin(angle) * 44);
        ctx.stroke();
      }
      ctx.font = '900 34px serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('R', cx, cy + 2);
      break;
    }
    case 'pg':
    case 'mysql':
    case 'sqlite': {
      ctx.beginPath();
      ctx.ellipse(cx, cy - 26, 36, 14, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 36, cy - 26);
      ctx.lineTo(cx - 36, cy + 26);
      ctx.ellipse(cx, cy + 26, 36, 14, 0, Math.PI, 0, true);
      ctx.lineTo(cx + 36, cy - 26);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(cx, cy, 36, 12, 0, 0, Math.PI);
      ctx.stroke();
      break;
    }
    case 'vps': {
      ctx.strokeRect(cx - 42, cy - 32, 84, 64);
      ctx.beginPath();
      ctx.moveTo(cx - 24, cy - 10);
      ctx.lineTo(cx - 8, cy + 2);
      ctx.lineTo(cx - 24, cy + 14);
      ctx.moveTo(cx, cy + 14);
      ctx.lineTo(cx + 24, cy + 14);
      ctx.stroke();
      break;
    }
    case 'vercel': {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 38);
      ctx.lineTo(cx + 42, cy + 34);
      ctx.lineTo(cx - 42, cy + 34);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'netlify': {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 42);
      ctx.lineTo(cx + 42, cy);
      ctx.lineTo(cx, cy + 42);
      ctx.lineTo(cx - 42, cy);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy);
      ctx.lineTo(cx + 26, cy);
      ctx.moveTo(cx, cy - 26);
      ctx.lineTo(cx, cy + 26);
      ctx.stroke();
      break;
    }
    default: {
      ctx.strokeRect(cx - 32, cy - 32, 64, 64);
      break;
    }
  }
  ctx.restore();
}

function createKeycapTopTexture(skill: UnifiedSkillRecord, isSelected: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = skill.capBg;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = isSelected ? '#b3192b' : 'rgba(255,255,255,0.16)';
  ctx.lineWidth = isSelected ? 10 : 5;
  ctx.strokeRect(16, 16, 224, 224);

  // Hotkey indicator top-left
  ctx.fillStyle = skill.capText;
  ctx.globalAlpha = 0.65;
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(skill.hotkey, 28, 24);
  if (skill.status === 'learning') {
    ctx.textAlign = 'right';
    ctx.fillText('*', 228, 24);
  }
  ctx.globalAlpha = 1;

  // Custom vector tech stack icon centered in keycap
  drawTechIcon(ctx, skill.iconKey, skill.capText);

  // Compact bottom legend
  ctx.fillStyle = skill.capText;
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(skill.capLabel, 128, 226);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

interface KeycapMeshProps {
  skill: UnifiedSkillRecord;
  position: [number, number, number];
  isSelected: boolean;
  isPressed: boolean;
  onSelect: (skill: UnifiedSkillRecord) => void;
}

function KeycapMesh({ skill, position, isSelected, isPressed, onSelect }: KeycapMeshProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const [hovered, setHovered] = useState(false);

  const capGeom = useMemo(() => new RoundedBoxGeometry(0.86, 0.42, 0.86, 3, 0.09), []);
  const topTexture = useMemo(
    () => createKeycapTopTexture(skill, isSelected),
    [skill, isSelected]
  );

  useEffect(() => {
    return () => {
      capGeom.dispose();
      topTexture.dispose();
    };
  }, [capGeom, topTexture]);

  useFrame(() => {
    if (!groupRef.current) return;
    const targetY = isPressed ? -0.17 : hovered || isSelected ? -0.06 : 0;
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      position[1] + targetY,
      0.28
    );
  });

  return (
    <group
      ref={groupRef}
      position={position}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
        onSelect(skill);
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = '';
      }}
      onClick={(e) => {
        e.stopPropagation();
        playKeyClickSound();
        onSelect(skill);
      }}
    >
      <mesh position={[0, -0.16, 0]}>
        <boxGeometry args={[0.28, 0.22, 0.28]} />
        <meshStandardMaterial color="#b3192b" roughness={0.4} />
      </mesh>
      <mesh geometry={capGeom}>
        <meshStandardMaterial color={skill.capBg} roughness={0.38} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0.214, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.74, 0.74]} />
        <meshStandardMaterial map={topTexture} roughness={0.35} />
      </mesh>
    </group>
  );
}

interface KeyboardDeckRigProps {
  skills: UnifiedSkillRecord[];
  selectedId: string;
  pressedId: string | null;
  scrollProgressRef: React.MutableRefObject<number>;
  onSelect: (skill: UnifiedSkillRecord) => void;
}

function KeyboardDeckRig({
  skills,
  selectedId,
  pressedId,
  scrollProgressRef,
  onSelect,
}: KeyboardDeckRigProps) {
  const deckRef = useRef<THREE.Group | null>(null);
  const caseGeom = useMemo(() => new RoundedBoxGeometry(4.45, 0.44, 4.45, 4, 0.12), []);

  useEffect(() => {
    return () => caseGeom.dispose();
  }, [caseGeom]);

  useFrame(({ pointer }) => {
    if (!deckRef.current) return;
    const sp = (scrollProgressRef.current - 0.5) * 2; // -1..1
    const targetRotX = 0.62 + sp * 0.12 - pointer.y * 0.08;
    const targetRotY = -0.52 + sp * 0.16 + pointer.x * 0.12;
    deckRef.current.rotation.x = THREE.MathUtils.lerp(deckRef.current.rotation.x, targetRotX, 0.08);
    deckRef.current.rotation.y = THREE.MathUtils.lerp(deckRef.current.rotation.y, targetRotY, 0.08);
  });

  const spacing = 0.98;
  const offset = (3 * spacing) / 2;

  return (
    <group ref={deckRef} scale={0.74} rotation={[0.62, -0.52, 0]} position={[0, 0.05, 0]}>
      <mesh geometry={caseGeom} position={[0, -0.26, 0]}>
        <meshStandardMaterial color="#111516" metalness={0.62} roughness={0.28} />
      </mesh>
      <mesh position={[0, -0.24, 2.24]}>
        <boxGeometry args={[1.6, 0.14, 0.04]} />
        <meshStandardMaterial color="#b3192b" metalness={0.5} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.05, 4.05]} />
        <meshStandardMaterial color="#252e31" metalness={0.45} roughness={0.45} />
      </mesh>

      {skills.slice(0, 16).map((skill, idx) => {
        const row = Math.floor(idx / 4);
        const col = idx % 4;
        const x = col * spacing - offset;
        const z = row * spacing - offset;
        return (
          <KeycapMesh
            key={skill.id}
            skill={skill}
            position={[x, 0.2, z]}
            isSelected={selectedId === skill.id}
            isPressed={pressedId === skill.id}
            onSelect={onSelect}
          />
        );
      })}
    </group>
  );
}

export default function StackScene({ skills }: StackSceneProps) {
  const { locale } = usePreferences();
  const [selectedId, setSelectedId] = useState<string>(skills[1]?.id ?? skills[0]?.id ?? 'ts');
  const [pressedId, setPressedId] = useState<string | null>(null);
  const [inView, setInView] = useState(false);
  const [mounted, setMounted] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const scrollProgressRef = useRef(0.5);

  const activeSkill = skills.find((s) => s.id === selectedId) ?? skills[0];

  useEffect(() => {
    setMounted(true);
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const span = Math.max(1, window.innerHeight + rect.height);
      scrollProgressRef.current = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / span));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '180px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const keyUpper = event.key.toUpperCase();
      const matched = skills.find((s) => s.hotkey.toUpperCase() === keyUpper);
      if (!matched) return;

      setSelectedId(matched.id);
      setPressedId(matched.id);
      playKeyClickSound();
    };

    const handleKeyUp = () => setPressedId(null);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [inView, skills]);

  const handleTriggerSkill = (skill: UnifiedSkillRecord) => {
    setSelectedId(skill.id);
    setPressedId(skill.id);
    window.setTimeout(() => {
      setPressedId((current) => (current === skill.id ? null : current));
    }, 150);
  };

  if (!activeSkill) return null;

  return (
    <section
      ref={sectionRef}
      id="stack"
      data-gsap-reveal
      className="border-b border-[var(--border-subtle)] py-12 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
          <div data-gsap-rule className="h-px w-full bg-[var(--border-subtle)]" />
        </div>

        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-poster poster-slant text-[clamp(2.6rem,5.2vw,4.4rem)] leading-[0.9] uppercase text-[var(--text-primary)]">
              TECH STACK
            </h2>
            <p className="font-mono-code mt-2 text-xs text-[var(--text-muted)]">
              {locale === 'id' ? 'Klik 3D atau tekan 1-4 / Q-R / A-F / Z-V' : 'Click 3D or press 1-4 / Q-R / A-F / Z-V'}
            </p>

            <div
              aria-live="polite"
              className="closure-frame mt-5 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                <span className="font-mono-code text-xs text-[var(--text-muted)]">
                  [{activeSkill.hotkey}] {getLocalizedSkillCategory(activeSkill, locale)} · #{String(activeSkill.atomicNumber).padStart(2, '0')} {activeSkill.symbol}
                </span>
                <span
                  className={`font-mono-code border px-2 py-0.5 text-[11px] font-semibold ${
                    activeSkill.status === 'core'
                      ? 'border-[var(--border-strong)] bg-[var(--bg-primary)] text-[var(--text-primary)]'
                      : 'border-[var(--accent)] bg-[var(--accent-fill)] text-[var(--accent-contrast)]'
                  }`}
                >
                  {activeSkill.status === 'core' ? 'Core' : 'Learning'}
                </span>
              </div>

              <h3 className="font-industrial mt-3 text-3xl font-bold uppercase italic text-[var(--text-primary)]">
                {activeSkill.name}
              </h3>

              <p className="mt-2 text-sm text-[var(--text-muted)]">
                {getLocalizedSkillSummary(activeSkill, locale)}
              </p>

              {hasExplicitSkillLevel(activeSkill.level) && (
                <div className="mt-4 border-t border-[var(--border-subtle)] pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono-code uppercase text-[var(--text-muted)]">
                      {locale === 'id' ? 'Tingkat' : 'Proficiency'}
                    </span>
                    <span className="font-mono-code tabular-nums font-semibold text-[var(--text-primary)]">
                      {activeSkill.level}/100
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full bg-[var(--bg-primary)]">
                    <div
                      className="h-full bg-[var(--accent-fill)]"
                      style={{ width: `${activeSkill.level}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="closure-frame relative h-[380px] w-full overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface)] sm:h-[440px]">
              {mounted ? (
                <Canvas
                  frameloop={inView ? 'always' : 'never'}
                  dpr={[1, 1.5]}
                  camera={{ position: [0, 4.3, 5.8], fov: 38 }}
                >
                  <ambientLight intensity={1.3} />
                  <directionalLight position={[4, 7, 5]} intensity={1.85} />
                  <directionalLight position={[-4, 3, -2]} intensity={0.7} color="#b3192b" />
                  <KeyboardDeckRig
                    skills={skills}
                    selectedId={selectedId}
                    pressedId={pressedId}
                    scrollProgressRef={scrollProgressRef}
                    onSelect={handleTriggerSkill}
                  />
                </Canvas>
              ) : (
                <div role="status" className="flex h-full w-full items-center justify-center p-6">
                  <p className="font-mono-code text-xs text-[var(--text-muted)]">
                    Loading 3D Keyboard...
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          role="group"
          aria-label="Tech Stack Keys"
          className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8"
        >
          {skills.map((skill) => {
            const active = selectedId === skill.id;
            return (
              <button
                key={skill.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  playKeyClickSound();
                  handleTriggerSkill(skill);
                }}
                className={`flex min-h-[44px] cursor-pointer items-center justify-between border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[var(--accent-fill)] bg-[var(--accent-fill)] text-[var(--accent-contrast)]'
                    : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                }`}
              >
                <span className="truncate">{skill.name}</span>
                <span className="font-mono-code ml-1.5 shrink-0 text-[10px] opacity-80">
                  {skill.hotkey}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
