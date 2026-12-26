import { useEffect, useMemo, useRef, useState } from 'react';
import {
  LuChevronLeft,
  LuChevronRight,
  LuGraduationCap,
  LuMessageSquare,
  LuMic,
  LuStar,
  LuX,
} from 'react-icons/lu';
import type {
  BookWork,
  PortfolioItemRecord,
  TrackRecordItem,
  UnifiedSkillRecord,
} from '../../../data/portfolio';
import { STATIONS_BY_ID, type ItemFilter, type StationId } from '../../../lib/lab/constants';
import { useLabStore } from '../../../lib/lab/store';
import { usePreferences } from '../../../lib/preferences';
import { TechSkillIcon } from '../../../lib/tech-icons';
import type { LabWorldData } from '../LabExperience';
import DetailModal from './DetailModal';
import { getSpiralAngleStep } from './PosterTexture';
import { getFeaturedProjects, useSpiralDataStore } from './spiralData';

export interface SuperlabOverlaysProps {
  activeStation: StationId | null;
  onClose: () => void;
  data?: LabWorldData;
}

const L1_OVERLAY_STATIONS = new Set<StationId>([
  'reactor',
  'periodic',
  'desk',
  'terminal',
]);

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ');
  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement,
  );
}

const SUPERLAB_ACCENT = {
  border: 'border-[#38BDF8]',
  badge: 'bg-[#38BDF8] text-[#081116]',
  text: 'text-[#38BDF8]',
} as const;

function RecordCategoryIcon({ category }: { category: TrackRecordItem['category'] }) {
  switch (category) {
    case 'leadership':
      return <LuStar size={16} aria-hidden="true" />;
    case 'debate':
      return <LuMessageSquare size={16} aria-hidden="true" />;
    case 'speaking':
      return <LuMic size={16} aria-hidden="true" />;
    default:
      return <LuGraduationCap size={16} aria-hidden="true" />;
  }
}

interface StationModalShellProps {
  label: string;
  onClose: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
  paused?: boolean;
}

function StationModalShell({
  label,
  onClose,
  maxWidthClass = 'max-w-4xl',
  children,
  paused = false,
}: StationModalShellProps) {
  const { locale } = usePreferences();
  const isId = locale === 'id';
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const prev = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeBtnRef.current?.focus();
    return () => {
      if (prev && typeof prev.focus === 'function') prev.focus();
    };
  }, []);

  useEffect(() => {
    if (paused) return;

    const handleTab = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusables = getFocusableElements(dialogRef.current);
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (event.shiftKey) {
        if (active === first || !dialogRef.current.contains(active)) {
          event.preventDefault();
          last.focus();
        }
      } else if (active === last || !dialogRef.current.contains(active)) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener('keydown', handleTab);
    return () => {
      window.removeEventListener('keydown', handleTab);
    };
  }, [paused]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#06090B]/74 p-4 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={`closure-frame closure-frame-cyan flex max-h-[88dvh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-xl border border-[#445861] bg-[#0F1518] text-[#EEF3F5] shadow-[0_24px_70px_rgba(0,0,0,0.65)]`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#2B3A42] bg-[#131C20] px-5 py-3.5 sm:px-6">
          <h2 className="font-industrial text-xl font-bold tracking-tight text-[#EEF3F5] sm:text-2xl">
            {label}
          </h2>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label={isId ? 'Tutup (Esc)' : 'Close (Esc)'}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full border border-[#445861] bg-[#192429] px-4 text-xs font-semibold text-[#EEF3F5] transition-colors hover:border-[#38BDF8] hover:text-[#38BDF8]"
          >
            <LuX size={16} aria-hidden="true" />
            <span className="hidden sm:inline">{isId ? 'Tutup' : 'Close'}</span>
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-6">{children}</div>
      </div>
    </div>
  );
}

