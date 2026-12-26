import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import type { UnifiedSkillRecord } from '../data/portfolio';
import { playKeyClickSound } from '../lib/click-sound';
import { usePreferences } from '../lib/preferences';
import {
  getLocalizedSkillCategory,
  getLocalizedSkillSummary,
  hasExplicitSkillLevel,
} from '../lib/pro-sync';

const StackKeyboardCanvas = lazy(() => import('./StackKeyboardCanvas'));

interface StackSceneProps {
  skills: UnifiedSkillRecord[];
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
                <Suspense
                  fallback={
                    <div
                      role="status"
                      className="flex h-full w-full items-center justify-center p-6"
                    >
                      <p className="font-mono-code text-xs text-[var(--text-muted)]">
                        Loading 3D Keyboard...
                      </p>
                    </div>
                  }
                >
                  <StackKeyboardCanvas
                    skills={skills}
                    selectedId={selectedId}
                    pressedId={pressedId}
                    inView={inView}
                    scrollProgressRef={scrollProgressRef}
                    onSelect={handleTriggerSkill}
                  />
                </Suspense>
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
