import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { ProfileData, ProjectEntry } from '../data/portfolio';
import { usePreferences } from '../lib/preferences';
import type { GitHubStatsPayload } from '../pages/api/github';
import { GitHubIcon } from './SocialIcons';

interface WorksAndGithubSceneProps {
  profile: ProfileData;
  projects: ProjectEntry[];
}

type FetchStatus = 'loading' | 'success' | 'error' | 'empty';

export default function WorksAndGithubScene({ profile, projects }: WorksAndGithubSceneProps) {
  const { locale } = usePreferences();
  const [status, setStatus] = useState<FetchStatus>('loading');
  const [stats, setStats] = useState<GitHubStatsPayload | null>(null);
  const [selectedProject, setSelectedProject] = useState<ProjectEntry | null>(null);

  useEffect(() => {
    if (!selectedProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProject(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedProject]);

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

        {/* Dynamic Projects from Neon CMS */}
        <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2">
          {projects.map((project, idx) => (
            <article
              key={project.slug}
              className={`tactile-lift flex flex-col justify-between border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 hover:border-[var(--accent)] ${
                projects.length === 1 ? 'md:col-span-2' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-xs text-[var(--accent)]">
                    0{idx + 1} // {project.role[locale]}
                  </span>
                  {project.isPlaceholder && (
                    <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                      /admin
                    </span>
                  )}
                </div>
                <h3 className="font-industrial mt-2 text-2xl font-bold uppercase text-[var(--text-primary)]">
                  {project.title[locale]}
                </h3>
                <p className="mt-2 text-sm text-[var(--text-muted)]">{project.summary[locale]}</p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <ul className="flex flex-wrap gap-1.5">
                  {project.stack.map((tech) => (
                    <li
                      key={tech}
                      className="font-mono-code border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-0.5 text-[11px] text-[var(--text-primary)]"
                    >
                      {tech}
                    </li>
                  ))}
                </ul>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedProject(project)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3.5 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
                  >
                    Detail
                  </button>
                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-3.5 text-xs font-bold uppercase text-[var(--accent-contrast)]"
                    >
                      Demo
                    </a>
                  )}
                  {project.repoUrl && (
                    <a
                      href={project.repoUrl}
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
          ))}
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
                    <dd className="font-poster mt-0.5 text-4xl text-[var(--text-primary)]">
                      {stats.publicRepos}
                    </dd>
                  </div>
                  <div className="border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-3.5">
                    <dt className="font-mono-code text-[11px] text-[var(--text-muted)]">
                      FOLLOWERS
                    </dt>
                    <dd className="font-poster mt-0.5 text-4xl text-[var(--text-primary)]">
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
                          <span className="font-mono-code text-[var(--text-muted)]">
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
        {selectedProject && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedProject(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={selectedProject.title[locale]}
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl border border-[var(--border-strong)] bg-[var(--bg-primary)] p-6"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <p className="font-mono-code text-xs text-[var(--accent)]">
                    {selectedProject.role[locale]}
                  </p>
                  <h4 className="font-industrial mt-1 text-2xl font-bold uppercase text-[var(--text-primary)]">
                    {selectedProject.title[locale]}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  className="font-mono-code inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-bold uppercase"
                >
                  ESC
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[var(--text-primary)]">
                {selectedProject.summary[locale]}
              </p>

              <ul className="mt-4 flex flex-wrap gap-2">
                {selectedProject.stack.map((tech) => (
                  <li
                    key={tech}
                    className="font-mono-code border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
                  >
                    {tech}
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
                {selectedProject.liveUrl && (
                  <a
                    href={selectedProject.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-4 text-xs font-bold uppercase text-[var(--accent-contrast)]"
                  >
                    Live Demo
                  </a>
                )}
                {selectedProject.repoUrl && (
                  <a
                    href={selectedProject.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-bold uppercase text-[var(--text-primary)]"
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
