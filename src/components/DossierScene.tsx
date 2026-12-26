import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { BookWork, TrackRecordItem } from '../data/portfolio';
import { usePreferences } from '../lib/preferences';
import { ProofDocIcon } from './SocialIcons';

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
      id="dossier"
      data-gsap-reveal
      className="border-b border-[var(--border-subtle)] py-12 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <p className="font-mono-code text-xs text-[var(--text-muted)]">
            05 // {locale === 'id' ? 'BUKU & REKAM JEJAK' : 'BOOKS & RECORD'}
          </p>
          <div data-gsap-rule className="mt-2 h-px w-full bg-[var(--border-subtle)]" />
        </div>

        <h2 className="font-poster poster-slant text-[clamp(2.4rem,4.8vw,4rem)] leading-[0.92] uppercase text-[var(--text-primary)]">
          {locale === 'id' ? 'BUKU & PRESTASI' : 'BOOKS & RECORD'}
        </h2>

        {/* Books with exact ISO A5 (148 x 210) cover frames */}
        <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {books.map((book, idx) => {
            const coverSrc = book.coverUrl;
            const hasCover = Boolean(
              coverSrc && (availableCovers[book.title] || coverSrc.startsWith('http'))
            );

            return (
              <article
                key={`${book.title}-${book.year}`}
                className="grid grid-cols-1 gap-5 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:grid-cols-12"
              >
                <div className="sm:col-span-5">
                  <div className="mx-auto aspect-[148/210] w-full max-w-[190px] overflow-hidden border border-[var(--border-strong)] bg-[var(--bg-primary)] sm:max-w-none">
                    {hasCover && coverSrc ? (
                      <img
                        src={coverSrc}
                        alt={`${book.title} (${book.year})`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col justify-between p-4">
                        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2">
                          <span className="font-mono-code text-[10px] text-[var(--accent)]">
                            0{idx + 1}
                          </span>
                          <span className="font-mono-code text-[10px] text-[var(--text-muted)]">
                            {book.year}
                          </span>
                        </div>
                        <div className="my-auto">
                          <p className="font-industrial text-xl font-bold uppercase text-[var(--text-primary)]">
                            {book.title}
                          </p>
                          <p className="font-mono-code mt-2 text-[10px] text-[var(--accent)]">
                            [A5 COVER]
                          </p>
                        </div>
                        <p className="font-mono-code border-t border-[var(--border-subtle)] pt-2 text-[10px] text-[var(--text-muted)]">
                          148 x 210 mm
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex flex-col justify-between sm:col-span-7">
                  <div>
                    <span className="font-mono-code text-xs font-semibold text-[var(--accent)]">
                      {book.year} // SABUKU
                    </span>
                    <h3 className="font-industrial mt-2 text-2xl font-bold uppercase text-[var(--text-primary)]">
                      {book.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-muted)]">
                      {book.synopsis[locale]}
                    </p>
                  </div>
                  <p className="font-mono-code mt-4 border-t border-[var(--border-subtle)] pt-2.5 text-[11px] text-[var(--text-muted)]">
                    {book.program}
                  </p>
                </div>
              </article>
            );
          })}
        </div>

        {/* Categorized Achievements with Documentation Viewer */}
        <div className="mt-12">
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
                    <span className="font-mono-code text-[10px] opacity-80">
                      ({countByCat(filter.id)})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {filteredRecords.length === 0 ? (
            <p className="mt-5 border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-sm text-[var(--text-muted)]">
              {locale === 'id'
                ? 'Belum ada catatan pada kategori ini.'
                : 'No entries in this category.'}
            </p>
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
                      className="tactile-lift flex flex-col justify-between border border-[var(--border-strong)] bg-[var(--bg-surface)] hover:border-[var(--accent)]"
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
                        <span className="font-mono-code absolute top-2.5 left-2.5 border border-[var(--border-strong)] bg-[var(--bg-primary)]/90 px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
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
                            className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 text-[11px] font-bold uppercase text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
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
              className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto border border-[var(--border-strong)] bg-[var(--bg-primary)] p-5 sm:p-6"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-3">
                <div>
                  <p className="font-mono-code text-xs text-[var(--accent)]">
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
                      className="inline-flex min-h-[44px] items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-4 text-xs font-bold uppercase text-[var(--accent-contrast)]"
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
