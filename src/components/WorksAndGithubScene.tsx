import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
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

export default function WorksAndGithubScene({ profile, items }: WorksAndGithubSceneProps) {
  const { locale } = usePreferences();
  const [status, setStatus] = useState<FetchStatus>('loading');
  const [stats, setStats] = useState<GitHubStatsPayload | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('PROJECT');
  const [selectedItem, setSelectedItem] = useState<PortfolioItemRecord | null>(null);

  const projectTabRef = useRef<HTMLButtonElement | null>(null);
  const certTabRef = useRef<HTMLButtonElement | null>(null);
  const lastTriggerRef = useRef<HTMLButtonElement | null>(null);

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
    setActiveTab(next);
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

  return (
    <section
      id="works"
      data-gsap-reveal
      className="border-b border-[var(--border-subtle)] py-12 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <p className="font-mono-code text-xs text-[var(--text-muted)]">
            03 // {locale === 'id' ? 'KARYA & GITHUB' : 'WORKS & GITHUB'}
          </p>
          <div data-gsap-rule className="mt-2 h-px w-full bg-[var(--border-subtle)]" />
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-poster poster-slant text-[clamp(2.4rem,4.8vw,4rem)] leading-[0.92] uppercase text-[var(--text-primary)]">
            {locale === 'id' ? 'PROYEK & KODE' : 'WORKS & CODE'}
          </h2>
          <a
            href={profile.contacts.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-mono-code inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-semibold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <GitHubIcon className="h-4 w-4 text-[var(--accent)]" />
            <span>{profile.contacts.githubHandle}</span>
          </a>
        </div>

        {/* Accessible Projects / Certificates Filter Tabs */}
        <div
          role="tablist"
          aria-label={locale === 'id' ? 'Filter Karya dan Sertifikat' : 'Filter Projects and Certificates'}
          className="mt-7 inline-flex flex-wrap gap-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-1.5"
        >
          <button
            ref={projectTabRef}
            id="tab-projects"
            type="button"
            role="tab"
            aria-selected={activeTab === 'PROJECT'}
            aria-controls="panel-works-items"
            tabIndex={activeTab === 'PROJECT' ? 0 : -1}
            onClick={() => setActiveTab('PROJECT')}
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
            onClick={() => setActiveTab('CERTIFICATE')}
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

        {/* Unified Portfolio Items Panel */}
        <div
          id="panel-works-items"
          role="tabpanel"
          aria-labelledby={activeTab === 'PROJECT' ? 'tab-projects' : 'tab-certificates'}
          className="mt-6"
        >
          {visibleItems.length === 0 ? (
            <div className="flex flex-col items-start gap-4 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-8 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <span
                  aria-hidden="true"
                  className="inline-flex h-12 w-12 shrink-0 items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-primary)] text-[var(--accent)]"
                >
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="square"
                  >
                    <rect x="4" y="3" width="16" height="14" />
                    <path d="M8 8h8M8 12h5" />
                    <path d="M9 17v4l3-2 3 2v-4" />
                  </svg>
                </span>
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
                        : 'Certificates will show up here once I upload them.'
                      : locale === 'id'
                        ? 'Daftar proyek akan muncul di sini setelah ditambahkan.'
                        : 'Projects will show up here once added.'}
                  </p>
                </div>
              </div>

              {activeTab === 'CERTIFICATE' && projects.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('PROJECT');
                    projectTabRef.current?.focus();
                  }}
                  className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center border border-[var(--border-strong)] bg-[var(--bg-primary)] px-4 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  {locale === 'id' ? 'Lihat Proyek' : 'View Projects'}
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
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
                    className={`tactile-lift flex flex-col justify-between border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent)] ${
                      visibleItems.length === 1 ? 'md:col-span-2' : ''
                    }`}
                  >
                    <div>
                      {coverSrc && (
                        <div className="overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]">
                          <img
                            src={coverSrc}
                            alt={title}
                            loading="lazy"
                            className="aspect-[16/10] w-full object-cover"
                          />
                        </div>
                      )}

                      <div className="p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono-code text-xs text-[var(--accent)]">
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
                              <span className="font-mono-code border border-[var(--accent)] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--accent)]">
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

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-6 py-4">
                      {item.techStack.length > 0 ? (
                        <ul className="flex flex-wrap gap-1.5">
                          {item.techStack.map((tech) => (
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
                            className="inline-flex min-h-[44px] items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-3.5 text-xs font-bold uppercase text-[var(--accent-contrast)]"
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
          )}
        </div>

        {/* Live GitHub Stats */}
        <div className="mt-8 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <h3 className="font-industrial text-base font-bold uppercase text-[var(--text-primary)]">
              GitHub Live ({profile.contacts.githubHandle})
            </h3>
            <span className="font-mono-code text-xs text-[var(--text-muted)]">REST API</span>
          </div>

          {status === 'loading' && (
            <div role="status" className="mt-4 py-3">
              <p className="font-mono-code text-xs text-[var(--text-muted)]">Loading GitHub...</p>
            </div>
          )}

          {status === 'error' && (
            <div role="alert" className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-[var(--text-primary)]">
                {locale === 'id' ? 'Gagal memuat data GitHub.' : 'Could not fetch GitHub data.'}
              </p>
              <button
                type="button"
                onClick={loadGithubStats}
                className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-4 text-xs font-bold uppercase text-[var(--accent-contrast)]"
              >
                {locale === 'id' ? 'Coba Lagi' : 'Retry'}
              </button>
            </div>
          )}

          {status === 'empty' && (
            <p className="mt-4 text-sm text-[var(--text-muted)]">No public repositories.</p>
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
              className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto border border-[var(--border-strong)] bg-[var(--bg-primary)] p-6"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <h4 className="font-industrial text-2xl font-bold uppercase text-[var(--text-primary)]">
                    {modalTitle}
                  </h4>
                  {(modalRole || modalIssuedDate) && (
                    <p className="font-mono-code mt-1 text-xs text-[var(--accent)]">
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
                    className="inline-flex min-h-[44px] items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-4 text-xs font-bold uppercase text-[var(--accent-contrast)]"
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
