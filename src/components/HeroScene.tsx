import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import type { ProfileData } from '../data/portfolio';
import { splitBreakingBadName } from '../lib/breaking-bad-name';
import { usePreferences } from '../lib/preferences';
import { triggerLabGateway } from './LabGateways';
import { GitHubIcon, InstagramIcon, LinkedInIcon, MailIcon } from './SocialIcons';

const HeroLanyardCanvas = lazy(() => import('./HeroLanyardCanvas'));

interface HeroSceneProps {
  profile: ProfileData;
}

export default function HeroScene({ profile }: HeroSceneProps) {
  const { locale } = usePreferences();
  const [showCanvas, setShowCanvas] = useState(false);
  const [inView, setInView] = useState(true);
  const [isCompactViewport, setIsCompactViewport] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const editorialColRef = useRef<HTMLDivElement | null>(null);
  const stageColRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef(0);

  const nameLines = useMemo(() => splitBreakingBadName(profile.fullName), [profile.fullName]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const syncViewport = () => setIsCompactViewport(mq.matches);
    syncViewport();
    mq.addEventListener('change', syncViewport);

    const rafId = window.requestAnimationFrame(() => setShowCanvas(true));

    return () => {
      window.cancelAnimationFrame(rafId);
      mq.removeEventListener('change', syncViewport);
    };
  }, []);

  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, rect.height);
      const p = Math.min(1, Math.max(0, -rect.top / total));
      scrollProgressRef.current = p;

      if (!prefersReduced && window.innerWidth >= 768) {
        if (editorialColRef.current) {
          editorialColRef.current.style.transform = `translate3d(0, ${(p * 34).toFixed(1)}px, 0)`;
        }
        if (stageColRef.current) {
          stageColRef.current.style.transform = `translate3d(0, ${(-p * 26).toFixed(1)}px, 0)`;
        }
      } else {
        if (editorialColRef.current) editorialColRef.current.style.transform = '';
        if (stageColRef.current) stageColRef.current.style.transform = '';
      }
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
      { rootMargin: '160px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      id="intro"
      className="relative overflow-x-clip overflow-y-hidden border-b border-[var(--border-subtle)] pt-6 pb-12 md:overflow-y-visible md:pt-16 md:pb-20"
    >
      {/* Desktop full-bleed unclipped lanyard stage spanning the entire hero */}
      {showCanvas && !isCompactViewport && (
        <div
          ref={stageColRef}
          className="pointer-events-auto absolute inset-x-0 top-0 -bottom-16 z-10 hidden will-change-transform md:block"
        >
          <Suspense fallback={null}>
            <HeroLanyardCanvas
              profile={profile}
              inView={inView}
              isCompactViewport={false}
              scrollProgressRef={scrollProgressRef}
            />
          </Suspense>
        </div>
      )}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:min-h-[560px] md:grid-cols-12 md:content-center md:gap-x-8 lg:min-h-[610px] lg:gap-x-10">
          {/* Editorial column */}
          <div
            ref={editorialColRef}
            className="relative z-20 pr-16 will-change-transform md:pointer-events-none md:col-span-7 md:col-start-1 md:row-start-1 md:self-end md:pr-0 lg:col-span-7"
          >
            <h1
              aria-label={profile.fullName}
              className="pointer-events-auto leading-[1.02] text-[var(--text-primary)]"
            >
              <span aria-hidden="true" className="block space-y-1.5 sm:space-y-2">
                {nameLines.map((line, idx) => (
                  <span
                    key={`${line.symbol}-${idx}`}
                    className={`font-industrial flex items-center text-[clamp(2rem,4.5vw,3.95rem)] font-bold tracking-[-0.02em] ${
                      idx === 1 ? 'sm:ml-[1.26em]' : ''
                    }`}
                  >
                    <span
                      className="relative inline-flex h-[1.26em] w-[1.26em] shrink-0 items-center justify-center border-2 border-[var(--text-primary)] text-[#f5f3e6] select-none"
                      style={{
                        backgroundColor: '#b3192b',
                        backgroundImage:
                          'linear-gradient(145deg, rgba(255,255,255,0.08) 0%, rgba(11,13,12,0.42) 100%)',
                      }}
                    >
                      <span className="font-mono-code absolute top-[0.14em] right-[0.2em] text-[0.24em] font-semibold leading-none tabular-nums opacity-95">
                        {line.atomicNumber}
                      </span>
                      <span className="pt-[0.06em] text-[0.68em] font-bold leading-none tracking-[-0.03em]">
                        {line.symbol}
                      </span>
                    </span>
                    <span className="ml-[0.04em] leading-none">{line.rest}</span>
                  </span>
                ))}
              </span>
              <span className="font-industrial mt-3 block text-[clamp(1.1rem,2.2vw,1.9rem)] font-bold tracking-wider uppercase italic text-[var(--accent-ink)]">
                {profile.role[locale]}
              </span>
            </h1>

            <p className="pointer-events-auto mt-4 max-w-md text-sm leading-relaxed text-[var(--text-primary)] sm:text-base">
              {profile.tagline[locale]}
            </p>
            <p className="pointer-events-auto font-mono-code mt-2.5 text-xs text-[var(--text-muted)]">
              {profile.location[locale]}
            </p>

            <div className="pointer-events-auto mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#contact"
                className="tactile-lift inline-flex min-h-[46px] items-center gap-2 border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-5 py-2.5 text-xs font-bold tracking-wider uppercase text-[var(--accent-contrast)] sm:px-6"
              >
                <span>{locale === 'id' ? 'Mulai Proyek' : 'Start Project'}</span>
                <svg
                  aria-hidden="true"
                  width="14"
                  height="14"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M3 8H13M9 4L13 8L9 12" />
                </svg>
              </a>

              <a
                href="/cv"
                className="tactile-lift inline-flex min-h-[46px] items-center border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-bold tracking-wider uppercase text-[var(--text-primary)] hover:border-[var(--accent)] sm:px-5"
              >
                CV (PDF)
              </a>

              <button
                type="button"
                onClick={() => triggerLabGateway('vault')}
                className="tactile-lift inline-flex min-h-[46px] cursor-pointer items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-primary)] px-4 py-2.5 text-xs font-bold tracking-wider uppercase text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-ink)] sm:px-5"
              >
                <svg
                  aria-hidden="true"
                  width="15"
                  height="15"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                >
                  <circle cx="10" cy="10" r="7" />
                  <circle cx="10" cy="10" r="2.2" />
                  <path d="M10 3v4.8M10 12.2V17M3 10h4.8M12.2 10H17" />
                </svg>
                <span>{locale === 'id' ? 'Masuk ke Lab' : 'Enter the Lab'}</span>
              </button>
            </div>
          </div>

          {/* Mobile: strap hangs cleanly down the right corridor from the header */}
          <div className="relative z-0 pt-4 md:hidden">
            <div className="relative h-[480px] w-full sm:h-[510px]">
              <div className="absolute inset-x-0 -top-[380px] bottom-0">
                {showCanvas && isCompactViewport && (
                  <Suspense fallback={null}>
                    <HeroLanyardCanvas
                      profile={profile}
                      inView={inView}
                      isCompactViewport={true}
                      scrollProgressRef={scrollProgressRef}
                    />
                  </Suspense>
                )}
              </div>
            </div>
          </div>

          {/* Social links */}
          <div className="relative z-20 md:pointer-events-none md:col-span-6 md:col-start-1 md:row-start-2 md:self-start lg:col-span-5">
            <div className="pointer-events-auto grid grid-cols-1 gap-3 border-t border-[var(--border-subtle)] pt-5 sm:grid-cols-2 lg:mt-7">
              <a
                href={profile.contacts.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-lift group flex min-h-[60px] items-center gap-3 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 hover:border-[var(--accent)]"
              >
                <InstagramIcon className="h-5 w-5 shrink-0 text-[var(--accent)]" />
                <span className="min-w-0">
                  <span className="font-mono-code block text-[10px] uppercase text-[var(--text-muted)]">
                    Instagram
                  </span>
                  <span className="font-mono-code block truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-ink)]">
                    {profile.contacts.instagramHandle}
                  </span>
                </span>
              </a>

              <a
                href={profile.contacts.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-lift group flex min-h-[60px] items-center gap-3 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 hover:border-[var(--accent)]"
              >
                <GitHubIcon className="h-5 w-5 shrink-0 text-[var(--accent)]" />
                <span className="min-w-0">
                  <span className="font-mono-code block text-[10px] uppercase text-[var(--text-muted)]">
                    GitHub
                  </span>
                  <span className="font-mono-code block truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-ink)]">
                    {profile.contacts.githubHandle}
                  </span>
                </span>
              </a>

              <a
                href={profile.contacts.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="tactile-lift group flex min-h-[48px] items-center gap-2.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 hover:border-[var(--accent)]"
              >
                <LinkedInIcon className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span className="font-mono-code truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-ink)]">
                  LinkedIn
                </span>
              </a>

              <a
                href={`mailto:${profile.contacts.email}`}
                className="tactile-lift group flex min-h-[48px] items-center gap-2.5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 hover:border-[var(--accent)]"
              >
                <MailIcon className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                <span className="font-mono-code truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-ink)]">
                  Email
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
