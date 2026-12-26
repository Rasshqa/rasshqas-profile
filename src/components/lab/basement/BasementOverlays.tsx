import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import {
  LuChevronRight,
  LuPlay,
  LuRotateCcw,
  LuSquare,
  LuX,
} from 'react-icons/lu';
import {
  DEFAULT_BASEMENT_PROFILE,
  PROFILE,
  SERVICES,
  type GuestbookRecord,
} from '../../../data/portfolio';
import { labAudioEngine } from '../../../lib/lab/audio';
import { STATIONS_BY_ID, type StationId } from '../../../lib/lab/constants';
import { usePreferences } from '../../../lib/preferences';
import { GitHubIcon, InstagramIcon, LinkedInIcon, MailIcon } from '../../SocialIcons';
import type { LabWorldData } from '../LabExperience';

export interface BasementOverlaysProps {
  activeStation: StationId | null;
  onClose: () => void;
  data?: LabWorldData;
}

type ContactTab = 'brief' | 'guestbook';

interface GuestbookEntryDTO {
  id: string;
  name: string;
  message: string;
  createdAt: string | Date;
}

interface FeedbackState {
  type: 'idle' | 'submitting' | 'success' | 'fallback' | 'error';
  message: string;
}

const B1_OVERLAY_STATIONS = new Set<StationId>(['rules', 'retro', 'contact', 'arcade']);

const BEST_SCORE_KEY = 'rashqa_soap_breaker_best';

