import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { PortfolioItemRecord, ProfileData } from '../data/portfolio';
import { usePreferences } from '../lib/preferences';
import {
  formatIssuedDate,
  getLocalizedItemText,
  splitItemsByType,
} from '../lib/pro-sync';
import type { GitHubStatsPayload } from '../pages/api/github';
import { GitHubIcon } from './SocialIcons';

interface WorksAndGithubSceneProps {
  profile: ProfileData;
  items: PortfolioItemRecord[];
}

type FetchStatus = 'loading' | 'success' | 'error' | 'empty';
type TabKey = 'PROJECT' | 'CERTIFICATE';

function handleCardTiltMove(event: ReactPointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  const px = (event.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
  const py = (event.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
  el.style.transform = `perspective(900px) rotateX(${(-py * 4.5).toFixed(2)}deg) rotateY(${(px * 4.5).toFixed(2)}deg) translateY(-2px)`;
}

function handleCardTiltReset(event: ReactPointerEvent<HTMLElement>) {
  event.currentTarget.style.transform = '';
}

export default function WorksAndGithubScene({ profile, items }: WorksAndGithubSceneProps) {
  const { locale } = usePreferences();
  const [status, setStatus] = useState<FetchStatus>('loading');
  const [stats, setStats] = useState<GitHubStatsPayload | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('PROJECT');
  const [selectedItem, setSelectedItem] = useState<PortfolioItemRecord | null>(null);
  const [activeCardIndex, setActiveCardIndex] = useState(0);
  const [railProgress, setRailProgress] = useState(0);
  const [isPinnedMode, setIsPinnedMode] = useState(false);

  const projectTabRef = useRef<HTMLButtonElement | null>(null);
  const certTabRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);
  const pinRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrollTriggerRef = useRef<{ start: number; end: number } | null>(null);

  const { projects, certificates } = useMemo(() => splitItemsByType(items), [items]);
  const visibleItems = activeTab === 'PROJECT' ? projects : certificates;

  const closeModal = useCallback(() => {
    setSelectedItem(null);
    window.requestAnimationFrame(() => {
      lastTriggerRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    if (!selectedItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedItem, closeModal]);

  const switchTab = useCallback((next: TabKey) => {
    setActiveTab(next);
    setActiveCardIndex(0);
    setRailProgress(0);

    // If user is mid-way through a pinned rail, return smoothly to the pin start so card 1 is visible.
    const st = scrollTriggerRef.current;
    if (st && window.scrollY > st.start + 4) {
      const lenis = (window as unknown as { __rashqaLenis?: { scrollTo: (y: number) => void } })
        .__rashqaLenis;
      if (lenis) {
        lenis.scrollTo(st.start);
      } else {
        window.scrollTo({ top: st.start, behavior: 'auto' });
      }
    } else if (viewportRef.current) {
      viewportRef.current.scrollTo({ left: 0, behavior: 'auto' });
    }
  }, []);

  // Register GSAP ScrollTrigger pinned horizontal Works Rail on desktop when motion is allowed.
  useEffect(() => {
    const pinEl = pinRef.current;
    const viewportEl = viewportRef.current;
    const trackEl = trackRef.current;
    if (!pinEl || !viewportEl || !trackEl) return;

    let cancelled = false;
    let cleanup: (() => void) | null = null;

    void (async () => {
      const [{ default: gsap }, { default: ScrollTrigger }] = await Promise.all([
        import('gsap'),
        import('gsap/ScrollTrigger'),
      ]);
      if (cancelled) return;

      gsap.registerPlugin(ScrollTrigger);

      const prefersReduced =
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

      const mm = gsap.matchMedia();

      const ctx = gsap.context(() => {
        if (!prefersReduced && visibleItems.length > 1) {
          mm.add('(min-width: 1024px)', () => {
            setIsPinnedMode(true);
            gsap.set(trackEl, { x: 0 });

            const getDistance = () =>
              Math.max(0, trackEl.scrollWidth - viewportEl.clientWidth + 24);

            const tween = gsap.to(trackEl, {
              x: () => -getDistance(),
              ease: 'none',
              scrollTrigger: {
                trigger: pinEl,
                start: 'top 76px',
                end: () => `+=${Math.max(320, getDistance())}`,
                scrub: 0.55,
                pin: true,
                anticipatePin: 1,
                invalidateOnRefresh: true,
                onUpdate: (self) => {
                  setRailProgress(self.progress);
                  const idx = Math.min(
                    visibleItems.length - 1,
                    Math.max(0, Math.round(self.progress * (visibleItems.length - 1))),
                  );
                  setActiveCardIndex(idx);
                },
              },
            });

            scrollTriggerRef.current = tween.scrollTrigger ?? null;
            ScrollTrigger.refresh();

            return () => {
              scrollTriggerRef.current = null;
              gsap.set(trackEl, { clearProps: 'transform' });
              setIsPinnedMode(false);
            };
          });
        } else {
          setIsPinnedMode(false);
          scrollTriggerRef.current = null;
          gsap.set(trackEl, { clearProps: 'transform' });
        }
      }, pinEl);

      const refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 80);

      cleanup = () => {
        window.clearTimeout(refreshTimer);
        mm.revert();
        ctx.revert();
        scrollTriggerRef.current = null;
      };
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [activeTab, visibleItems.length]);

  // Sync card counter in mobile / reduced-motion horizontal scroll-snap mode.
  const handleSnapScroll = () => {
    if (isPinnedMode) return;
    const viewportEl = viewportRef.current;
    if (!viewportEl || visibleItems.length <= 1) return;
    const maxScroll = Math.max(1, viewportEl.scrollWidth - viewportEl.clientWidth);
    const p = Math.min(1, Math.max(0, viewportEl.scrollLeft / maxScroll));
    setRailProgress(p);
    const idx = Math.min(
      visibleItems.length - 1,
      Math.max(0, Math.round(p * (visibleItems.length - 1))),
    );
    setActiveCardIndex(idx);
  };

  const stepRail = (delta: number) => {
    if (visibleItems.length <= 1) return;
    const nextIdx = Math.min(visibleItems.length - 1, Math.max(0, activeCardIndex + delta));
    const ratio = nextIdx / Math.max(1, visibleItems.length - 1);

    if (isPinnedMode && scrollTriggerRef.current) {
      const st = scrollTriggerRef.current;
      const targetY = st.start + ratio * (st.end - st.start);
      const lenis = (window as unknown as { __rashqaLenis?: { scrollTo: (y: number) => void } })
        .__rashqaLenis;
      if (lenis) {
        lenis.scrollTo(targetY);
      } else {
        window.scrollTo({ top: targetY, behavior: 'smooth' });
      }
      return;
    }

    const viewportEl = viewportRef.current;
    if (viewportEl) {
      const maxScroll = Math.max(0, viewportEl.scrollWidth - viewportEl.clientWidth);
      viewportEl.scrollTo({ left: ratio * maxScroll, behavior: 'smooth' });
    }
  };

  const handleTabKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, current: TabKey) => {
    let next: TabKey | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      next = current === 'PROJECT' ? 'CERTIFICATE' : 'PROJECT';
    } else if (event.key === 'Home') {
      next = 'PROJECT';
    } else if (event.key === 'End') {
      next = 'CERTIFICATE';
    }

    if (!next) return;
    event.preventDefault();
    switchTab(next);
    if (next === 'PROJECT') {
      projectTabRef.current?.focus();
    } else {
      certTabRef.current?.focus();
    }
  };

  const loadGithubStats = useCallback(async () => {
    setStatus('loading');
    try {
      const response = await fetch('/api/github');
      if (!response.ok) {
        setStatus('error');
        return;
      }
      const result = await response.json();
      if (!result?.ok || !result?.data) {
        setStatus('error');
        return;
      }
      const payload = result.data as GitHubStatsPayload;
      setStats(payload);
      setStatus(payload.publicRepos === 0 && payload.recentRepos.length === 0 ? 'empty' : 'success');
    } catch {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    loadGithubStats();
  }, [loadGithubStats]);

  const modalTitle = selectedItem ? getLocalizedItemText(selectedItem, 'title', locale) : '';
  const modalRole = selectedItem ? getLocalizedItemText(selectedItem, 'role', locale) : '';
  const modalDesc = selectedItem ? getLocalizedItemText(selectedItem, 'desc', locale) : '';
  const modalImage = selectedItem ? selectedItem.imageUrl ?? selectedItem.thumbUrl : null;
  const modalIssuedDate = selectedItem ? formatIssuedDate(selectedItem.issuedDate, locale) : null;

  const counterText =
    visibleItems.length > 0
      ? `${String(activeCardIndex + 1).padStart(2, '0')} / ${String(visibleItems.length).padStart(2, '0')}`
      : '00 / 00';

  return (
    <section
      id="works"
      className="border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]"
    >
      {/* Pinned Horizontal Works Rail (NEVER apply data-gsap-reveal transform on this wrapper or ancestor) */}
      <div
        ref={pinRef}
        className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:flex lg:min-h-[calc(100dvh-76px)] lg:flex-col lg:justify-center lg:px-8 lg:py-8"
      >
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <h2 className="font-poster poster-slant text-[clamp(2.4rem,4.8vw,4rem)] leading-[0.92] uppercase text-[var(--text-primary)]">
              {locale === 'id' ? 'PROYEK & KODE' : 'WORKS & CODE'}
            </h2>
          </div>

          <a
            href={profile.contacts.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono-code inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-semibold uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
          >
            <GitHubIcon className="h-4 w-4 text-[var(--accent)]" />
            <span>{profile.contacts.githubHandle}</span>
          </a>
        </div>

        {/* Controls Bar: Tabs + Live Counter + Step Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="tablist"
            aria-label={
              locale === 'id'
                ? 'Filter Karya dan Sertifikat'
                : 'Filter Projects and Certificates'
            }
            className="inline-flex flex-wrap gap-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5"
          >
            <button
              ref={projectTabRef}
              id="tab-projects"
              type="button"
              role="tab"
              aria-selected={activeTab === 'PROJECT'}
              aria-controls="panel-works-items"
              tabIndex={activeTab === 'PROJECT' ? 0 : -1}
              onClick={() => switchTab('PROJECT')}
              onKeyDown={(e) => handleTabKeyDown(e, 'PROJECT')}
              className={`font-industrial inline-flex min-h-[44px] cursor-pointer items-center gap-2 px-4 text-xs font-bold tracking-wider uppercase transition-colors ${
                activeTab === 'PROJECT'
                  ? 'bg-[var(--accent-fill)] text-[var(--accent-contrast)]'
                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-primary)]'
              }`}
            >
              <span>{locale === 'id' ? 'Proyek' : 'Projects'}</span>
              <span className="font-mono-code tabular-nums text-[11px] opacity-85">
                {projects.length}
              </span>
            </button>

            <button
              ref={certTabRef}
              id="tab-certificates"
              type="button"
              role="tab"
              aria-selected={activeTab === 'CERTIFICATE'}
              aria-controls="panel-works-items"
              tabIndex={activeTab === 'CERTIFICATE' ? 0 : -1}
              onClick={() => switchTab('CERTIFICATE')}
              onKeyDown={(e) => handleTabKeyDown(e, 'CERTIFICATE')}
              className={`font-industrial inline-flex min-h-[44px] cursor-pointer items-center gap-2 px-4 text-xs font-bold tracking-wider uppercase transition-colors ${
                activeTab === 'CERTIFICATE'
                  ? 'bg-[var(--accent-fill)] text-[var(--accent-contrast)]'
                  : 'text-[var(--text-primary)] hover:bg-[var(--bg-primary)]'
              }`}
            >
              <span>{locale === 'id' ? 'Sertifikat' : 'Certificates'}</span>
              <span className="font-mono-code tabular-nums text-[11px] opacity-85">
                {certificates.length}
              </span>
            </button>
          </div>

          {visibleItems.length > 0 && (
            <div className="flex items-center gap-3">
              <span
                aria-live="polite"
                className="font-mono-code text-xs font-semibold tabular-nums text-[var(--text-primary)]"
              >
                {counterText}
              </span>

              <div
                aria-hidden="true"
                className="hidden h-[2px] w-28 overflow-hidden bg-[var(--border-subtle)] sm:block"
              >
                <div
                  className="h-full origin-left bg-[var(--accent)] transition-transform duration-150"
                  style={{
                    transform: `scaleX(${Math.max(
                      visibleItems.length > 0 ? 1 / visibleItems.length : 0,
                      railProgress,
                    )})`,
                  }}
                />
              </div>

              {visibleItems.length > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={locale === 'id' ? 'Kartu sebelumnya' : 'Previous card'}
                    disabled={activeCardIndex === 0}
                    onClick={() => stepRail(-1)}
                    className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    &lt;
                  </button>
                  <button
                    type="button"
                    aria-label={locale === 'id' ? 'Kartu berikutnya' : 'Next card'}
                    disabled={activeCardIndex >= visibleItems.length - 1}
                    onClick={() => stepRail(1)}
                    className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-surface)] text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    &gt;
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Horizontal Rail Viewport (next card visibly peeks for Zeigarnik pull) */}
        <div
          id="panel-works-items"
          role="tabpanel"
          aria-labelledby={activeTab === 'PROJECT' ? 'tab-projects' : 'tab-certificates'}
          className="mt-6"
        >
          {visibleItems.length === 0 ? (
            <div className="closure-frame flex flex-col items-start gap-4 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-industrial text-xl font-bold uppercase text-[var(--text-primary)]">
                  {activeTab === 'CERTIFICATE'
                    ? locale === 'id'
                      ? 'Belum ada sertifikat yang diterbitkan'
                      : 'No certificates published yet'
                    : locale === 'id'
                      ? 'Belum ada proyek yang diterbitkan'
                      : 'No projects published yet'}
                </h3>
                <p className="mt-1 max-w-xl text-sm text-[var(--text-muted)]">
                  {activeTab === 'CERTIFICATE'
                    ? locale === 'id'
                      ? 'Sertifikat akan muncul di sini setelah saya unggah.'
                      : 'Certificates will show up here once uploaded.'
                    : locale === 'id'
                      ? 'Daftar proyek akan muncul di sini setelah ditambahkan.'
                      : 'Projects will show up here once added.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const fallbackTab: TabKey = activeTab === 'CERTIFICATE' ? 'PROJECT' : 'CERTIFICATE';
                  switchTab(fallbackTab);
                  (fallbackTab === 'PROJECT' ? projectTabRef : certTabRef).current?.focus();
                }}
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center bg-[var(--accent-fill)] px-4 text-xs font-bold uppercase text-[var(--accent-contrast)]"
              >
                {activeTab === 'CERTIFICATE'
                  ? locale === 'id'
                    ? 'Lihat Proyek'
                    : 'View Projects'
                  : locale === 'id'
                    ? 'Lihat Sertifikat'
                    : 'View Certificates'}
              </button>
            </div>
          ) : (
            <div
              ref={viewportRef}
              onScroll={handleSnapScroll}
              className={`pr-6 ${
                isPinnedMode
                  ? 'overflow-hidden'
                  : 'overflow-x-auto snap-x snap-mandatory pb-3'
              }`}
            >
              <div
                ref={trackRef}
                className="flex items-stretch gap-5 will-change-transform lg:gap-6"
              >
                {visibleItems.map((item, idx) => {
                  const title = getLocalizedItemText(item, 'title', locale);
                  const role = getLocalizedItemText(item, 'role', locale);
                  const desc = getLocalizedItemText(item, 'desc', locale);
                  const coverSrc = item.imageUrl ?? item.thumbUrl;
                  const issuedDate = formatIssuedDate(item.issuedDate, locale);
                  const indexLabel = String(idx + 1).padStart(2, '0');

                  return (
                    <article
                      key={item.id}
                      onPointerMove={handleCardTiltMove}
                      onPointerLeave={handleCardTiltReset}
                      className={`closure-frame flex w-[84vw] shrink-0 flex-col justify-between border border-[var(--border-strong)] bg-[var(--bg-surface)] transition-[border-color,transform] duration-200 ease-out hover:border-[var(--accent)] sm:w-[68vw] lg:w-[540px] ${
                        isPinnedMode ? '' : 'snap-start'
                      }`}
                    >
                      <div>
                        {coverSrc && (
                          <div className="overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]">
                            <img
                              src={coverSrc}
                              alt={title}
                              loading="lazy"
                              decoding="async"
                              className="aspect-[16/9] w-full object-cover"
                            />
                          </div>
                        )}

                        <div className="p-5 sm:p-6">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono-code text-xs tabular-nums text-[var(--accent-ink)]">
                              {indexLabel}
                              {role ? ` // ${role}` : ''}
                            </span>

                            <div className="flex flex-wrap items-center gap-2">
                              {issuedDate && (
                                <span className="font-mono-code tabular-nums text-[11px] text-[var(--text-muted)]">
                                  {issuedDate}
                                </span>
                              )}
                              {item.isFeatured && item.type === 'PROJECT' && (
                                <span className="font-mono-code bg-[var(--accent-fill)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--accent-contrast)]">
                                  {locale === 'id' ? 'Unggulan' : 'Featured'}
                                </span>
                              )}
                            </div>
                          </div>

                          <h3 className="font-industrial mt-2 text-2xl font-bold uppercase text-[var(--text-primary)]">
                            {title}
                          </h3>

                          {desc && (
                            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--text-muted)]">
                              {desc}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-5 py-4 sm:px-6">
                        {item.techStack.length > 0 ? (
                          <ul className="flex flex-wrap gap-1.5">
                            {item.techStack.slice(0, 4).map((tech) => (
                              <li
                                key={tech}
                                className="font-mono-code border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-0.5 text-[11px] text-[var(--text-primary)]"
                              >
                                {tech}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="font-mono-code text-[11px] uppercase text-[var(--text-muted)]">
                            {item.type === 'CERTIFICATE'
                              ? locale === 'id'
                                ? 'Sertifikat'
                                : 'Certificate'
                              : locale === 'id'
                                ? 'Proyek'
                                : 'Project'}
                          </span>
                        )}

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              lastTriggerRef.current = e.currentTarget;
                              setSelectedItem(item);
                            }}
                            className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3.5 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
                          >
                            Detail
                          </button>
                          {item.liveUrl && (
                            <a
                              href={item.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[44px] items-center bg-[var(--accent-fill)] px-3.5 text-xs font-bold uppercase text-[var(--accent-contrast)] hover:opacity-90"
                            >
                              {item.type === 'CERTIFICATE'
                                ? locale === 'id'
                                  ? 'Verifikasi'
                                  : 'Verify'
                                : 'Live'}
                            </a>
                          )}
                          {item.repoUrl && (
                            <a
                              href={item.repoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[44px] items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3.5 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
                            >
                              <GitHubIcon className="h-3.5 w-3.5" />
                              <span>Repo</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <p className="font-mono-code mt-4 text-[11px] text-[var(--text-muted)]">
          {isPinnedMode
            ? locale === 'id'
              ? 'Gulir ke bawah untuk menggeser kartu secara horizontal.'
              : 'Scroll down to glide horizontally through the rail.'
            : locale === 'id'
              ? 'Geser ke samping atau tekan tombol < > untuk melihat kartu berikutnya.'
              : 'Swipe sideways or use < > to inspect the next card.'}
        </p>
      </div>

      {/* Live GitHub Stats kept strictly BELOW the pinned wrapper */}
      <div
        data-gsap-reveal
        className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8 lg:pb-20"
      >
        <div className="closure-frame border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <h3 className="font-industrial text-base font-bold uppercase text-[var(--text-primary)]">
              GitHub Live ({profile.contacts.githubHandle})
            </h3>
            <span className="font-mono-code text-xs text-[var(--text-muted)]">REST API</span>
          </div>

          {status === 'loading' && (
            <div
              role="status"
              aria-label={locale === 'id' ? 'Memuat data GitHub' : 'Loading GitHub stats'}
              className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12"
            >
              <div className="space-y-4 lg:col-span-5">
                <div className="grid grid-cols-2 gap-3">
                  <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3.5">
                    <div className="skeleton-block h-3 w-12" />
                    <div className="skeleton-block mt-2 h-9 w-16" />
                  </div>
                  <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3.5">
                    <div className="skeleton-block h-3 w-20" />
                    <div className="skeleton-block mt-2 h-9 w-14" />
                  </div>
                </div>
                <div className="space-y-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4">
                  {[0, 1, 2].map((k) => (
                    <div key={k} className="space-y-1.5">
                      <div className="flex justify-between">
                        <div className="skeleton-block h-3 w-24" />
                        <div className="skeleton-block h-3 w-8" />
                      </div>
                      <div className="skeleton-block h-1.5 w-full" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
                {[0, 1, 2, 3].map((k) => (
                  <div
                    key={k}
                    className="min-h-[104px] border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4"
                  >
                    <div className="flex justify-between gap-2">
                      <div className="skeleton-block h-4 w-32" />
                      <div className="skeleton-block h-4 w-12" />
                    </div>
                    <div className="skeleton-block mt-3 h-3 w-full" />
                    <div className="skeleton-block mt-1.5 h-3 w-3/4" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {status === 'error' && (
            <div role="alert" className="mt-4 space-y-3 border border-[var(--accent)] bg-[var(--bg-primary)] p-4">
              <p className="font-semibold text-sm text-[var(--text-primary)]">
                {locale === 'id'
                  ? 'Data GitHub sementara tidak bisa dimuat (kemungkinan batas kuota API atau koneksi terputus).'
                  : 'Could not load live GitHub stats right now (likely an API rate limit or offline connection).'}
              </p>
              <ol className="list-decimal space-y-1 pl-5 text-xs leading-relaxed text-[var(--text-muted)]">
                <li>
                  {locale === 'id'
                    ? 'Tekan "Coba Lagi" setelah beberapa detik.'
                    : 'Click "Retry" in a few seconds.'}
                </li>
                <li>
                  {locale === 'id'
                    ? 'Atau buka profil GitHub langsung untuk melihat repositori terbaru.'
                    : 'Or open the GitHub profile directly to inspect the latest repositories.'}
                </li>
              </ol>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={loadGithubStats}
                  className="inline-flex min-h-[44px] cursor-pointer items-center bg-[var(--accent-fill)] px-4 text-xs font-bold uppercase text-[var(--accent-contrast)] hover:opacity-90"
                >
                  {locale === 'id' ? 'Coba Lagi' : 'Retry'}
                </button>
                <a
                  href={profile.contacts.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  <GitHubIcon className="h-3.5 w-3.5" />
                  <span>{locale === 'id' ? 'Buka GitHub' : 'Open GitHub'}</span>
                </a>
              </div>
            </div>
          )}

          {status === 'empty' && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-5">
              <div>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {locale === 'id'
                    ? 'Belum ada repositori publik yang ditampilkan.'
                    : 'No public repositories returned right now.'}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {locale === 'id'
                    ? 'Anda tetap dapat memeriksa profil GitHub atau menekan Muat Ulang.'
                    : 'Refresh the feed or visit the GitHub profile directly.'}
                </p>
              </div>
              <button
                type="button"
                onClick={loadGithubStats}
                className="inline-flex min-h-[44px] cursor-pointer items-center bg-[var(--accent-fill)] px-4 text-xs font-bold uppercase text-[var(--accent-contrast)]"
              >
                {locale === 'id' ? 'Muat Ulang' : 'Refresh'}
              </button>
            </div>
          )}

          {status === 'success' && stats && (
            <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <dl className="grid grid-cols-2 gap-3">
                  <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3.5">
                    <dt className="font-mono-code text-[11px] text-[var(--text-muted)]">REPOS</dt>
                    <dd className="font-poster mt-0.5 tabular-nums text-4xl text-[var(--text-primary)]">
                      {stats.publicRepos}
                    </dd>
                  </div>
                  <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3.5">
                    <dt className="font-mono-code text-[11px] text-[var(--text-muted)]">
                      FOLLOWERS
                    </dt>
                    <dd className="font-poster mt-0.5 tabular-nums text-4xl text-[var(--text-primary)]">
                      {stats.followers}
                    </dd>
                  </div>
                </dl>

                {stats.topLanguages.length > 0 && (
                  <ul className="space-y-2.5 border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4">
                    {stats.topLanguages.map((lang) => (
                      <li key={lang.name}>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {lang.name}
                          </span>
                          <span className="font-mono-code tabular-nums text-[var(--text-muted)]">
                            {lang.percentage}%
                          </span>
                        </div>
                        <div className="mt-1 h-1.5 w-full bg-[var(--bg-surface)]">
                          <div
                            className="h-full bg-[var(--accent-fill)]"
                            style={{ width: `${Math.max(lang.percentage, 6)}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
                {stats.recentRepos.map((repo) => (
                  <a
                    key={repo.id}
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[104px] flex-col justify-between border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-4 transition-colors hover:border-[var(--accent)]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono-code text-sm font-semibold break-all text-[var(--text-primary)]">
                        {repo.name}
                      </span>
                      {repo.language && (
                        <span className="font-mono-code shrink-0 border border-[var(--border-strong)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                          {repo.language}
                        </span>
                      )}
                    </div>
                    {repo.description && (
                      <p className="mt-2 line-clamp-2 text-xs text-[var(--text-muted)]">
                        {repo.description}
                      </p>
                    )}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeModal}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={modalTitle}
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="closure-frame closure-frame-accent max-h-[90dvh] w-full max-w-2xl overflow-y-auto border border-[var(--border-strong)] bg-[var(--bg-primary)] p-6"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <h4 className="font-industrial text-2xl font-bold uppercase text-[var(--text-primary)]">
                    {modalTitle}
                  </h4>
                  {(modalRole || modalIssuedDate) && (
                    <p className="font-mono-code mt-1 text-xs text-[var(--accent-ink)]">
                      {[modalRole, modalIssuedDate].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  className="font-mono-code inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  ESC
                </button>
              </div>

              {modalImage && (
                <div className="mt-4 overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                  <img
                    src={modalImage}
                    alt={modalTitle}
                    decoding="async"
                    className="max-h-[50dvh] w-full object-contain"
                  />
                </div>
              )}

              {modalDesc && (
                <p className="mt-4 text-sm leading-relaxed text-[var(--text-primary)]">
                  {modalDesc}
                </p>
              )}

              {selectedItem.techStack.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2">
                  {selectedItem.techStack.map((tech) => (
                    <li
                      key={tech}
                      className="font-mono-code border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
                    >
                      {tech}
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
                {selectedItem.liveUrl && (
                  <a
                    href={selectedItem.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center bg-[var(--accent-fill)] px-4 text-xs font-bold uppercase text-[var(--accent-contrast)] hover:opacity-90"
                  >
                    {selectedItem.type === 'CERTIFICATE'
                      ? locale === 'id'
                        ? 'Verifikasi Sertifikat'
                        : 'Verify Certificate'
                      : locale === 'id'
                        ? 'Buka Live'
                        : 'Live Demo'}
                  </a>
                )}
                {selectedItem.repoUrl && (
                  <a
                    href={selectedItem.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
                  >
                    <GitHubIcon className="h-4 w-4" />
                    <span>GitHub</span>
                  </a>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
