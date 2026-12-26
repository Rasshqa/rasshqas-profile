import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { BookWork, TrackRecordItem } from '../data/portfolio';
import { usePreferences } from '../lib/preferences';
import { ProofDocIcon } from './SocialIcons';

const DossierBooks3D = lazy(() => import('./DossierBooks3D'));

type FilterCategory = 'all' | TrackRecordItem['category'];

interface DossierSceneProps {
  books: BookWork[];
  records: TrackRecordItem[];
  availableCovers?: Record<string, boolean>;
}

export default function DossierScene({
  books,
  records,
  availableCovers = {},
}: DossierSceneProps) {
  const { locale } = usePreferences();
  const [activeFilter, setActiveFilter] = useState<FilterCategory>('all');
  const [selectedDoc, setSelectedDoc] = useState<TrackRecordItem | null>(null);
  const [selectedBookIdx, setSelectedBookIdx] = useState(0);
  const [shouldLoadBooks3D, setShouldLoadBooks3D] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const shelfLayerRef = useRef<HTMLDivElement | null>(null);
  const gridLayerRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef(0.5);

  const activeBook = books[selectedBookIdx] ?? books[0] ?? null;

  useEffect(() => {
    const node = sectionRef.current;
    if (!node || shouldLoadBooks3D) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoadBooks3D(true);
          observer.disconnect();
        }
      },
      { rootMargin: '260px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoadBooks3D]);

  useEffect(() => {
    const prefersReduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const onScroll = () => {
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const span = Math.max(1, window.innerHeight + rect.height);
      const p = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / span));
      scrollProgressRef.current = p;

      if (!prefersReduced && window.innerWidth >= 1024) {
        const centered = (p - 0.5) * 2;
        if (shelfLayerRef.current) {
          shelfLayerRef.current.style.transform = `translate3d(0, ${(-centered * 16).toFixed(1)}px, 0)`;
        }
        if (gridLayerRef.current) {
          gridLayerRef.current.style.transform = `translate3d(0, ${(centered * 14).toFixed(1)}px, 0)`;
        }
      } else {
        if (shelfLayerRef.current) shelfLayerRef.current.style.transform = '';
        if (gridLayerRef.current) gridLayerRef.current.style.transform = '';
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!selectedDoc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedDoc(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDoc]);

  const countByCat = (cat: FilterCategory) =>
    cat === 'all' ? records.length : records.filter((r) => r.category === cat).length;

  const filters: Array<{ id: FilterCategory; label: string }> =
    locale === 'id'
      ? [
          { id: 'all', label: 'Semua' },
          { id: 'leadership', label: 'Kepemimpinan' },
          { id: 'debate', label: 'Debat' },
          { id: 'academic', label: 'Akademik' },
          { id: 'speaking', label: 'MC' },
        ]
      : [
          { id: 'all', label: 'All' },
          { id: 'leadership', label: 'Leadership' },
          { id: 'debate', label: 'Debate' },
          { id: 'academic', label: 'Academic' },
          { id: 'speaking', label: 'MC' },
        ];

  const filteredRecords =
    activeFilter === 'all'
      ? records
      : records.filter((item) => item.category === activeFilter);

  return (
    <section
      ref={sectionRef}
      id="dossier"
      data-gsap-reveal
      className="border-b border-[var(--border-subtle)] py-12 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <div data-gsap-rule className="h-px w-full bg-[var(--border-subtle)]" />
        </div>

        <h2 className="font-poster poster-slant text-[clamp(2.4rem,4.8vw,4rem)] leading-[0.92] uppercase text-[var(--text-primary)]">
          {locale === 'id' ? 'BUKU & PRESTASI' : 'BOOKS & RECORD'}
        </h2>

        {/* Interactive 3D Physical A5 Books Shelf + Active Synopsis */}
        {books.length > 0 && (
          <div
            ref={shelfLayerRef}
            className="mt-8 grid grid-cols-1 gap-6 will-change-transform lg:grid-cols-12"
          >
            <div className="lg:col-span-7">
              {shouldLoadBooks3D ? (
                <Suspense
                  fallback={
                    <div className="h-[320px] w-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:h-[360px]" />
                  }
                >
                  <DossierBooks3D
                    books={books}
                    selectedIndex={selectedBookIdx}
                    onSelectIndex={setSelectedBookIdx}
                    scrollProgressRef={scrollProgressRef}
                    availableCovers={availableCovers}
                  />
                </Suspense>
              ) : (
                <div className="h-[320px] w-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:h-[360px]" />
              )}
              <p className="font-mono-code mt-2 text-[11px] text-[var(--text-muted)]">
                {locale === 'id'
                  ? 'Klik buku A5 3D untuk memiringkan dan membuka sampulnya.'
                  : 'Click a 3D A5 book to inspect and swing its cover open.'}
              </p>
            </div>

            {activeBook && (
              <div className="closure-frame flex flex-col justify-between border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 lg:col-span-5">
                <div>
                  <div className="flex flex-wrap gap-2">
                    {books.map((book, idx) => {
                      const active = idx === selectedBookIdx;
                      return (
                        <button
                          key={`${book.title}-${book.year}`}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setSelectedBookIdx(idx)}
                          className={`font-mono-code min-h-[40px] cursor-pointer border px-3 text-xs font-semibold tabular-nums transition-colors ${
                            active
                              ? 'border-[var(--accent-fill)] bg-[var(--accent-fill)] text-[var(--accent-contrast)]'
                              : 'border-[var(--border-strong)] bg-[var(--bg-primary)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                          }`}
                        >
                          0{idx + 1} · {book.year}
                        </button>
                      );
                    })}
                  </div>

                  <p className="font-mono-code mt-5 text-xs text-[var(--accent-ink)]">
                    {activeBook.year} // SABUKU
                  </p>
                  <h3 className="font-industrial mt-1.5 text-3xl font-bold uppercase text-[var(--text-primary)]">
                    {activeBook.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
                    {activeBook.synopsis[locale]}
                  </p>
                </div>

                <p className="font-mono-code mt-6 border-t border-[var(--border-subtle)] pt-3 text-[11px] text-[var(--text-muted)]">
                  {activeBook.program} · ISO A5 (148 x 210 mm)
                </p>
              </div>
            )}
          </div>
        )}

        {/* Categorized Achievements with Documentation Viewer */}
        <div ref={gridLayerRef} className="mt-14 will-change-transform">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-industrial text-lg font-bold uppercase text-[var(--text-primary)]">
              {locale === 'id' ? 'Prestasi & Dokumentasi' : 'Honors & Documentation'}
            </h3>

            <div role="group" aria-label="Filter Record" className="flex flex-wrap gap-2">
              {filters.map((filter) => {
                const isSelected = activeFilter === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setActiveFilter(filter.id)}
                    className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 border px-3.5 text-xs font-bold uppercase transition-colors ${
                      isSelected
                        ? 'border-[var(--accent-fill)] bg-[var(--accent-fill)] text-[var(--accent-contrast)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <span>{filter.label}</span>
                    <span className="font-mono-code tabular-nums text-[10px] opacity-80">
                      ({countByCat(filter.id)})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="closure-frame mt-5 flex flex-wrap items-center justify-between gap-4 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6">
              <div>
                <p className="font-industrial text-base font-bold uppercase text-[var(--text-primary)]">
                  {locale === 'id'
                    ? 'Tidak ada catatan di kategori ini.'
                    : 'No entries match this category.'}
                </p>
                <p className="mt-1 text-sm text-[var(--text-muted)]">
                  {locale === 'id'
                    ? 'Reset filter untuk kembali melihat seluruh prestasi.'
                    : 'Reset the filter to view every recorded milestone.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveFilter('all')}
                className="inline-flex min-h-[44px] cursor-pointer items-center bg-[var(--accent-fill)] px-4 text-xs font-bold uppercase text-[var(--accent-contrast)] hover:opacity-90"
              >
                {locale === 'id' ? 'Reset ke Semua' : 'Reset Filter to All'}
              </button>
            </div>
          ) : (
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {filteredRecords.map((item) => {
                  const hasDoc = Boolean(item.docImageUrl || item.docLinkUrl);
                  return (
                    <motion.article
                      key={`${item.year}-${item.title.id}`}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.97 }}
                      transition={{ duration: 0.2 }}
                      className="closure-frame tactile-lift flex flex-col justify-between border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent)]"
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedDoc(item)}
                        className="group relative block aspect-[16/10] w-full cursor-pointer overflow-hidden border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] text-left"
                      >
                        {item.docImageUrl ? (
                          <img
                            src={item.docImageUrl}
                            alt={item.title[locale]}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center">
                            <ProofDocIcon className="h-6 w-6 text-[var(--text-muted)] transition-colors group-hover:text-[var(--accent)]" />
                            <span className="font-mono-code mt-2 text-[10px] uppercase text-[var(--text-muted)]">
                              {locale === 'id' ? 'Slot Dokumentasi' : 'Proof Frame'}
                            </span>
                          </div>
                        )}
                        <span className="font-mono-code absolute top-2.5 left-2.5 bg-[var(--accent-fill)] px-2 py-0.5 text-[10px] font-bold tabular-nums text-[var(--accent-contrast)]">
                          {item.year}
                        </span>
                      </button>

                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <p className="font-mono-code text-[11px] text-[var(--text-muted)]">
                            {item.organization[locale]}
                          </p>
                          <h4 className="mt-1 text-sm font-bold leading-snug text-[var(--text-primary)]">
                            {item.title[locale]}
                          </h4>
                        </div>

                        <div className="mt-4 pt-2">
                          <button
                            type="button"
                            onClick={() => setSelectedDoc(item)}
                            className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 text-[11px] font-bold uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent-ink)]"
                          >
                            <ProofDocIcon className="h-3.5 w-3.5" />
                            <span>
                              {hasDoc
                                ? locale === 'id'
                                  ? 'Lihat Dokumentasi'
                                  : 'View Proof'
                                : locale === 'id'
                                  ? 'Buka Arsip'
                                  : 'Open Archive'}
                            </span>
                          </button>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>

      {/* Accessible Documentation Lightbox Modal */}
      <AnimatePresence>
        {selectedDoc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedDoc(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={selectedDoc.title[locale]}
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={(e) => e.stopPropagation()}
              className="closure-frame closure-frame-accent max-h-[90dvh] w-full max-w-2xl overflow-y-auto border border-[var(--border-strong)] bg-[var(--bg-primary)] p-5 sm:p-6"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <p className="font-mono-code text-xs text-[var(--accent-ink)]">
                    {selectedDoc.year} // {selectedDoc.organization[locale]}
                  </p>
                  <h4 className="font-industrial mt-1 text-xl font-bold uppercase text-[var(--text-primary)]">
                    {selectedDoc.title[locale]}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedDoc(null)}
                  className="font-mono-code inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
                >
                  ESC
                </button>
              </div>

              <div className="mt-5">
                {selectedDoc.docImageUrl ? (
                  <div className="overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-surface)]">
                    <img
                      src={selectedDoc.docImageUrl}
                      alt={selectedDoc.title[locale]}
                      decoding="async"
                      className="max-h-[420px] w-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="flex min-h-[220px] flex-col items-center justify-center border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 text-center">
                    <ProofDocIcon className="h-8 w-8 text-[var(--text-muted)]" />
                    <p className="font-mono-code mt-3 text-xs font-semibold text-[var(--text-primary)]">
                      {locale === 'id' ? 'Belum ada foto dokumentasi' : 'No photo attached yet'}
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      {locale === 'id'
                        ? 'Foto kegiatan atau sertifikat belum ditambahkan untuk catatan ini.'
                        : 'An event photo or certificate scan has not been added for this entry yet.'}
                    </p>
                  </div>
                )}

                {selectedDoc.docCaption?.[locale] && (
                  <p className="mt-3 text-sm text-[var(--text-muted)]">
                    {selectedDoc.docCaption[locale]}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  {selectedDoc.docLinkUrl ? (
                    <a
                      href={selectedDoc.docLinkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center bg-[var(--accent-fill)] px-4 text-xs font-bold uppercase text-[var(--accent-contrast)] hover:opacity-90"
                    >
                      {locale === 'id' ? 'Buka Tautan Bukti' : 'Open Proof Link'}
                    </a>
                  ) : (
                    <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                      Admin Studio
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedDoc(null)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-bold uppercase text-[var(--text-primary)]"
                  >
                    {locale === 'id' ? 'Tutup' : 'Close'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
