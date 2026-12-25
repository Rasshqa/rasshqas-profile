import { useState, type FormEvent } from 'react';
import type { ProfileData, ServiceItem } from '../data/portfolio';
import { usePreferences } from '../lib/preferences';
import { triggerLabGateway } from './LabGateways';
import { GitHubIcon, InstagramIcon, LinkedInIcon, MailIcon } from './SocialIcons';

interface ContactSceneProps {
  profile: ProfileData;
  services: ServiceItem[];
}

interface SubmitFeedback {
  type: 'idle' | 'submitting' | 'success' | 'fallback' | 'error';
  message: string;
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

  const buildMailtoHref = () => {
    const subject = encodeURIComponent(
      `[Brief] ${serviceType || 'Project'} - ${clientName || 'Client'}`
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFeedback({
      type: 'submitting',
      message: locale === 'id' ? 'Mengirim...' : 'Sending...',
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

      if (payload?.code === 'DB_NOT_CONFIGURED') {
        setFeedback({ type: 'fallback', message: localizedMsg });
        return;
      }

      setFeedback({ type: 'error', message: localizedMsg });
    } catch {
      setFeedback({
        type: 'error',
        message: locale === 'id' ? 'Gagal terhubung ke server.' : 'Network error.',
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
            <p className="font-mono-code text-xs text-[var(--text-muted)]">
              06 // {locale === 'id' ? 'KONTAK & BRIEF' : 'CONTACT & BRIEF'}
            </p>
            <div data-gsap-rule className="mt-2 h-px w-full bg-[var(--border-subtle)]" />
          </div>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 className="font-poster poster-slant text-[clamp(2.4rem,4.8vw,4rem)] leading-[0.92] uppercase text-[var(--text-primary)]">
                {locale === 'id' ? 'MULAI PROYEK' : 'START A PROJECT'}
              </h2>

              <div className="mt-6 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5">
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
                    className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-4 text-xs font-bold uppercase text-[var(--accent-contrast)]"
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
                    className="font-mono-code inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold uppercase text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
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
                    className="font-mono-code inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold uppercase text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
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
                    className="font-mono-code inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3.5 text-xs font-semibold uppercase text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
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
                className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-5 sm:p-7"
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
                    className="mt-4 border border-[var(--border-strong)] bg-[var(--bg-primary)] p-3.5"
                  >
                    <p className="text-sm text-[var(--text-primary)]">{feedback.message}</p>
                    {(feedback.type === 'fallback' || feedback.type === 'error') && (
                      <a
                        href={buildMailtoHref()}
                        className="mt-2.5 inline-flex min-h-[44px] items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-4 text-xs font-bold uppercase text-[var(--accent-contrast)]"
                      >
                        Email ({profile.contacts.email})
                      </a>
                    )}
                  </div>
                )}

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="submit"
                    disabled={feedback.type === 'submitting'}
                    className="inline-flex min-h-[46px] cursor-pointer items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-6 text-xs font-bold tracking-wider uppercase text-[var(--accent-contrast)] disabled:opacity-60"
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
                    Supabase Postgres
                  </span>
                </div>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Iron Trapdoor gateway into /lab */}
      <section
        aria-label={locale === 'id' ? 'Pintu besi menuju Lab & Basement' : 'Iron trapdoor to Lab & Basement'}
        className="no-print border-b border-[var(--border-subtle)] bg-[var(--bg-primary)] py-8 sm:py-10"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => triggerLabGateway('trapdoor')}
            className="tactile-lift group relative flex min-h-[96px] w-full cursor-pointer flex-col items-start justify-between gap-4 border-2 border-[var(--border-strong)] bg-[var(--bg-surface)] px-5 py-5 text-left transition-colors hover:border-[var(--accent)] sm:flex-row sm:items-center sm:px-8"
          >
            {/* Corner hatch bolts */}
            <span aria-hidden="true" className="absolute top-2.5 left-2.5 h-2 w-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-primary)]" />
            <span aria-hidden="true" className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-primary)]" />
            <span aria-hidden="true" className="absolute bottom-2.5 left-2.5 h-2 w-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-primary)]" />
            <span aria-hidden="true" className="absolute right-2.5 bottom-2.5 h-2 w-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-primary)]" />

            <div className="flex items-center gap-4">
              <span
                aria-hidden="true"
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-primary)] text-[var(--accent)] transition-transform duration-200 group-hover:translate-y-0.5"
              >
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="square"
                >
                  <rect x="3" y="4" width="18" height="16" />
                  <path d="M3 10h18" />
                  <path d="M12 13v4M9.5 14.5 12 17l2.5-2.5" />
                </svg>
              </span>
              <div>
                <h2 className="font-industrial text-xl font-bold uppercase text-[var(--text-primary)] group-hover:text-[var(--accent)] sm:text-2xl">
                  {locale === 'id' ? 'Buka Pintu Besi — Turun ke Lab' : 'Open Iron Trapdoor — Enter the Lab'}
                </h2>
                <p className="mt-0.5 text-sm text-[var(--text-muted)]">
                  {locale === 'id'
                    ? 'Jelajahi Superlab 3D, Spiral Carousel, Papan Periodik, dan Basement bawah tanah.'
                    : 'Step inside the 3D Superlab, Spiral Carousel, Periodic Board, and underground Basement.'}
                </p>
              </div>
            </div>

            <span className="font-mono-code inline-flex min-h-[44px] shrink-0 items-center gap-2 border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-4 text-xs font-bold tracking-wider uppercase text-[var(--accent-contrast)]">
              <span>{locale === 'id' ? 'Buka Palka' : 'Open Hatch'}</span>
              <span aria-hidden="true" className="opacity-85">/lab</span>
            </span>
          </button>
        </div>
      </section>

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
