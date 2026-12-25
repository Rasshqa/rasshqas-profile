import { useEffect } from 'react';
import { STATIONS_BY_ID, type StationId } from '../../../lib/lab/constants';
import { usePreferences } from '../../../lib/preferences';

import type { LabWorldData } from '../LabExperience';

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

/**
 * Placeholder station overlay for L1 - Superlab.
 * Wave 2 Ticket 05 replaces this with the Focus Mode Spiral Carousel controls,
 * Detail Modal, Periodic Board element inspector, Experiment Desk, and Lab Terminal.
 */
export default function SuperlabOverlays({ activeStation, onClose }: SuperlabOverlaysProps) {
  const { locale } = usePreferences();
  const isId = locale === 'id';

  const isVisible = activeStation !== null && L1_OVERLAY_STATIONS.has(activeStation);

  useEffect(() => {
    if (!isVisible) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, onClose]);

  if (!isVisible || !activeStation) return null;

  const meta = STATIONS_BY_ID[activeStation];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={meta.label[locale]}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#0B0D0C]/70 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md border border-[#6B787B] bg-[#141819] p-6 text-[#E4E2D0] shadow-[0_24px_64px_rgba(0,0,0,0.55)]">
        <h2 className="font-industrial text-2xl font-bold text-[#E4E2D0]">
          {meta.label[locale]}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#A4ACA9]">
          {isId
            ? 'Slot antarmuka Superlab siap diisi pada Ticket 05. Tekan Esc atau tombol di bawah untuk kembali berjalan.'
            : 'This Superlab station slot is wired for Ticket 05. Press Esc or the button below to resume exploring.'}
        </p>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#8A1C2B] px-5 text-sm font-semibold text-[#F5F3E6] transition-colors hover:bg-[#a32234]"
          >
            {isId ? 'Tutup (Esc)' : 'Close (Esc)'}
          </button>
        </div>
      </div>
    </div>
  );
}
