import { Suspense, lazy, useEffect, useRef, useState, type FormEvent } from 'react';
import type { ProfileData, ServiceItem } from '../data/portfolio';
import { usePreferences } from '../lib/preferences';
import { GitHubIcon, InstagramIcon, LinkedInIcon, MailIcon } from './SocialIcons';

const IronHatch3D = lazy(() => import('./IronHatch3D'));

interface ContactSceneProps {
  profile: ProfileData;
  services: ServiceItem[];
}

interface SubmitFeedback {
  type: 'idle' | 'submitting' | 'success' | 'fallback' | 'error';
  message: string;
  steps?: string[];
}

export default function ContactScene({ profile, services }: ContactSceneProps) {
  const { locale } = usePreferences();

  const [clientName, setClientName] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [companyOrOrg, setCompanyOrOrg] = useState('');
  const [serviceType, setServiceType] = useState('');
  const [timelineTarget, setTimelineTarget] = useState('');
  const [projectSummary, setProjectSummary] = useState('');

  const [feedback, setFeedback] = useState<SubmitFeedback>({ type: 'idle', message: '' });
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [shouldLoadHatch, setShouldLoadHatch] = useState(false);
  const hatchSentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const node = hatchSentinelRef.current;
    if (!node || shouldLoadHatch) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoadHatch(true);
          observer.disconnect();
        }
      },
      { rootMargin: '320px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoadHatch]);

  const buildBriefText = () => {
    return [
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
  };

  const buildMailtoHref = () => {
    const subject = encodeURIComponent(
      `[Brief] ${serviceType || 'Project'} - ${clientName || 'Client'}`,
    );
    return `mailto:${profile.contacts.email}?subject=${subject}&body=${encodeURIComponent(buildBriefText())}`;
  };

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(buildBriefText());
      setCopiedBrief(true);
      window.setTimeout(() => setCopiedBrief(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback({
      type: 'submitting',
      message:
        locale === 'id'
          ? `Menyiapkan & mengirim brief "${serviceType || 'Proyek'}" atas nama ${clientName || 'Anda'}...`
          : `Sending "${serviceType || 'Project'}" brief for ${clientName || 'you'}...`,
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
        (locale === 'id' ? 'Gagal memproses formulir.' : 'Failed to submit form.');

      if (response.ok && payload?.ok) {
        setFeedback({ type: 'success', message: localizedMsg });
        setClientName('');
        setClientEmail('');
        setCompanyOrOrg('');
        setServiceType('');
        setTimelineTarget('');
        setProjectSummary('');
        return;
      }

      if (payload?.code === 'DB_NOT_CONFIGURED' || response.status === 503) {
        setFeedback({
          type: 'fallback',
          message:
            locale === 'id'
              ? 'Penyimpanan database belum aktif pada pratinjau ini, jadi brief belum tersimpan otomatis. Teks Anda tetap aman di formulir.'
              : 'Database storage is offline on this preview deployment, so the brief was not saved automatically. Your typed draft is intact below.',
          steps:
            locale === 'id'
              ? [
                  'Tekan "Buka Aplikasi Email" untuk mengirim draf yang sudah terisi otomatis.',
                  'Atau tekan "Salin Brief" untuk menempelkannya ke WhatsApp, LinkedIn, atau email pilihan Anda.',
                ]
              : [
                  'Click "Open Email App" to send this pre-filled brief directly.',
                  'Or click "Copy Brief" to paste it into your email client, LinkedIn, or WhatsApp.',
                ],
        });
        return;
      }

      setFeedback({
        type: 'error',
        message: localizedMsg,
        steps:
          locale === 'id'
            ? [
                'Periksa semua kolom bertanda * (nama, email valid, layanan, dan ringkasan brief).',
                'Tekan "Kirim Brief" lagi, atau gunakan tombol "Buka Aplikasi Email" / "Salin Brief".',
              ]
            : [
                'Double-check every required * field (name, valid email, service, and brief summary).',
                'Click "Send Brief" again, or use "Open Email App" / "Copy Brief" below.',
              ],
      });
    } catch {
      setFeedback({
        type: 'error',
        message:
          locale === 'id'
            ? 'Gagal terhubung ke server. Semua teks Anda tetap tersimpan di formulir.'
            : 'Network error while sending. Your typed draft is still preserved.',
        steps:
          locale === 'id'
            ? [
                'Pastikan koneksi internet aktif lalu tekan "Kirim Brief" lagi.',
                'Atau langsung kirim lewat tombol "Buka Aplikasi Email" / "Salin Brief" di bawah.',
              ]
            : [
                'Check your internet connection and click "Send Brief" again.',
                'Or deliver it right away using "Open Email App" / "Copy Brief" below.',
              ],
      });
    }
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

  return (
    <>
      <section
        id="contact"
        data-gsap-reveal
        className="border-b border-[var(--border-subtle)] py-12 pb-20 sm:py-16 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-6">
            <div data-gsap-rule className="h-px w-full bg-[var(--border-subtle)]" />
          </div>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="font-poster poster-slant text-[clamp(2.4rem,4.8vw,4rem)] leading-[0.92] uppercase text-[var(--text-primary)]">
                {locale === 'id' ? 'MULAI PROYEK' : 'START A PROJECT'}
              </h2>

              <div className="closure-frame mt-6 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5">
                <p className="font-mono-code text-xs text-[var(--text-muted)]">EMAIL</p>
                <p className="font-mono-code mt-1 text-sm font-semibold break-all text-[var(--text-primary)]">
                  {profile.contacts.email}
                </p>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--border-strong)] bg-[var(--bg-primary)] px-4 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
                  >
                    {copiedEmail
                      ? locale === 'id'
                        ? 'Tersalin'
                        : 'Copied'
                      : locale === 'id'
                        ? 'Salin Email'
                        : 'Copy Email'}
                  </button>
                  <a
                    href={`mailto:${profile.contacts.email}`}
                    className="inline-flex min-h-[44px] items-center gap-2 bg-[var(--accent-fill)] px-4 text-xs font-bold uppercase text-[var(--accent-contrast)] hover:opacity-90"
                  >
                    <MailIcon className="h-4 w-4" />
                    <span>{locale === 'id' ? 'Kirim Email' : 'Email'}</span>
                  </a>
                </div>
              </div>

              <ul className="mt-6 flex flex-wrap gap-3">
                <li>
                  <a
                    href={profile.contacts.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono-code inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold uppercase text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-ink)]"
                  >
                    <InstagramIcon className="h-4 w-4 text-[var(--accent)]" />
                    <span>{profile.contacts.instagramHandle}</span>
                  </a>
                </li>
                <li>
                  <a
                    href={profile.contacts.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono-code inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold uppercase text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-ink)]"
                  >
                    <GitHubIcon className="h-4 w-4 text-[var(--accent)]" />
                    <span>GitHub</span>
                  </a>
                </li>
                <li>
                  <a
                    href={profile.contacts.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono-code inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold uppercase text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-ink)]"
                  >
                    <LinkedInIcon className="h-4 w-4 text-[var(--accent)]" />
                    <span>LinkedIn</span>
                  </a>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7">
              <form
                onSubmit={handleSubmit}
                noValidate
                className="closure-frame border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-7"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="inquiry-name"
                      className="block text-xs font-bold uppercase text-[var(--text-primary)]"
                    >
                      {locale === 'id' ? 'Nama' : 'Name'} *
                    </label>
                    <input
                      id="inquiry-name"
                      type="text"
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder={locale === 'id' ? 'Nama Anda' : 'Your Name'}
                      className="mt-1.5 min-h-[44px] w-full scroll-mb-32 border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-email"
                      className="block text-xs font-bold uppercase text-[var(--text-primary)]"
                    >
                      Email *
                    </label>
                    <input
                      id="inquiry-email"
                      type="email"
                      required
                      value={clientEmail}
                      onChange={(e) => setClientEmail(e.target.value)}
                      placeholder="email@example.com"
                      className="mt-1.5 min-h-[44px] w-full scroll-mb-32 border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-org"
                      className="block text-xs font-bold uppercase text-[var(--text-primary)]"
                    >
                      {locale === 'id' ? 'Instansi / Bisnis' : 'Company / Org'}
                    </label>
                    <input
                      id="inquiry-org"
                      type="text"
                      value={companyOrOrg}
                      onChange={(e) => setCompanyOrOrg(e.target.value)}
                      placeholder={locale === 'id' ? 'Opsional' : 'Optional'}
                      className="mt-1.5 min-h-[44px] w-full scroll-mb-32 border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="inquiry-timeline"
                      className="block text-xs font-bold uppercase text-[var(--text-primary)]"
                    >
                      Timeline
                    </label>
                    <input
                      id="inquiry-timeline"
                      type="text"
                      value={timelineTarget}
                      onChange={(e) => setTimelineTarget(e.target.value)}
                      placeholder={locale === 'id' ? 'Opsional' : 'Optional'}
                      className="mt-1.5 min-h-[44px] w-full scroll-mb-32 border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="inquiry-service"
                    className="block text-xs font-bold uppercase text-[var(--text-primary)]"
                  >
                    {locale === 'id' ? 'Layanan' : 'Service'} *
                  </label>
                  <select
                    id="inquiry-service"
                    required
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full scroll-mb-32 border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 text-sm text-[var(--text-primary)]"
                  >
                    <option value="">
                      {locale === 'id' ? 'Pilih layanan...' : 'Select service...'}
                    </option>
                    {services.map((srv) => (
                      <option key={srv.code} value={srv.title[locale]}>
                        {srv.title[locale]}
                      </option>
                    ))}
                    <option value="Recruitment / HR">
                      {locale === 'id' ? 'Rekrutmen / HRD' : 'Recruitment / HR'}
                    </option>
                  </select>
                </div>

                <div className="mt-4">
                  <label
                    htmlFor="inquiry-summary"
                    className="block text-xs font-bold uppercase text-[var(--text-primary)]"
                  >
                    Brief *
                  </label>
                  <textarea
                    id="inquiry-summary"
                    rows={4}
                    required
                    value={projectSummary}
                    onChange={(e) => setProjectSummary(e.target.value)}
                    placeholder={
                      locale === 'id'
                        ? 'Ringkasan kebutuhan proyek atau posisi kerja...'
                        : 'Brief project scope or role details...'
                    }
                    className="mt-1.5 w-full scroll-mb-36 border border-[var(--border-strong)] bg-[var(--bg-primary)] p-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                </div>

                {feedback.type !== 'idle' && (
                  <div
                    role={feedback.type === 'error' ? 'alert' : 'status'}
                    aria-live="polite"
                    className={`mt-4 border p-4 ${
                      feedback.type === 'fallback' || feedback.type === 'error'
                        ? 'border-[var(--accent)] bg-[var(--bg-primary)]'
                        : 'border-[var(--border-strong)] bg-[var(--bg-primary)]'
                    }`}
                  >
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      {feedback.message}
                    </p>
                    {feedback.steps && feedback.steps.length > 0 && (
                      <ol className="mt-2.5 list-decimal space-y-1 pl-5 text-xs leading-relaxed text-[var(--text-muted)]">
                        {feedback.steps.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ol>
                    )}
                    {(feedback.type === 'fallback' || feedback.type === 'error') && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        <a
                          href={buildMailtoHref()}
                          className="inline-flex min-h-[44px] items-center bg-[var(--accent-fill)] px-4 text-xs font-bold uppercase text-[var(--accent-contrast)] hover:opacity-90"
                        >
                          {locale === 'id' ? 'Buka Aplikasi Email' : 'Open Email App'}
                        </a>
                        <button
                          type="button"
                          onClick={handleCopyBrief}
                          className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
                        >
                          {copiedBrief
                            ? locale === 'id'
                              ? 'Brief Tersalin'
                              : 'Brief Copied'
                            : locale === 'id'
                              ? 'Salin Brief'
                              : 'Copy Brief'}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    disabled={feedback.type === 'submitting'}
                    className="inline-flex min-h-[46px] cursor-pointer items-center bg-[var(--accent-fill)] px-6 text-xs font-bold tracking-wider uppercase text-[var(--accent-contrast)] hover:opacity-90 disabled:opacity-60"
                  >
                    {feedback.type === 'submitting'
                      ? locale === 'id'
                        ? 'Mengirim...'
                        : 'Sending...'
                      : locale === 'id'
                        ? 'Kirim Brief'
                        : 'Send Brief'}
                  </button>
                  <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                    {locale === 'id'
                      ? 'Atau kirim email langsung kalau lebih nyaman.'
                      : 'Or email me directly if you prefer.'}
                  </span>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Real 3D Iron Hatch gateway into /lab (lazy-loaded near viewport) */}
      <div ref={hatchSentinelRef}>
        {shouldLoadHatch ? (
          <Suspense
            fallback={
              <div
                id="iron-hatch"
                className="min-h-[420px] border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] sm:min-h-[480px]"
              />
            }
          >
            <IronHatch3D />
          </Suspense>
        ) : (
          <div
            id="iron-hatch"
            className="min-h-[420px] border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] sm:min-h-[480px]"
          />
        )}
      </div>

      <footer className="no-print bg-[var(--bg-primary)] py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <p className="font-mono-code text-xs text-[var(--text-muted)]">
            {profile.fullName} // {profile.location[locale]}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/cv"
              className="font-mono-code inline-flex min-h-[44px] items-center border border-[var(--border-strong)] px-3.5 text-xs font-semibold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              CV
            </a>
            <a
              href="#intro"
              className="font-mono-code inline-flex min-h-[44px] items-center border border-[var(--border-strong)] px-3.5 text-xs uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
            >
              Top
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
