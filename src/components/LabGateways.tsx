import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { usePreferences } from '../lib/preferences';

export type LabGatewayType = 'vault' | 'trapdoor';

export const LAB_GATEWAY_EVENT = 'rashqa:enter-lab';

interface LabGatewayEventDetail {
  gateway: LabGatewayType;
}

export function triggerLabGateway(gateway: LabGatewayType): void {
  if (typeof window === 'undefined') return;
  if (document.body?.dataset?.labGatewayMounted !== 'true') {
    window.location.href = '/lab';
    return;
  }
  window.dispatchEvent(
    new CustomEvent<LabGatewayEventDetail>(LAB_GATEWAY_EVENT, {
      detail: { gateway },
    }),
  );
}

const VAULT_DURATION_MS = 780;
const TRAPDOOR_DURATION_MS = 820;
const REDUCED_MOTION_DURATION_MS = 220;

export default function LabGateways() {
  const { locale } = usePreferences();
  const [activeGateway, setActiveGateway] = useState<LabGatewayType | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const timerRef = useRef<number | null>(null);
  const prevOverflowRef = useRef<string>('');

  useEffect(() => {
    document.body.dataset.labGatewayMounted = 'true';

    const clearTimer = () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    const resetOverlay = () => {
      clearTimer();
      setActiveGateway(null);
      document.body.style.overflow = prevOverflowRef.current;
    };

    const handleTrigger = (event: Event) => {
      const custom = event as CustomEvent<LabGatewayEventDetail>;
      const gateway: LabGatewayType =
        custom.detail?.gateway === 'trapdoor' ? 'trapdoor' : 'vault';

      if (timerRef.current !== null) return;

      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      setReducedMotion(prefersReduced);
      prevOverflowRef.current = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      setActiveGateway(gateway);

      const delay = prefersReduced
        ? REDUCED_MOTION_DURATION_MS
        : gateway === 'trapdoor'
          ? TRAPDOOR_DURATION_MS
          : VAULT_DURATION_MS;

      timerRef.current = window.setTimeout(() => {
        window.location.href = '/lab';
      }, delay);
    };

    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        resetOverlay();
      }
    };

    window.addEventListener(LAB_GATEWAY_EVENT, handleTrigger);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      delete document.body.dataset.labGatewayMounted;
      resetOverlay();
      window.removeEventListener(LAB_GATEWAY_EVENT, handleTrigger);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, []);

  const statusLabel =
    activeGateway === 'trapdoor'
      ? locale === 'id'
        ? 'Membuka palka besi menuju Lab & Basement...'
        : 'Opening iron hatch into Lab & Basement...'
      : locale === 'id'
        ? 'Membuka pintu vault menuju Superlab...'
        : 'Unsealing vault door into the Superlab...';

  return (
    <AnimatePresence>
      {activeGateway && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-live="assertive"
          aria-label={statusLabel}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.18 : 0.12, ease: 'easeOut' }}
          className="no-print fixed inset-0 z-[120] overflow-hidden bg-[#050606] text-[#e4e2d0]"
        >
          {reducedMotion ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[#050606] p-6"
            >
              <span className="h-2 w-2 rounded-full bg-[#e05a6d]" aria-hidden="true" />
              <p className="font-mono-code text-center text-xs tracking-widest uppercase text-[#e4e2d0]">
                {statusLabel}
              </p>
            </motion.div>
          ) : activeGateway === 'vault' ? (
            <div
              className="relative flex h-full w-full items-center justify-center bg-[#040505]"
              style={{ perspective: '1400px' }}
            >
              {/* Deep chamber revealed as the steel doors part */}
              <motion.div
                initial={{ opacity: 0.35, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1.06 }}
                transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
                style={{
                  background:
                    'radial-gradient(circle at 50% 50%, rgba(30, 56, 62, 0.45) 0%, rgba(11, 13, 12, 0.92) 48%, #040505 82%)',
                }}
              >
                <div className="border border-[#6b787b]/40 px-5 py-2.5">
                  <p className="font-mono-code text-xs tracking-[0.22em] uppercase text-[#e4e2d0]">
                    {locale === 'id' ? 'L1 // SUPERLAB' : 'L1 // SUPERLAB'}
                  </p>
                </div>
              </motion.div>

              {/* Left hinged steel vault leaf */}
              <motion.div
                aria-hidden="true"
                initial={{ rotateY: 0 }}
                animate={{ rotateY: -84 }}
                transition={{ duration: 0.74, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  transformOrigin: 'left center',
                  transformStyle: 'preserve-3d',
                  backfaceVisibility: 'hidden',
                }}
                className="absolute inset-y-0 left-0 w-1/2 border-r-4 border-[#6b787b] bg-[#121617]"
              >
                <div className="absolute inset-4 border border-[#6b787b]/40 sm:inset-8" />
                <div className="absolute top-[22%] right-0 left-0 h-5 border-y border-[#6b787b]/45 bg-[#1b2123]" />
                <div className="absolute right-0 bottom-[22%] left-0 h-5 border-y border-[#6b787b]/45 bg-[#1b2123]" />
                {/* Bolts */}
                <span className="absolute top-6 left-6 h-2.5 w-2.5 rounded-full bg-[#6b787b]/60" />
                <span className="absolute top-6 right-6 h-2.5 w-2.5 rounded-full bg-[#6b787b]/60" />
                <span className="absolute bottom-6 left-6 h-2.5 w-2.5 rounded-full bg-[#6b787b]/60" />
                <span className="absolute right-6 bottom-6 h-2.5 w-2.5 rounded-full bg-[#6b787b]/60" />
                {/* Maroon stencil bar */}
                <div className="absolute right-6 bottom-12 left-6 flex items-center justify-end gap-2">
                  <span className="h-1.5 w-16 bg-[#8a1c2b]" />
                  <span className="font-mono-code text-[11px] tracking-[0.2em] uppercase text-[#a4aca9]">
                    SEC-01
                  </span>
                </div>
              </motion.div>

              {/* Right hinged steel vault leaf */}
              <motion.div
                aria-hidden="true"
                initial={{ rotateY: 0 }}
                animate={{ rotateY: 84 }}
                transition={{ duration: 0.74, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  transformOrigin: 'right center',
                  transformStyle: 'preserve-3d',
                  backfaceVisibility: 'hidden',
                }}
                className="absolute inset-y-0 right-0 w-1/2 border-l-4 border-[#6b787b] bg-[#121617]"
              >
                <div className="absolute inset-4 border border-[#6b787b]/40 sm:inset-8" />
                <div className="absolute top-[22%] right-0 left-0 h-5 border-y border-[#6b787b]/45 bg-[#1b2123]" />
                <div className="absolute right-0 bottom-[22%] left-0 h-5 border-y border-[#6b787b]/45 bg-[#1b2123]" />
                <span className="absolute top-6 left-6 h-2.5 w-2.5 rounded-full bg-[#6b787b]/60" />
                <span className="absolute top-6 right-6 h-2.5 w-2.5 rounded-full bg-[#6b787b]/60" />
                <span className="absolute bottom-6 left-6 h-2.5 w-2.5 rounded-full bg-[#6b787b]/60" />
                <span className="absolute right-6 bottom-6 h-2.5 w-2.5 rounded-full bg-[#6b787b]/60" />
                <div className="absolute bottom-12 left-6 flex items-center gap-2">
                  <span className="font-mono-code text-[11px] tracking-[0.2em] uppercase text-[#e05a6d]">
                    LAB
                  </span>
                  <span className="h-1.5 w-16 bg-[#8a1c2b]" />
                </div>
              </motion.div>

              {/* Center locking wheel that spins and fades out right as doors open */}
              <motion.div
                aria-hidden="true"
                initial={{ rotate: 0, opacity: 1, scale: 1 }}
                animate={{ rotate: 90, opacity: 0, scale: 0.85 }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none relative z-10 flex h-28 w-28 items-center justify-center rounded-full border-4 border-[#6b787b] bg-[#0b0d0c] sm:h-36 sm:w-36"
              >
                <svg
                  width="88"
                  height="88"
                  viewBox="0 0 88 88"
                  fill="none"
                  className="h-20 w-20 text-[#e05a6d] sm:h-24 sm:w-24"
                >
                  <circle cx="44" cy="44" r="30" stroke="#e4e2d0" strokeWidth="4" />
                  <circle cx="44" cy="44" r="9" fill="#8a1c2b" stroke="#e4e2d0" strokeWidth="2.5" />
                  <line x1="44" y1="6" x2="44" y2="35" stroke="#e4e2d0" strokeWidth="4" />
                  <line x1="44" y1="53" x2="44" y2="82" stroke="#e4e2d0" strokeWidth="4" />
                  <line x1="6" y1="44" x2="35" y2="44" stroke="#e4e2d0" strokeWidth="4" />
                  <line x1="53" y1="44" x2="82" y2="44" stroke="#e4e2d0" strokeWidth="4" />
                </svg>
              </motion.div>

              {/* Final plunge to darkness */}
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.24, delay: 0.52, ease: 'easeIn' }}
                className="pointer-events-none absolute inset-0 z-20 bg-[#050606]"
              />
            </div>
          ) : (
            <div
              className="relative flex h-full w-full items-center justify-center bg-[#040505]"
              style={{ perspective: '1100px' }}
            >
              {/* Descending steel shaft illusion */}
              <motion.div
                initial={{ scale: 0.92, opacity: 0.5 }}
                animate={{ scale: 1.25, opacity: 1 }}
                transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
                style={{
                  background:
                    'radial-gradient(circle at 50% 48%, rgba(138, 28, 43, 0.24) 0%, rgba(11, 13, 12, 0.95) 45%, #030404 78%)',
                }}
              >
                <div className="relative flex h-[76vh] w-[min(90vw,780px)] items-center justify-center border border-[#6b787b]/35">
                  <div className="flex h-[58vh] w-[78%] items-center justify-center border border-[#6b787b]/28">
                    <div className="flex h-[40vh] w-[72%] items-center justify-center border border-[#8a1c2b]/40">
                      <p className="font-mono-code text-xs tracking-[0.22em] uppercase text-[#e4e2d0]">
                        B1 // BASEMENT
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>

              {/* Heavy hinged iron trapdoor leaf swinging upward into darkness */}
              <motion.div
                aria-hidden="true"
                initial={{ rotateX: 0 }}
                animate={{ rotateX: 96 }}
                transition={{ duration: 0.74, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  transformOrigin: 'top center',
                  transformStyle: 'preserve-3d',
                  backfaceVisibility: 'hidden',
                }}
                className="relative z-10 flex h-[76vh] w-[min(90vw,780px)] flex-col justify-between border-4 border-[#6b787b] bg-[#141819] p-6 sm:p-10"
              >
                <div className="flex items-center justify-between">
                  <span className="h-3.5 w-3.5 rounded-full border border-[#6b787b] bg-[#0b0d0c]" />
                  <span className="h-2.5 w-24 border border-[#6b787b]/60 bg-[#0b0d0c]" />
                  <span className="h-3.5 w-3.5 rounded-full border border-[#6b787b] bg-[#0b0d0c]" />
                </div>

                <div className="flex flex-col items-center justify-center gap-4 border border-[#6b787b]/40 bg-[#0f1314] py-12">
                  <div className="h-2 w-24 bg-[#8a1c2b]" />
                  <p className="font-poster poster-slant text-3xl tracking-wider uppercase text-[#e4e2d0] sm:text-5xl">
                    {locale === 'id' ? 'PINTU BESI' : 'IRON HATCH'}
                  </p>
                  <p className="font-mono-code text-xs tracking-[0.2em] uppercase text-[#a4aca9]">
                    {statusLabel}
                  </p>
                </div>

                <div className="flex items-center justify-between">
                  <span className="h-3.5 w-3.5 rounded-full border border-[#6b787b] bg-[#0b0d0c]" />
                  <span className="font-mono-code text-[11px] tracking-[0.18em] uppercase text-[#e05a6d]">
                    ACCESS /LAB
                  </span>
                  <span className="h-3.5 w-3.5 rounded-full border border-[#6b787b] bg-[#0b0d0c]" />
                </div>
              </motion.div>

              {/* Final plunge to darkness */}
              <motion.div
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.24, delay: 0.56, ease: 'easeIn' }}
                className="pointer-events-none absolute inset-0 z-20 bg-[#050606]"
              />
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