function ReactorFocusHud({
  onClose,
}: {
  onClose: () => void;
}) {
  const { locale } = usePreferences();
  const isId = locale === 'id';

  const spiralFilter = useLabStore((s) => s.spiralFilter);
  const spiralPage = useLabStore((s) => s.spiralPage);
  const spiralAngle = useLabStore((s) => s.spiralAngle);
  const setSpiralFilter = useLabStore((s) => s.setSpiralFilter);
  const setSpiralPage = useLabStore((s) => s.setSpiralPage);
  const setSpiralAngle = useLabStore((s) => s.setSpiralAngle);
  const setSelectedItemId = useLabStore((s) => s.setSelectedItemId);

  const items = useSpiralDataStore((s) => s.items);
  const total = useSpiralDataStore((s) => s.total);
  const totalPages = useSpiralDataStore((s) => s.totalPages);
  const loading = useSpiralDataStore((s) => s.loading);
  const error = useSpiralDataStore((s) => s.error);
  const focusedIndex = useSpiralDataStore((s) => s.focusedIndex);
  const focusTheta = useSpiralDataStore((s) => s.focusTheta);
  const setFocusedIndex = useSpiralDataStore((s) => s.setFocusedIndex);
  const fetchBatch = useSpiralDataStore((s) => s.fetchBatch);

  const dragStateRef = useRef<{ active: boolean; lastX: number }>({ active: false, lastX: 0 });
  const step = items.length > 0 ? getSpiralAngleStep(items.length) : Math.PI / 6;
  const focusedItem = items[focusedIndex] ?? items[0] ?? null;

  const focusCardAtIndex = (index: number) => {
    setFocusedIndex(index);
    setSpiralAngle(focusTheta - index * step);
  };

  const filters: Array<{ value: ItemFilter; label: string }> = [
    { value: 'ALL', label: isId ? 'Semua' : 'All' },
    { value: 'PROJECT', label: isId ? 'Proyek' : 'Projects' },
    { value: 'CERTIFICATE', label: isId ? 'Sertifikat' : 'Certificates' },
  ];

  // Scroll wheel rotates the 3D Spiral Carousel smoothly in Focus Mode.
  useEffect(() => {
    const handleWheel = (event: WheelEvent) => {
      if (useLabStore.getState().selectedItemId !== null) return;
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      setSpiralAngle(useLabStore.getState().spiralAngle + delta * 0.004);
    };
    window.addEventListener('wheel', handleWheel, { passive: true });
    return () => window.removeEventListener('wheel', handleWheel);
  }, [setSpiralAngle]);

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-between p-3 sm:p-5">
      {/* Slim top Focus Mode bar (keeps center canvas fully clear and clickable) */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#445861] bg-[#0B1012]/90 px-3.5 py-2 shadow-[0_14px_40px_rgba(0,0,0,0.5)] backdrop-blur-xs">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label={isId ? 'Filter karya' : 'Filter items'}>
          {filters.map((filter) => {
            const active = spiralFilter === filter.value;
            return (
              <button
                key={filter.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSpiralFilter(filter.value);
                  setSpiralAngle(useSpiralDataStore.getState().focusTheta);
                }}
                className={`inline-flex min-h-[44px] items-center justify-center rounded-full px-4 text-xs font-bold tracking-wide transition-colors sm:text-sm ${
                  active
                    ? 'bg-[#38BDF8] text-[#081116]'
                    : 'border border-transparent text-[#BFD0D6] hover:border-[#445861] hover:text-[#EEF3F5]'
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#445861] bg-[#162025] px-4 text-xs font-semibold text-[#EEF3F5] transition-colors hover:border-[#38BDF8] sm:text-sm"
        >
          <span>{isId ? 'Keluar Fokus (Esc)' : 'Exit Focus (Esc)'}</span>
        </button>
      </div>

      {/* Empty / error message centered cleanly without blocking close button */}
      {!loading && error && (
        <div
          role="alert"
          className="closure-frame closure-frame-cyan pointer-events-auto mx-auto max-w-md rounded-xl border border-[#38BDF8]/70 bg-[#0F1518]/95 px-5 py-4 text-left text-sm text-[#EEF3F5]"
        >
          <p className="font-industrial text-base font-bold text-[#EEF3F5]">
            {isId ? 'Gagal memuat daftar karya.' : 'Could not load items.'}
          </p>
          <ol className="mt-2.5 list-decimal space-y-1 pl-5 text-xs leading-relaxed text-[#C7D6DC]">
            <li>
              {isId
                ? 'Periksa koneksi internet Anda lalu tekan "Coba lagi".'
                : 'Check your network connection and click "Retry".'}
            </li>
            <li>
              {isId
                ? 'Jika masih gagal, beralih ke filter "Semua" atau buka halaman Pro.'
                : 'If it keeps failing, reset the filter to "All" or browse on the Pro Page.'}
            </li>
          </ol>
          <div className="mt-3.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void fetchBatch(spiralFilter, spiralPage)}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full bg-[#38BDF8] px-4 text-xs font-bold text-[#081116] hover:opacity-90"
            >
              {isId ? 'Coba lagi' : 'Retry'}
            </button>
            {spiralFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => {
                  setSpiralFilter('ALL');
                  setSpiralAngle(useSpiralDataStore.getState().focusTheta);
                }}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border border-[#445861] bg-[#162025] px-4 text-xs font-semibold text-[#EEF3F5] hover:border-[#38BDF8]"
              >
                {isId ? 'Reset ke Semua' : 'Reset to All'}
              </button>
            )}
          </div>
        </div>
      )}

      {!loading && !error && total === 0 && (
        <div className="closure-frame closure-frame-cyan pointer-events-auto mx-auto max-w-md rounded-xl border border-[#445861] bg-[#0F1518]/92 px-6 py-5 text-center shadow-[0_18px_48px_rgba(0,0,0,0.55)]">
          <p className="font-industrial text-lg font-bold text-[#EEF3F5]">
            {spiralFilter === 'CERTIFICATE'
              ? isId
                ? 'Belum ada sertifikat'
                : 'No certificates yet'
              : isId
                ? 'Belum ada karya di filter ini'
                : 'No items in this filter yet'}
          </p>
          <p className="mt-1.5 text-sm text-[#A6BAC2]">
            {spiralFilter === 'CERTIFICATE'
              ? isId
                ? 'Sertifikat baru akan otomatis muncul di sini setelah ditambahkan.'
                : 'New certificates will appear in the spiral as soon as they are published.'
              : isId
                ? 'Coba reset filter ke Semua untuk melihat karya lainnya.'
                : 'Reset the filter to All to inspect other portfolio items.'}
          </p>
          {spiralFilter !== 'ALL' && (
            <button
              type="button"
              onClick={() => {
                setSpiralFilter('ALL');
                setSpiralAngle(useSpiralDataStore.getState().focusTheta);
              }}
              className="mt-4 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full bg-[#38BDF8] px-5 text-xs font-bold text-[#081116] hover:opacity-90"
            >
              {isId ? 'Tampilkan Semua Karya' : 'Show All Items'}
            </button>
          )}
        </div>
      )}

      {/* Bottom slim dock: active project bar, rotation controls, pagination, and quick-pick strip */}
      <div className="pointer-events-auto mx-auto flex w-full max-w-4xl flex-col gap-2.5 rounded-2xl border border-[#445861] bg-[#0B1012]/92 p-3 shadow-[0_18px_48px_rgba(0,0,0,0.58)] backdrop-blur-xs">
        {loading ? (
          <div role="status" aria-label={isId ? 'Memuat daftar karya' : 'Loading items'} className="space-y-2.5">
            <div className="flex items-center justify-between gap-3 border-b border-[#2B3A42] pb-2.5">
              <div className="space-y-1.5">
                <div className="skeleton-block h-4 w-48 rounded" />
                <div className="skeleton-block h-3 w-32 rounded" />
              </div>
              <div className="flex gap-2">
                <div className="skeleton-block h-11 w-24 rounded-full" />
                <div className="skeleton-block h-11 w-28 rounded-full" />
              </div>
            </div>
            <div className="flex gap-2 overflow-hidden">
              {[0, 1, 2, 3].map((k) => (
                <div key={k} className="skeleton-block h-11 w-36 shrink-0 rounded-full" />
              ))}
            </div>
          </div>
        ) : (
          <>
        {focusedItem && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#2B3A42] pb-2.5">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    focusedItem.type === 'CERTIFICATE'
                      ? 'border border-[#38BDF8] bg-transparent'
                      : 'bg-[#38BDF8]'
                  }`}
                />
                <span className="font-industrial truncate text-base font-bold text-[#EEF3F5]">
                  {isId ? focusedItem.titleId : focusedItem.titleEn}
                </span>
              </div>
              <p className="truncate pl-4 text-xs text-[#9FB1B8]">
                {isId ? focusedItem.roleId : focusedItem.roleEn}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {focusedItem.liveUrl && (
                <a
                  href={focusedItem.liveUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#38BDF8] px-4 text-xs font-bold text-[#081116] transition-opacity hover:opacity-90"
                >
                  {focusedItem.type === 'CERTIFICATE'
                    ? isId
                      ? 'Verifikasi'
                      : 'Verify'
                    : isId
                      ? 'Demo'
                      : 'Live Demo'}
                </a>
              )}
              {focusedItem.repoUrl && (
                <a
                  href={focusedItem.repoUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#445861] bg-[#162025] px-4 text-xs font-semibold text-[#EEF3F5] transition-colors hover:border-[#38BDF8]"
                >
                  {isId ? 'Repo' : 'GitHub Repo'}
                </a>
              )}
              <button
                type="button"
                onClick={() => setSelectedItemId(focusedItem.id)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#38BDF8] bg-[#131C20] px-4 text-xs font-semibold text-[#38BDF8] transition-colors hover:bg-[#192830]"
              >
                {isId ? 'Lihat Detail' : 'Inspect Details'}
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Rotate controls + drag handle */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSpiralAngle(spiralAngle + step)}
              aria-label={isId ? 'Kartu sebelumnya' : 'Previous card'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#445861] bg-[#141D21] text-[#EEF3F5] transition-colors hover:border-[#38BDF8]"
            >
              <LuChevronLeft size={16} aria-hidden="true" />
            </button>

            <div
              role="slider"
              tabIndex={0}
              aria-label={isId ? 'Geser untuk memutar spiral' : 'Drag to rotate spiral'}
              aria-valuemin={-360}
              aria-valuemax={360}
              aria-valuenow={Math.round((spiralAngle * 180) / Math.PI)}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                dragStateRef.current = { active: true, lastX: e.clientX };
              }}
              onPointerMove={(e) => {
                if (!dragStateRef.current.active) return;
                const dx = e.clientX - dragStateRef.current.lastX;
                dragStateRef.current.lastX = e.clientX;
                setSpiralAngle(useLabStore.getState().spiralAngle + dx * 0.012);
              }}
              onPointerUp={() => {
                dragStateRef.current.active = false;
              }}
              onPointerCancel={() => {
                dragStateRef.current.active = false;
              }}
              className="inline-flex min-h-[44px] cursor-grab touch-none select-none items-center justify-center rounded-full border border-[#3B4E57] bg-[#121B1F] px-4 text-xs font-medium text-[#BFD0D6] active:cursor-grabbing"
            >
              {isId ? 'Geser putar' : 'Drag to spin'}
            </div>

            <button
              type="button"
              onClick={() => setSpiralAngle(spiralAngle - step)}
              aria-label={isId ? 'Kartu berikutnya' : 'Next card'}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#445861] bg-[#141D21] text-[#EEF3F5] transition-colors hover:border-[#38BDF8]"
            >
              <LuChevronRight size={16} aria-hidden="true" />
            </button>
          </div>

          {/* Pagination */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={spiralPage <= 1 || loading}
              onClick={() => {
                setSpiralPage(spiralPage - 1);
                setSpiralAngle(useSpiralDataStore.getState().focusTheta);
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#445861] bg-[#141D21] px-3.5 text-xs font-semibold text-[#EEF3F5] transition-colors hover:border-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isId ? 'Sebelumnya' : 'Prev'}
            </button>
            <span className="font-mono-code px-1 text-xs font-semibold text-[#BFD0D6] tabular-nums">
              {isId ? `Hal ${spiralPage}/${totalPages}` : `Page ${spiralPage}/${totalPages}`}
            </span>
            <button
              type="button"
              disabled={spiralPage >= totalPages || loading}
              onClick={() => {
                setSpiralPage(spiralPage + 1);
                setSpiralAngle(useSpiralDataStore.getState().focusTheta);
              }}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#445861] bg-[#141D21] px-3.5 text-xs font-semibold text-[#EEF3F5] transition-colors hover:border-[#38BDF8] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isId ? 'Berikutnya' : 'Next'}
            </button>
          </div>
        </div>

        {/* Accessible quick-pick card strip (first click centers card, clicking active opens details) */}
        {items.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-0.5">
            {items.map((item, idx) => {
              const title = isId ? item.titleId : item.titleEn;
              const isCert = item.type === 'CERTIFICATE';
              const isFocused = idx === focusedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isFocused}
                  onClick={() => {
                    if (isFocused) {
                      setSelectedItemId(item.id);
                    } else {
                      focusCardAtIndex(idx);
                    }
                  }}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border px-3.5 text-xs font-medium transition-colors ${
                    isFocused
                      ? 'border-[#38BDF8] bg-[#131C20] text-[#EEF3F5]'
                      : 'border-[#3B4E57] bg-[#131C20] text-[#E4ECF0] hover:border-[#38BDF8] hover:text-[#38BDF8]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-full ${
                      isCert ? 'border border-[#38BDF8] bg-transparent' : 'bg-[#38BDF8]'
                    }`}
                  />
                  <span className="max-w-[160px] truncate">{title}</span>
                </button>
              );
            })}
          </div>
        )}
          </>
        )}
      </div>
    </div>
  );
}

function PeriodicBoardContent({ skills }: { skills: UnifiedSkillRecord[] }) {
  const { locale } = usePreferences();
  const isId = locale === 'id';
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(
    skills[0]?.id ?? null,
  );

  const selectedSkill = useMemo(
    () => skills.find((s) => s.id === selectedSkillId) ?? skills[0] ?? null,
    [skills, selectedSkillId],
  );

  if (skills.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-[#A6BAC2]">
        {isId ? 'Belum ada data keahlian.' : 'No skill records available.'}
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {selectedSkill && (
        <div className="rounded-xl border border-[#3B4E57] bg-[#131D21] p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border ${SUPERLAB_ACCENT.border} bg-[#0F1518]`}
              >
                <TechSkillIcon
                  iconKey={selectedSkill.iconKey}
                  name={selectedSkill.name}
                  size={40}
                />
              </div>
              <div>
                <div className="flex items-baseline gap-2">
                  <h3 className="font-industrial text-xl font-bold text-[#EEF3F5]">
                    {selectedSkill.name}
                  </h3>
                  <span className="font-mono-code text-xs text-[#9FB1B8] tabular-nums">
                    #{selectedSkill.atomicNumber} · {selectedSkill.symbol}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${SUPERLAB_ACCENT.badge}`}
                  >
                    {isId ? selectedSkill.categoryId : selectedSkill.categoryEn}
                  </span>
                  <span className="rounded-full border border-[#3B4E57] px-2.5 py-0.5 text-xs text-[#C2D2D8]">
                    {selectedSkill.status === 'core'
                      ? isId
                        ? 'Utama'
                        : 'Core'
                      : isId
                        ? 'Eksplorasi'
                        : 'Learning'}
                  </span>
                </div>
              </div>
            </div>

            {selectedSkill.level !== null && (
              <div className="w-full max-w-[200px]">
                <div className="flex items-center justify-between text-xs text-[#B6C7CE]">
                  <span>{isId ? 'Penguasaan' : 'Proficiency'}</span>
                  <span className="font-mono-code font-semibold tabular-nums">
                    {selectedSkill.level}%
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#243238]">
                  <div
                    className="h-full rounded-full bg-[#38BDF8] transition-all"
                    style={{ width: `${Math.max(0, Math.min(100, selectedSkill.level))}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <p className="mt-3 max-w-[70ch] text-sm leading-relaxed text-[#CBD9DE]">
            {isId ? selectedSkill.summaryId : selectedSkill.summaryEn}
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
        {skills.map((skill) => {
          const isSelected = selectedSkill?.id === skill.id;
          return (
            <button
              key={skill.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => setSelectedSkillId(skill.id)}
              className={`flex min-h-[96px] flex-col justify-between rounded-lg border p-3 text-left transition-colors ${
                isSelected
                  ? `${SUPERLAB_ACCENT.border} bg-[#1A282E]`
                  : 'border-[#2D3D45] bg-[#121A1E] hover:border-[#38BDF8]'
              }`}
            >
              <div className="flex w-full items-center justify-between text-[11px] text-[#9FB1B8]">
                <span className="font-mono-code tabular-nums">{skill.atomicNumber}</span>
                {skill.level !== null ? (
                  <span className={`font-mono-code font-semibold tabular-nums ${SUPERLAB_ACCENT.text}`}>
                    {skill.level}%
                  </span>
                ) : (
                  <span className="font-mono-code text-[#8DA2AA]">{skill.symbol}</span>
                )}
              </div>
              <div className="my-1.5 flex items-center justify-center">
                <TechSkillIcon iconKey={skill.iconKey} name={skill.name} size={36} />
              </div>
              <div className="w-full truncate text-center text-xs font-medium text-[#D6E3E8]">
                {skill.name}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ExperimentDeskContent({
  items,
  onSelectItem,
}: {
  items: PortfolioItemRecord[];
  onSelectItem: (id: string) => void;
}) {
  const { locale } = usePreferences();
  const isId = locale === 'id';
  const featured = useMemo(() => getFeaturedProjects(items, 4), [items]);

  if (featured.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-[#A6BAC2]">
        {isId ? 'Belum ada proyek unggulan.' : 'No featured projects yet.'}
      </p>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {featured.map((item) => {
        const title = isId ? item.titleId : item.titleEn;
        const role = isId ? item.roleId : item.roleEn;
        const desc = isId ? item.descId : item.descEn;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectItem(item.id)}
            className="flex flex-col rounded-xl border border-[#34464F] bg-[#131C20] p-5 text-left transition-colors hover:border-[#38BDF8]"
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="font-mono-code rounded-full bg-[#38BDF8] px-2.5 py-0.5 text-[11px] font-bold text-[#081116]">
                {isId ? 'UNGGULAN' : 'FEATURED'}
              </span>
              {item.issuedDate && (
                <span className="font-mono-code text-xs text-[#9FB1B8] tabular-nums">
                  {item.issuedDate.slice(0, 4)}
                </span>
              )}
            </div>
            <h3 className="font-industrial mt-3 text-lg font-bold text-[#EEF3F5]">{title}</h3>
            <p className="mt-0.5 text-xs font-medium text-[#38BDF8]">{role}</p>
            <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-[#C7D6DC]">{desc}</p>
            {item.techStack.length > 0 && (
              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {item.techStack.slice(0, 3).map((tech) => (
                  <span
                    key={tech}
                    className="font-mono-code rounded-full border border-[#34464F] bg-[#0F1518] px-2.5 py-0.5 text-[11px] text-[#C8D8DE]"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            )}
            {(item.liveUrl || item.repoUrl) && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#2B3A42] pt-2.5 text-[11px] font-semibold">
                {item.liveUrl && (
                  <span className="font-mono-code text-[#38BDF8]">
                    {isId ? 'Demo tersedia' : 'Live demo'}
                  </span>
                )}
                {item.repoUrl && (
                  <span className="font-mono-code text-[#CBD9DE]">GitHub repo</span>
                )}
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

function LabTerminalContent({
  records,
  books,
}: {
  records: TrackRecordItem[];
  books: BookWork[];
}) {
  const { locale } = usePreferences();
  const isId = locale === 'id';

  return (
    <div className="space-y-8">
      {/* Track Record Timeline */}
      <section className="space-y-4">
        <h3 className="font-industrial text-lg font-bold text-[#EEF3F5]">
          {isId ? 'Rekam Jejak' : 'Track Record'}
        </h3>
        {records.length === 0 ? (
          <p className="text-sm text-[#A6BAC2]">
            {isId ? 'Belum ada catatan rekam jejak.' : 'No track record entries yet.'}
          </p>
        ) : (
          <ol className="space-y-3">
            {records.map((rec, idx) => (
              <li
                key={`${rec.year}-${rec.title.en}-${idx}`}
                className="flex flex-col gap-2 rounded-xl border border-[#2F4048] bg-[#131C20] p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#445861] bg-[#182429] text-[#38BDF8]">
                    <RecordCategoryIcon category={rec.category} />
                  </span>
                  <div>
                    <div className="font-semibold text-[#EEF3F5]">
                      {isId ? rec.title.id : rec.title.en}
                    </div>
                    <div className="text-sm text-[#A6BAC2]">
                      {isId ? rec.organization.id : rec.organization.en}
                    </div>
                    {rec.docLinkUrl && (
                      <a
                        href={rec.docLinkUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="mt-2 inline-flex min-h-[44px] items-center text-xs font-semibold text-[#38BDF8] underline underline-offset-4 hover:opacity-85"
                      >
                        {isId ? 'Lihat dokumen' : 'View document'}
                      </a>
                    )}
                  </div>
                </div>
                <span className="font-mono-code shrink-0 text-xs font-semibold text-[#38BDF8] tabular-nums">
                  {rec.year}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* Published Books with strict A5 (148 / 210) aspect ratio */}
      <section className="space-y-4">
        <h3 className="font-industrial text-lg font-bold text-[#EEF3F5]">
          {isId ? 'Buku Terbit' : 'Published Books'}
        </h3>
        {books.length === 0 ? (
          <p className="text-sm text-[#A6BAC2]">
            {isId ? 'Belum ada buku terbit.' : 'No published books yet.'}
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {books.map((book) => (
              <article
                key={`${book.year}-${book.title}`}
                className="flex gap-4 rounded-xl border border-[#2F4048] bg-[#131C20] p-4"
              >
                <div className="aspect-[148/210] w-24 shrink-0 overflow-hidden rounded-md border border-[#445861] bg-[#0B1012]">
                  {book.coverUrl ? (
                    <img
                      src={book.coverUrl}
                      alt={book.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col justify-between bg-[#162126] p-2.5 text-[#E4E2D0]">
                      <span className="font-mono-code text-[10px] text-[#38BDF8] tabular-nums">
                        {book.year}
                      </span>
                      <span className="font-industrial text-xs font-bold leading-snug">
                        {book.title}
                      </span>
                      <span className="font-mono-code text-[9px] text-[#9FB1B8]">A5</span>
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="font-mono-code text-xs text-[#38BDF8] tabular-nums">
                    {book.year} · {book.program}
                  </div>
                  <h4 className="font-industrial mt-1 text-base font-bold text-[#EEF3F5]">
                    {book.title}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#C7D6DC]">
                    {isId ? book.synopsis.id : book.synopsis.en}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function SuperlabOverlays({
  activeStation,
  onClose,
  data,
}: SuperlabOverlaysProps) {
  const { locale } = usePreferences();

  const selectedItemId = useLabStore((s) => s.selectedItemId);
  const setSelectedItemId = useLabStore((s) => s.setSelectedItemId);
  const setSpiralAngle = useLabStore((s) => s.setSpiralAngle);

  const spiralItems = useSpiralDataStore((s) => s.items);

  const isVisible = activeStation !== null && L1_OVERLAY_STATIONS.has(activeStation);

  const selectedItem = useMemo(() => {
    if (!selectedItemId) return null;
    return (
      spiralItems.find((item) => item.id === selectedItemId) ??
      data?.featuredProjects?.find((item) => item.id === selectedItemId) ??
      data?.initialItems.find((item) => item.id === selectedItemId) ??
      null
    );
  }, [data?.featuredProjects, data?.initialItems, selectedItemId, spiralItems]);

  // Single authoritative keyboard handler:
  // Escape closes DetailModal FIRST, then exits Focus Mode / station overlay.
  // Arrow keys rotate the Spiral Carousel smoothly in Focus Mode when no modal is open.
  useEffect(() => {
    if (!isVisible && !selectedItemId) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (useLabStore.getState().selectedItemId !== null) {
          setSelectedItemId(null);
        } else {
          onClose();
        }
        return;
      }

      if (
        activeStation === 'reactor' &&
        useLabStore.getState().selectedItemId === null &&
        !(event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement)
      ) {
        const step = spiralItems.length > 0 ? getSpiralAngleStep(spiralItems.length) : Math.PI / 6;
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          setSpiralAngle(useLabStore.getState().spiralAngle + step);
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          setSpiralAngle(useLabStore.getState().spiralAngle - step);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [activeStation, isVisible, onClose, selectedItemId, setSelectedItemId, setSpiralAngle, spiralItems.length]);

  if (!isVisible && !selectedItem) return null;

  const meta = activeStation ? STATIONS_BY_ID[activeStation] : null;

  return (
    <>
      {activeStation === 'reactor' && <ReactorFocusHud onClose={onClose} />}

      {activeStation === 'periodic' && meta && (
        <StationModalShell
          label={data?.lab?.stations?.periodic?.label?.[locale] || meta.label[locale]}
          onClose={onClose}
          maxWidthClass="max-w-5xl"
          paused={Boolean(selectedItem)}
        >
          <PeriodicBoardContent skills={data?.skills ?? []} />
        </StationModalShell>
      )}

      {activeStation === 'desk' && meta && (
        <StationModalShell
          label={data?.lab?.stations?.desk?.label?.[locale] || meta.label[locale]}
          onClose={onClose}
          maxWidthClass="max-w-3xl"
          paused={Boolean(selectedItem)}
        >
          <ExperimentDeskContent
            items={
              data?.featuredProjects && data.featuredProjects.length > 0
                ? data.featuredProjects
                : (data?.initialItems ?? spiralItems)
            }
            onSelectItem={(id) => setSelectedItemId(id)}
          />
        </StationModalShell>
      )}

      {activeStation === 'terminal' && meta && (
        <StationModalShell
          label={data?.lab?.stations?.terminal?.label?.[locale] || meta.label[locale]}
          onClose={onClose}
          maxWidthClass="max-w-4xl"
          paused={Boolean(selectedItem)}
        >
          <LabTerminalContent records={data?.records ?? []} books={data?.books ?? []} />
        </StationModalShell>
      )}

      {selectedItem && (
        <DetailModal item={selectedItem} onClose={() => setSelectedItemId(null)} />
      )}
    </>
  );
}