function SoapBreakerGame({ isId }: { isId: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [status, setStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [round, setRound] = useState(0);

  useEffect(() => {
    try {
      const saved = Number(window.localStorage.getItem(BEST_SCORE_KEY) || '0');
      if (Number.isFinite(saved) && saved > 0) setBestScore(saved);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 520;
    const H = 320;
    canvas.width = W;
    canvas.height = H;

    const paddleW = 86;
    const paddleH = 11;
    let paddleX = (W - paddleW) / 2;
    let ballX = W / 2;
    let ballY = H - 48;
    let vx = 3.2;
    let vy = -3.4;
    const ballR = 7;

    const cols = 8;
    const rows = 4;
    const brickW = 54;
    const brickH = 18;
    const brickGap = 7;
    const offsetLeft = (W - (cols * brickW + (cols - 1) * brickGap)) / 2;
    const offsetTop = 36;
    const colors = ['#ec4899', '#f472b6', '#e05a6d', '#38bdf8'];

    const bricks: Array<{ x: number; y: number; alive: boolean; color: string }> = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        bricks.push({
          x: offsetLeft + c * (brickW + brickGap),
          y: offsetTop + r * (brickH + brickGap),
          alive: true,
          color: colors[r % colors.length],
        });
      }
    }

    let localScore = 0;
    let ended = false;
    let rafId = 0;
    const keys = { left: false, right: false };

    const saveBest = (val: number) => {
      setBestScore((prev) => {
        const next = Math.max(prev, val);
        try {
          window.localStorage.setItem(BEST_SCORE_KEY, String(next));
        } catch {
          // ignore
        }
        return next;
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const relX = ((e.clientX - rect.left) / rect.width) * W;
      paddleX = Math.max(0, Math.min(W - paddleW, relX - paddleW / 2));
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointermove', onPointerMove);

    const draw = () => {
      ctx.fillStyle = '#090b0f';
      ctx.fillRect(0, 0, W, H);

      // Subtle CRT scanlines
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);

      // Soap bar bricks
      for (const b of bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, b.y, brickW, brickH);
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.fillRect(b.x + 3, b.y + 3, brickW - 6, 4);
      }

      // Paddle
      ctx.fillStyle = '#e4e2d0';
      ctx.fillRect(paddleX, H - 24, paddleW, paddleH);
      ctx.fillStyle = '#8a1c2b';
      ctx.fillRect(paddleX + 18, H - 24, paddleW - 36, paddleH);

      // Ball
      ctx.beginPath();
      ctx.arc(ballX, ballY, ballR, 0, Math.PI * 2);
      ctx.fillStyle = '#7dd3fc';
      ctx.fill();

      if (ended) return;

      if (keys.left) paddleX = Math.max(0, paddleX - 6);
      if (keys.right) paddleX = Math.min(W - paddleW, paddleX + 6);

      ballX += vx;
      ballY += vy;

      if (ballX - ballR < 0 || ballX + ballR > W) {
        vx = -vx;
        labAudioEngine.playArcadeBlip(290, 0.04);
      }
      if (ballY - ballR < 0) {
        vy = -vy;
        labAudioEngine.playArcadeBlip(320, 0.04);
      }

      // Paddle bounce
      if (
        vy > 0 &&
        ballY + ballR >= H - 24 &&
        ballY - ballR <= H - 10 &&
        ballX >= paddleX - 4 &&
        ballX <= paddleX + paddleW + 4
      ) {
        const hitPos = (ballX - (paddleX + paddleW / 2)) / (paddleW / 2);
        vx = hitPos * 4.4;
        vy = -Math.abs(vy);
        labAudioEngine.playArcadeBlip(460, 0.05);
      }

      // Brick collision
      let remaining = 0;
      for (const b of bricks) {
        if (!b.alive) continue;
        remaining += 1;
        if (
          ballX + ballR > b.x &&
          ballX - ballR < b.x + brickW &&
          ballY + ballR > b.y &&
          ballY - ballR < b.y + brickH
        ) {
          b.alive = false;
          vy = -vy;
          localScore += 100;
          setScore(localScore);
          saveBest(localScore);
          labAudioEngine.playArcadeBlip(520 + (localScore % 320), 0.06);
          remaining -= 1;
          break;
        }
      }

      if (remaining === 0) {
        ended = true;
        setStatus('won');
        labAudioEngine.playArcadeBlip(880, 0.14);
        return;
      }

      if (ballY - ballR > H) {
        ended = true;
        setStatus('lost');
        labAudioEngine.playArcadeBlip(160, 0.16);
        return;
      }

      rafId = window.requestAnimationFrame(draw);
    };

    setScore(0);
    setStatus('playing');
    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointermove', onPointerMove);
    };
  }, [round]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="font-mono-code flex items-center gap-4 text-xs">
          <span className="text-[#E4E2D0]">
            {isId ? 'SKOR' : 'SCORE'}: <strong className="text-[#F4A1AE] tabular-nums">{score}</strong>
          </span>
          <span className="text-[#A4ACA9]">
            {isId ? 'TERBAIK' : 'BEST'}: <strong className="text-[#7DD3FC] tabular-nums">{bestScore}</strong>
          </span>
        </div>

        <button
          type="button"
          onClick={() => setRound((r) => r + 1)}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border border-[#6B787B]/60 bg-[#0B0D0C] px-4 text-xs font-semibold text-[#E4E2D0] hover:border-[#EC4899]"
        >
          <LuRotateCcw size={14} aria-hidden="true" />
          <span>{isId ? 'Ulang' : 'Restart'}</span>
        </button>
      </div>

      <div className="relative overflow-hidden rounded-[12px] border border-[#EC4899]/50 bg-[#090b0f]">
        <canvas
          ref={canvasRef}
          className="block w-full touch-none select-none"
          aria-label="Soap Breaker arcade game"
        />
        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#050606]/78 p-4 text-center">
            <p className="font-industrial text-2xl font-bold text-[#F5F3E6]">
              {status === 'won'
                ? isId
                  ? 'Semua Sabun Bersih!'
                  : 'All Soap Cleared!'
                : isId
                  ? 'Permainan Berakhir'
                  : 'Game Over'}
            </p>
            <button
              type="button"
              onClick={() => setRound((r) => r + 1)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#DB2777] px-5 text-xs font-bold uppercase text-white hover:bg-[#BE185D]"
            >
              <LuRotateCcw size={14} aria-hidden="true" />
              <span>{isId ? 'Main Lagi' : 'Play Again'}</span>
            </button>
          </div>
        )}
      </div>

      <p className="font-mono-code text-center text-[11px] text-[#A4ACA9]">
        {isId
          ? 'Gerakkan mouse/jari atau tombol panah A/D untuk mengontrol papan.'
          : 'Move your mouse/finger or press Arrow / A-D keys to steer the paddle.'}
      </p>
    </div>
  );
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selectors = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ');
  return Array.from(container.querySelectorAll<HTMLElement>(selectors)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement,
  );
}

function CloseIcon() {
  return <LuX size={18} aria-hidden="true" />;
}

function formatGuestbookDate(value: string | Date, locale: 'en' | 'id'): string {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

interface ModalShellProps {
  title: string;
  accentColor: string;
  onClose: () => void;
  closeLabel: string;
  maxWidthClass?: string;
  children: ReactNode;
}

function ModalShell({
  title,
  accentColor,
  onClose,
  closeLabel,
  maxWidthClass = 'max-w-2xl',
  children,
}: ModalShellProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = getFocusableElements(dialogRef.current);
        if (focusable.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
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
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      restoreFocusRef.current?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#070808]/82 p-3 sm:p-5"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className={`flex max-h-[88dvh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-[14px] border border-[#6B787B]/70 bg-[#141716] text-[#E4E2D0] shadow-[0_24px_72px_rgba(0,0,0,0.68)]`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#6B787B]/35 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 rounded-[2px]"
              style={{ backgroundColor: accentColor }}
            />
            <h2 className="font-industrial text-xl font-bold tracking-wide text-[#E4E2D0] sm:text-2xl">
              {title}
            </h2>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label={closeLabel}
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-2 rounded-full border border-[#6B787B]/60 bg-[#0B0D0C] px-3.5 text-xs font-semibold text-[#E4E2D0] transition-colors hover:border-[#E4E2D0]"
          >
            <CloseIcon />
            <span className="hidden sm:inline">Esc</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
          {children}
        </div>
      </div>
    </div>
  );
}

export default function BasementOverlays({
  activeStation,
  onClose,
  data,
}: BasementOverlaysProps) {
  const { locale } = usePreferences();
  const isId = locale === 'id';

  const isVisible = activeStation !== null && B1_OVERLAY_STATIONS.has(activeStation);
  const basement = data?.basement ?? DEFAULT_BASEMENT_PROFILE;
  const profile = data?.profile ?? PROFILE;
  const services = data?.services ?? SERVICES;

  // Contact booth tab state
  const [contactTab, setContactTab] = useState<ContactTab>('brief');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [playingTrack, setPlayingTrack] = useState<number | null>(() =>
    labAudioEngine.getBasementBeat(),
  );
  const briefTabRef = useRef<HTMLButtonElement | null>(null);
  const guestbookTabRef = useRef<HTMLButtonElement | null>(null);

  const handleContactTabKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    current: ContactTab,
  ) => {
    let next: ContactTab | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      next = current === 'brief' ? 'guestbook' : 'brief';
    } else if (event.key === 'Home') {
      next = 'brief';
    } else if (event.key === 'End') {
      next = 'guestbook';
    }
    if (!next) return;
    event.preventDefault();
    setContactTab(next);
    if (next === 'brief') {
      briefTabRef.current?.focus();
    } else {
      guestbookTabRef.current?.focus();
    }
  };

  // Project Inquiry form state (matches Pro Page /api/inquiry contract)
  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [companyOrOrg, setCompanyOrOrg] = useState('');
  const [serviceType, setServiceType] = useState('');
  const [timelineTarget, setTimelineTarget] = useState('');
  const [projectSummary, setProjectSummary] = useState('');
  const [inquiryFeedback, setInquiryFeedback] = useState<FeedbackState>({
    type: 'idle',
    message: '',
  });

  // Guestbook state
  const [entries, setEntries] = useState<GuestbookEntryDTO[]>([]);
  const [guestbookLoading, setGuestbookLoading] = useState(false);
  const [guestbookLoadError, setGuestbookLoadError] = useState<string | null>(null);
  const [gbName, setGbName] = useState('');
  const [gbMessage, setGbMessage] = useState('');
  const [gbFeedback, setGbFeedback] = useState<FeedbackState>({
    type: 'idle',
    message: '',
  });

  const fetchGuestbook = useCallback(async () => {
    setGuestbookLoading(true);
    setGuestbookLoadError(null);
    try {
      const response = await fetch('/api/guestbook?limit=50', { method: 'GET' });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.ok) {
        throw new Error(
          isId
            ? 'Gagal memuat catatan buku tamu.'
            : 'Failed to load guestbook entries.',
        );
      }
      const list = Array.isArray(payload.entries)
        ? (payload.entries as Array<GuestbookRecord | GuestbookEntryDTO>)
        : [];
      setEntries(list);
    } catch {
      setGuestbookLoadError(
        isId
          ? 'Buku tamu sedang tidak dapat dimuat. Coba muat ulang beberapa saat lagi.'
          : 'Unable to load the guestbook right now. Please retry shortly.',
      );
    } finally {
      setGuestbookLoading(false);
    }
  }, [isId]);

  useEffect(() => {
    if (activeStation === 'contact') {
      void fetchGuestbook();
    }
  }, [activeStation, fetchGuestbook]);

  const buildMailtoHref = () => {
    const subject = encodeURIComponent(
      `[Brief] ${serviceType || 'Project'} - ${clientName || 'Client'}`,
    );
    const body = [
      `Name: ${clientName}`,
      `Email: ${clientEmail}`,
      companyOrOrg ? `Org: ${companyOrOrg}` : '',
      `Service: ${serviceType}`,
      timelineTarget ? `Timeline: ${timelineTarget}` : '',
      '',
      projectSummary,
    ]
      .filter(Boolean)
      .join('\n');

    return `mailto:${profile.contacts.email}?subject=${subject}&body=${encodeURIComponent(body)}`;
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.contacts.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      window.location.href = `mailto:${profile.contacts.email}`;
    }
  };

  const handleInquirySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setInquiryFeedback({
      type: 'submitting',
      message: isId ? 'Mengirim brief...' : 'Sending brief...',
    });

    try {
      const response = await fetch('/api/inquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName,
          clientEmail,
          companyOrOrg,
          serviceType,
          timelineTarget,
          projectSummary,
          preferredLocale: locale,
        }),
      });

      const payload = await response.json().catch(() => null);
      const localizedMsg =
        payload?.message?.[locale] ||
        (isId ? 'Gagal memproses formulir.' : 'Failed to submit form.');

      if (response.ok && payload?.ok) {
        setInquiryFeedback({ type: 'success', message: localizedMsg });
        setClientName('');
        setClientEmail('');
        setCompanyOrOrg('');
        setServiceType('');
        setTimelineTarget('');
        setProjectSummary('');
        return;
      }

      if (payload?.code === 'DB_NOT_CONFIGURED' || response.status === 503) {
        setInquiryFeedback({ type: 'fallback', message: localizedMsg });
        return;
      }

      setInquiryFeedback({ type: 'error', message: localizedMsg });
    } catch {
      setInquiryFeedback({
        type: 'error',
        message: isId
          ? 'Gagal terhubung ke server. Silakan gunakan tombol email di bawah.'
          : 'Network error. You can send this brief via email below.',
      });
    }
  };

  const handleGuestbookSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = gbName.trim();
    const trimmedMessage = gbMessage.trim();

    if (trimmedName.length < 1 || trimmedName.length > 80) {
      setGbFeedback({
        type: 'error',
        message: isId
          ? 'Nama harus diisi antara 1 hingga 80 karakter.'
          : 'Name must be between 1 and 80 characters.',
      });
      return;
    }

    if (trimmedMessage.length < 1 || trimmedMessage.length > 500) {
      setGbFeedback({
        type: 'error',
        message: isId
          ? 'Pesan harus diisi antara 1 hingga 500 karakter.'
          : 'Message must be between 1 and 500 characters.',
      });
      return;
    }

    setGbFeedback({
      type: 'submitting',
      message: isId ? 'Menyimpan pesan...' : 'Posting entry...',
    });

    try {
      const response = await fetch('/api/guestbook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: trimmedName,
          message: trimmedMessage,
        }),
      });

      const payload = await response.json().catch(() => null);

      if (response.status === 201 && payload?.ok && payload.entry) {
        const created = payload.entry as GuestbookEntryDTO;
        setEntries((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
        setGbName('');
        setGbMessage('');
        setGbFeedback({
          type: 'success',
          message: isId
            ? 'Pesan Anda langsung terpampang di dinding buku tamu.'
            : 'Your message is now live on the guestbook wall.',
        });
        return;
      }

      if (response.status === 429) {
        const retryAfter = response.headers.get('Retry-After');
        setGbFeedback({
          type: 'error',
          message: isId
            ? `Terlalu banyak pesan dikirim. Tunggu ${retryAfter ? `${retryAfter} detik` : 'beberapa menit'} lalu coba lagi.`
            : `Rate limit reached. Please wait ${retryAfter ? `${retryAfter}s` : 'a few minutes'} before posting again.`,
        });
        return;
      }

      if (response.status === 503 || payload?.code === 'DB_NOT_CONFIGURED') {
        setGbFeedback({
          type: 'fallback',
          message: isId
            ? 'Buku tamu sedang offline untuk sementara, jadi pesan belum bisa disimpan.'
            : 'The guestbook is offline right now, so new notes cannot be saved yet.',
        });
        return;
      }

      if (response.status === 400) {
        const field = payload?.field;
        const msg =
          field === 'name'
            ? isId
              ? 'Nama harus antara 1 dan 80 karakter.'
              : 'Name must be between 1 and 80 characters.'
            : field === 'message'
              ? isId
                ? 'Pesan harus antara 1 dan 500 karakter.'
                : 'Message must be between 1 and 500 characters.'
              : isId
                ? 'Data buku tamu tidak valid. Periksa kembali isian Anda.'
                : 'Invalid guestbook entry. Please check your input.';
        setGbFeedback({ type: 'error', message: msg });
        return;
      }

      setGbFeedback({
        type: 'error',
        message: isId
          ? 'Gagal menyimpan pesan buku tamu.'
          : 'Failed to save guestbook entry.',
      });
    } catch {
      setGbFeedback({
        type: 'error',
        message: isId
          ? 'Tidak dapat terhubung ke server.'
          : 'Could not reach the server.',
      });
    }
  };

  if (!isVisible || !activeStation) return null;

  const meta = STATIONS_BY_ID[activeStation];
  const closeLabel = isId ? 'Tutup (Esc)' : 'Close (Esc)';

  // ========================
  // RULES WALL OVERLAY
  // ========================
  if (activeStation === 'rules') {
    return (
      <ModalShell
        title={meta.label[locale]}
        accentColor="#DC7D91"
        onClose={onClose}
        closeLabel={closeLabel}
      >
        <div className="space-y-5">
          <div className="rounded-[12px] border border-[#E4E2D0]/20 bg-[#1B1F1D] p-4">
            <h3 className="font-industrial text-base font-bold tracking-wide text-[#DC7D91]">
              {isId ? 'Catatan Pribadi' : 'Personal Bio'}
            </h3>
            <p className="mt-2 max-w-[65ch] text-sm leading-relaxed text-[#E4E2D0]">
              {basement.bioPersonal[locale]}
            </p>
          </div>

          <div>
            <h3 className="font-industrial text-base font-bold tracking-wide text-[#E4E2D0]">
              {isId ? 'Aturan Fight Club' : 'Fight Club Rules'}
            </h3>

            {basement.rules.length === 0 ? (
              <p className="mt-3 text-sm text-[#A4ACA9]">
                {isId ? 'Belum ada aturan yang ditulis.' : 'No rules posted yet.'}
              </p>
            ) : (
              <ol className="mt-3 space-y-2">
                {basement.rules.map((rule, index) => (
                  <li
                    key={`${index}-${rule.en.slice(0, 12)}`}
                    className="flex items-start gap-3.5 rounded-[10px] border border-[#6B787B]/35 bg-[#101312] px-4 py-2.5"
                  >
                    <span className="font-mono-code mt-0.5 text-sm font-bold text-[#DC7D91] tabular-nums">
                      #{index + 1}
                    </span>
                    <span className="max-w-[65ch] text-sm leading-relaxed font-medium text-[#E4E2D0]">
                      {rule[locale]}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </ModalShell>
    );
  }

  // ========================
  // RETRO CORNER OVERLAY
  // ========================
  if (activeStation === 'retro') {
    return (
      <ModalShell
        title={meta.label[locale]}
        accentColor="#78D6C6"
        onClose={onClose}
        closeLabel={closeLabel}
      >
        <div className="space-y-6">
          {/* Hobbies */}
          <section className="rounded-[12px] border border-[#78D6C6]/35 bg-[#0F1716] p-5">
            <h3 className="font-industrial text-base font-bold tracking-wide text-[#78D6C6]">
              {isId ? 'Hobi & Ketertarikan' : 'Hobbies & Interests'}
            </h3>
            {basement.hobbies.length === 0 ? (
              <p className="mt-2.5 text-sm text-[#A4ACA9]">
                {isId ? 'Belum ada daftar hobi.' : 'No hobbies listed yet.'}
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {basement.hobbies.map((hobby, index) => (
                  <li
                    key={`${index}-${hobby.en.slice(0, 12)}`}
                    className="flex items-start gap-3 text-sm leading-relaxed text-[#E4E2D0]"
                  >
                    <LuChevronRight size={14} className="mt-1 shrink-0 text-[#78D6C6]" aria-hidden="true" />
                    <span>{hobby[locale]}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Favorite Movies & Series */}
          <section className="rounded-[12px] border border-[#6B787B]/35 bg-[#101312] p-5">
            <h3 className="font-industrial text-base font-bold tracking-wide text-[#E4E2D0]">
              {isId ? 'Film & Serial Favorit' : 'Favorite Films & Series'}
            </h3>
            {basement.favoriteMovies.length === 0 ? (
              <p className="mt-2.5 text-sm text-[#A4ACA9]">
                {isId ? 'Belum ada judul favorit.' : 'No titles listed yet.'}
              </p>
            ) : (
              <div className="mt-3.5 flex flex-wrap gap-2.5">
                {basement.favoriteMovies.map((movie, index) => (
                  <span
                    key={`${movie}-${index}`}
                    className="inline-flex min-h-[38px] items-center rounded-full border border-[#6B787B]/55 bg-[#181C1B] px-4 text-sm font-medium text-[#E4E2D0]"
                  >
                    {movie}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Playlist Tracks */}
          <section className="rounded-[12px] border border-[#6B787B]/35 bg-[#101312] p-5">
            <h3 className="font-industrial text-base font-bold tracking-wide text-[#E4E2D0]">
              {isId ? 'Daftar Putar' : 'Playlist Rotation'}
            </h3>
            {basement.playlistTracks.length === 0 ? (
              <p className="mt-2.5 text-sm text-[#A4ACA9]">
                {isId ? 'Daftar putar kosong.' : 'No tracks listed yet.'}
              </p>
            ) : (
              <ol className="mt-3 divide-y divide-[#6B787B]/25">
                {basement.playlistTracks.map((track, index) => {
                  const isPlaying = playingTrack === index;
                  return (
                    <li
                      key={`${track.title}-${track.artist}-${index}`}
                      className="flex items-center gap-4 py-3"
                    >
                      <span className="font-mono-code w-7 text-xs font-semibold text-[#78D6C6] tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#E4E2D0]">
                          {track.title}
                        </p>
                        <p className="truncate text-xs text-[#A4ACA9]">{track.artist}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const next = isPlaying ? null : index;
                          setPlayingTrack(next);
                          labAudioEngine.setBasementBeat(next);
                        }}
                        aria-label={
                          isPlaying
                            ? isId
                              ? `Hentikan ${track.title}`
                              : `Stop ${track.title}`
                            : isId
                              ? `Putar ${track.title}`
                              : `Play ${track.title}`
                        }
                        className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                          isPlaying
                            ? 'border-[#78D6C6] bg-[#78D6C6]/20 text-[#8FE8D9]'
                            : 'border-[#6B787B]/55 bg-[#181C1B] text-[#E4E2D0] hover:border-[#78D6C6]'
                        }`}
                      >
                        {isPlaying ? (
                          <LuSquare size={12} aria-hidden="true" />
                        ) : (
                          <LuPlay size={12} aria-hidden="true" />
                        )}
                        <span>{isPlaying ? (isId ? 'Stop' : 'Stop') : isId ? 'Putar' : 'Play'}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>
      </ModalShell>
    );
  }

  // ========================
  // ARCADE CABINET OVERLAY
  // ========================
  if (activeStation === 'arcade') {
    return (
      <ModalShell
        title="Soap Breaker"
        accentColor="#EC4899"
        onClose={onClose}
        closeLabel={closeLabel}
        maxWidthClass="max-w-xl"
      >
        <SoapBreakerGame isId={isId} />
      </ModalShell>
    );
  }

  // ========================
  // CONTACT BOOTH OVERLAY
  // ========================
  return (
    <ModalShell
      title={meta.label[locale]}
      accentColor="#E05A6D"
      onClose={onClose}
      closeLabel={closeLabel}
      maxWidthClass="max-w-3xl"
    >
      {/* Tabs */}
      <div
        role="tablist"
        aria-label={meta.label[locale]}
        className="mb-6 flex flex-wrap gap-2 border-b border-[#6B787B]/30 pb-3"
      >
        <button
          ref={briefTabRef}
          id="b1-tab-brief"
          type="button"
          role="tab"
          aria-selected={contactTab === 'brief'}
          aria-controls="b1-panel-brief"
          tabIndex={contactTab === 'brief' ? 0 : -1}
          onClick={() => setContactTab('brief')}
          onKeyDown={(e) => handleContactTabKeyDown(e, 'brief')}
          className={`inline-flex min-h-[44px] cursor-pointer items-center rounded-full px-5 text-sm font-semibold transition-colors ${
            contactTab === 'brief'
              ? 'bg-[#8A1C2B] text-[#F5F3E6]'
              : 'border border-[#6B787B]/55 bg-[#0B0D0C] text-[#E4E2D0] hover:border-[#E4E2D0]'
          }`}
        >
          {isId ? 'Tautan & Brief Proyek' : 'Links & Project Brief'}
        </button>
        <button
          ref={guestbookTabRef}
          id="b1-tab-guestbook"
          type="button"
          role="tab"
          aria-selected={contactTab === 'guestbook'}
          aria-controls="b1-panel-guestbook"
          tabIndex={contactTab === 'guestbook' ? 0 : -1}
          onClick={() => setContactTab('guestbook')}
          onKeyDown={(e) => handleContactTabKeyDown(e, 'guestbook')}
          className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors ${
            contactTab === 'guestbook'
              ? 'bg-[#8A1C2B] text-[#F5F3E6]'
              : 'border border-[#6B787B]/55 bg-[#0B0D0C] text-[#E4E2D0] hover:border-[#E4E2D0]'
          }`}
        >
          <span>{isId ? 'Buku Tamu' : 'Guestbook'}</span>
          <span className="font-mono-code text-xs opacity-90 tabular-nums">
            ({entries.length})
          </span>
        </button>
      </div>

      {contactTab === 'brief' ? (
        <div
          id="b1-panel-brief"
          role="tabpanel"
          aria-labelledby="b1-tab-brief"
          className="space-y-6"
        >
          {/* Social links & direct email */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={profile.contacts.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#6B787B]/60 bg-[#0B0D0C] px-4 text-xs font-semibold text-[#E4E2D0] hover:border-[#E05A6D]"
              >
                <GitHubIcon className="h-4 w-4 text-[#E05A6D]" />
                <span>GitHub</span>
              </a>
              <a
                href={profile.contacts.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#6B787B]/60 bg-[#0B0D0C] px-4 text-xs font-semibold text-[#E4E2D0] hover:border-[#E05A6D]"
              >
                <LinkedInIcon className="h-4 w-4 text-[#E05A6D]" />
                <span>LinkedIn</span>
              </a>
              <a
                href={profile.contacts.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[#6B787B]/60 bg-[#0B0D0C] px-4 text-xs font-semibold text-[#E4E2D0] hover:border-[#E05A6D]"
              >
                <InstagramIcon className="h-4 w-4 text-[#E05A6D]" />
                <span>{profile.contacts.instagramHandle}</span>
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-[#6B787B]/60 bg-[#0B0D0C] px-4 text-xs font-semibold text-[#E4E2D0] hover:border-[#E05A6D]"
              >
                <MailIcon className="h-4 w-4 text-[#E05A6D]" />
                <span>
                  {copiedEmail
                    ? isId
                      ? 'Email Tersalin'
                      : 'Email Copied'
                    : profile.contacts.email}
                </span>
              </button>
            </div>
          </div>

          {/* Project Inquiry Form matching /api/inquiry contract */}
          <form
            onSubmit={handleInquirySubmit}
            noValidate
            className="space-y-4 rounded-[12px] border border-[#6B787B]/40 bg-[#101312] p-4 sm:p-5"
          >
            <h3 className="font-industrial text-base font-bold text-[#E4E2D0]">
              {isId ? 'Formulir Brief Proyek' : 'Project Inquiry'}
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="b1-inquiry-name"
                  className="block text-xs font-semibold text-[#E4E2D0]"
                >
                  {isId ? 'Nama' : 'Name'} *
                </label>
                <input
                  id="b1-inquiry-name"
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder={isId ? 'Nama Anda' : 'Your name'}
                  className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#6B787B]/60 bg-[#0B0D0C] px-3 text-sm text-[#E4E2D0] placeholder:text-[#8E9693]"
                />
              </div>
              <div>
                <label
                  htmlFor="b1-inquiry-email"
                  className="block text-xs font-semibold text-[#E4E2D0]"
                >
                  Email *
                </label>
                <input
                  id="b1-inquiry-email"
                  type="email"
                  required
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#6B787B]/60 bg-[#0B0D0C] px-3 text-sm text-[#E4E2D0] placeholder:text-[#8E9693]"
                />
              </div>
              <div>
                <label
                  htmlFor="b1-inquiry-org"
                  className="block text-xs font-semibold text-[#E4E2D0]"
                >
                  {isId ? 'Instansi / Bisnis' : 'Company / Org'}
                </label>
                <input
                  id="b1-inquiry-org"
                  type="text"
                  value={companyOrOrg}
                  onChange={(e) => setCompanyOrOrg(e.target.value)}
                  placeholder={isId ? 'Opsional' : 'Optional'}
                  className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#6B787B]/60 bg-[#0B0D0C] px-3 text-sm text-[#E4E2D0] placeholder:text-[#8E9693]"
                />
              </div>
              <div>
                <label
                  htmlFor="b1-inquiry-timeline"
                  className="block text-xs font-semibold text-[#E4E2D0]"
                >
                  Timeline
                </label>
                <input
                  id="b1-inquiry-timeline"
                  type="text"
                  value={timelineTarget}
                  onChange={(e) => setTimelineTarget(e.target.value)}
                  placeholder={isId ? 'Opsional' : 'Optional'}
                  className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#6B787B]/60 bg-[#0B0D0C] px-3 text-sm text-[#E4E2D0] placeholder:text-[#8E9693]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="b1-inquiry-service"
                className="block text-xs font-semibold text-[#E4E2D0]"
              >
                {isId ? 'Layanan' : 'Service'} *
              </label>
              <select
                id="b1-inquiry-service"
                required
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
                className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#6B787B]/60 bg-[#0B0D0C] px-3 text-sm text-[#E4E2D0]"
              >
                <option value="">
                  {isId ? 'Pilih layanan...' : 'Select service...'}
                </option>
                {services.map((srv) => (
                  <option key={srv.code} value={srv.title[locale]}>
                    {srv.title[locale]}
                  </option>
                ))}
                <option value="Recruitment / HR">
                  {isId ? 'Rekrutmen / HRD' : 'Recruitment / HR'}
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="b1-inquiry-summary"
                className="block text-xs font-semibold text-[#E4E2D0]"
              >
                {isId ? 'Ringkasan Brief' : 'Project Summary'} *
              </label>
              <textarea
                id="b1-inquiry-summary"
                rows={4}
                required
                value={projectSummary}
                onChange={(e) => setProjectSummary(e.target.value)}
                placeholder={
                  isId
                    ? 'Jelaskan kebutuhan proyek atau posisi kerja (min. 15 karakter)...'
                    : 'Describe project scope or role details (min. 15 characters)...'
                }
                className="mt-1.5 w-full rounded-[10px] border border-[#6B787B]/60 bg-[#0B0D0C] p-3 text-sm text-[#E4E2D0] placeholder:text-[#8E9693]"
              />
            </div>

            {inquiryFeedback.type !== 'idle' && (
              <div
                role={inquiryFeedback.type === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                className={`rounded-[10px] border p-3.5 text-sm ${
                  inquiryFeedback.type === 'success'
                    ? 'border-[#78D6C6]/60 bg-[#0F1E1B] text-[#E4E2D0]'
                    : inquiryFeedback.type === 'submitting'
                      ? 'border-[#6B787B]/50 bg-[#0B0D0C] text-[#A4ACA9]'
                      : 'border-[#E05A6D]/70 bg-[#221115] text-[#F5F3E6]'
                }`}
              >
                <p>{inquiryFeedback.message}</p>
                {(inquiryFeedback.type === 'fallback' ||
                  inquiryFeedback.type === 'error') && (
                  <a
                    href={buildMailtoHref()}
                    className="mt-3 inline-flex min-h-[44px] items-center rounded-full bg-[#8A1C2B] px-4 text-xs font-semibold text-[#F5F3E6] hover:bg-[#a32234]"
                  >
                    {isId
                      ? `Kirim via Email (${profile.contacts.email})`
                      : `Send via Email (${profile.contacts.email})`}
                  </a>
                )}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={inquiryFeedback.type === 'submitting'}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full bg-[#8A1C2B] px-6 text-sm font-semibold text-[#F5F3E6] transition-colors hover:bg-[#a32234] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {inquiryFeedback.type === 'submitting'
                  ? isId
                    ? 'Mengirim...'
                    : 'Sending...'
                  : isId
                    ? 'Kirim Brief'
                    : 'Send Brief'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div
          id="b1-panel-guestbook"
          role="tabpanel"
          aria-labelledby="b1-tab-guestbook"
          className="space-y-6"
        >
          {/* Guestbook Submission Form */}
          <form
            onSubmit={handleGuestbookSubmit}
            noValidate
            className="space-y-4 rounded-[12px] border border-[#6B787B]/40 bg-[#101312] p-4 sm:p-5"
          >
            <h3 className="font-industrial text-base font-bold text-[#E4E2D0]">
              {isId ? 'Tinggalkan Pesan' : 'Sign the Guestbook'}
            </h3>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="b1-gb-name"
                  className="text-xs font-semibold text-[#E4E2D0]"
                >
                  {isId ? 'Nama' : 'Name'} *
                </label>
                <span className="font-mono-code text-[11px] text-[#A4ACA9] tabular-nums">
                  {gbName.length}/80
                </span>
              </div>
              <input
                id="b1-gb-name"
                type="text"
                maxLength={80}
                required
                value={gbName}
                onChange={(e) => setGbName(e.target.value)}
                placeholder={isId ? 'Nama atau panggilan Anda' : 'Your name or handle'}
                className="mt-1.5 min-h-[44px] w-full rounded-[10px] border border-[#6B787B]/60 bg-[#0B0D0C] px-3 text-sm text-[#E4E2D0] placeholder:text-[#8E9693]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="b1-gb-message"
                  className="text-xs font-semibold text-[#E4E2D0]"
                >
                  {isId ? 'Pesan' : 'Message'} *
                </label>
                <span className="font-mono-code text-[11px] text-[#A4ACA9] tabular-nums">
                  {gbMessage.length}/500
                </span>
              </div>
              <textarea
                id="b1-gb-message"
                rows={3}
                maxLength={500}
                required
                value={gbMessage}
                onChange={(e) => setGbMessage(e.target.value)}
                placeholder={
                  isId
                    ? 'Tulis catatan singkat untuk dinding Basement...'
                    : 'Leave a quick note for the Basement wall...'
                }
                className="mt-1.5 w-full rounded-[10px] border border-[#6B787B]/60 bg-[#0B0D0C] p-3 text-sm text-[#E4E2D0] placeholder:text-[#8E9693]"
              />
            </div>

            {gbFeedback.type !== 'idle' && (
              <div
                role={gbFeedback.type === 'error' ? 'alert' : 'status'}
                aria-live="polite"
                className={`rounded-[10px] border p-3 text-sm ${
                  gbFeedback.type === 'success'
                    ? 'border-[#78D6C6]/60 bg-[#0F1E1B] text-[#E4E2D0]'
                    : gbFeedback.type === 'submitting'
                      ? 'border-[#6B787B]/50 bg-[#0B0D0C] text-[#A4ACA9]'
                      : 'border-[#E05A6D]/70 bg-[#221115] text-[#F5F3E6]'
                }`}
              >
                {gbFeedback.message}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={gbFeedback.type === 'submitting'}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full bg-[#8A1C2B] px-6 text-sm font-semibold text-[#F5F3E6] transition-colors hover:bg-[#a32234] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {gbFeedback.type === 'submitting'
                  ? isId
                    ? 'Mengirim...'
                    : 'Posting...'
                  : isId
                    ? 'Kirim Pesan'
                    : 'Post Entry'}
              </button>
            </div>
          </form>

          {/* Guestbook Entries List */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-industrial text-base font-bold text-[#E4E2D0]">
                {isId ? 'Catatan Pengunjung' : 'Visitor Wall'}
              </h3>
              <button
                type="button"
                onClick={() => void fetchGuestbook()}
                disabled={guestbookLoading}
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-[#6B787B]/55 bg-[#0B0D0C] px-4 text-xs font-semibold text-[#E4E2D0] hover:border-[#E4E2D0] disabled:opacity-60"
              >
                {guestbookLoading
                  ? isId
                    ? 'Memuat...'
                    : 'Loading...'
                  : isId
                    ? 'Muat Ulang'
                    : 'Refresh'}
              </button>
            </div>

            {guestbookLoadError && (
              <p role="alert" className="mt-3 text-sm text-[#E05A6D]">
                {guestbookLoadError}
              </p>
            )}

            {!guestbookLoading && !guestbookLoadError && entries.length === 0 ? (
              <p className="mt-4 rounded-[12px] border border-[#6B787B]/30 bg-[#101312] p-5 text-sm text-[#A4ACA9]">
                {isId
                  ? 'Belum ada pesan di buku tamu. Jadilah yang pertama menulis.'
                  : 'No guestbook entries yet. Be the first to leave a mark.'}
              </p>
            ) : (
              <ul className="mt-3 space-y-3">
                {entries.map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-[12px] border border-[#6B787B]/35 bg-[#101312] p-4"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-[#E4E2D0]">
                        {entry.name}
                      </span>
                      <span className="font-mono-code text-[11px] text-[#A4ACA9] tabular-nums">
                        {formatGuestbookDate(entry.createdAt, locale)}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed break-words whitespace-pre-wrap text-[#D8D6C0]">
                      {entry.message}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </ModalShell>
  );
}
