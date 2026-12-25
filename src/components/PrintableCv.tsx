import type { PortfolioData } from '../data/portfolio';
import { usePreferences } from '../lib/preferences';

interface PrintableCvProps {
  data: PortfolioData;
}

export default function PrintableCv({ data }: PrintableCvProps) {
  const { locale, toggleLocale } = usePreferences();
  const { profile, services, skills, books, records } = data;

  const coreSkills = skills.filter((s) => s.status === 'core').map((s) => s.name);
  const learningSkills = skills.filter((s) => s.status === 'learning').map((s) => s.name);

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:py-10 print:max-w-none print:p-0">
      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4">
        <a
          href="/"
          className="inline-flex min-h-[44px] items-center border border-[var(--border-strong)] bg-[var(--bg-primary)] px-4 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
        >
          {locale === 'id' ? 'Kembali' : 'Back'}
        </a>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={toggleLocale}
            className="font-mono-code inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            {locale === 'id' ? 'ID / EN' : 'EN / ID'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[44px] cursor-pointer items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-5 text-xs font-bold uppercase text-[var(--accent-contrast)]"
          >
            {locale === 'id' ? 'Cetak / PDF' : 'Print / PDF'}
          </button>
        </div>
      </div>

      <article className="border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 sm:p-10 print:border-0 print:bg-white print:p-0 print:text-black">
        <header className="border-b border-[var(--border-strong)] pb-5 print:border-black">
          <h1 className="font-poster text-4xl uppercase text-[var(--text-primary)] print:text-black">
            {profile.fullName}
          </h1>
          <p className="font-industrial mt-1 text-base font-bold uppercase text-[var(--accent)] print:text-black">
            {profile.role[locale]}
          </p>
          <ul className="font-mono-code mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-[var(--text-muted)] print:text-neutral-700">
            <li>{profile.location[locale]}</li>
            <li>{profile.contacts.email}</li>
            <li>github.com/rasshqa</li>
            <li>TOEIC {profile.toeicScore}</li>
          </ul>
        </header>

        <section className="mt-5">
          <h2 className="font-mono-code text-xs font-bold uppercase text-[var(--accent)] print:text-black">
            {locale === 'id' ? 'Pendidikan' : 'Education'}
          </h2>
          <p className="mt-1.5 text-sm font-semibold text-[var(--text-primary)] print:text-black">
            {profile.school} ({profile.major[locale]})
          </p>
        </section>

        <section className="mt-5">
          <h2 className="font-mono-code text-xs font-bold uppercase text-[var(--accent)] print:text-black">
            Tech Stack
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-primary)] print:text-black">
            <strong>Core:</strong> {coreSkills.join(', ')}
          </p>
          {learningSkills.length > 0 && (
            <p className="mt-1 text-sm text-[var(--text-primary)] print:text-black">
              <strong>Learning:</strong> {learningSkills.join(', ')}
            </p>
          )}
        </section>

        <section className="mt-5">
          <h2 className="font-mono-code text-xs font-bold uppercase text-[var(--accent)] print:text-black">
            {locale === 'id' ? 'Layanan' : 'Services'}
          </h2>
          <ul className="mt-1.5 grid grid-cols-1 gap-1 text-sm text-[var(--text-primary)] sm:grid-cols-2 print:grid-cols-2 print:text-black">
            {services.map((s) => (
              <li key={s.code}>
                {s.code}. {s.title[locale]}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-5">
          <h2 className="font-mono-code text-xs font-bold uppercase text-[var(--accent)] print:text-black">
            {locale === 'id' ? 'Prestasi & Organisasi' : 'Honors & Leadership'}
          </h2>
          <ul className="mt-2 space-y-2">
            {records.map((rec) => (
              <li key={`${rec.year}-${rec.title.id}`} className="flex flex-wrap justify-between gap-2 text-sm">
                <span className="font-medium text-[var(--text-primary)] print:text-black">
                  {rec.title[locale]} ({rec.organization[locale]})
                </span>
                <span className="font-mono-code text-xs text-[var(--text-muted)] print:text-neutral-700">
                  {rec.year}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-5">
          <h2 className="font-mono-code text-xs font-bold uppercase text-[var(--accent)] print:text-black">
            {locale === 'id' ? 'Buku Terpublikasi' : 'Published Books'}
          </h2>
          <ul className="mt-2 space-y-1.5 text-sm text-[var(--text-primary)] print:text-black">
            {books.map((book) => (
              <li key={book.title}>
                <strong>
                  {book.title} ({book.year})
                </strong>{' '}
                [{book.program}]: {book.synopsis[locale]}
              </li>
            ))}
          </ul>
        </section>
      </article>
    </div>
  );
}
