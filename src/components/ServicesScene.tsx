import { useEffect, useRef, useState } from 'react';
import type { ServiceItem } from '../data/portfolio';
import { usePreferences } from '../lib/preferences';
import { SEO_FAQS } from '../lib/seo';

interface ServicesSceneProps {
  services: ServiceItem[];
}

export default function ServicesScene({ services }: ServicesSceneProps) {
  const { locale } = usePreferences();
  const [openCode, setOpenCode] = useState<string>(services[0]?.code ?? '01');
  const [openFaqIdx, setOpenFaqIdx] = useState<number>(-1);
  const settleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
      }
    };
  }, []);

  const handleToggle = (code: string) => {
    setOpenCode((prev) => (prev === code ? '' : code));
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      window.dispatchEvent(new CustomEvent('rashqa:layout-settled'));
    }, 230);
  };

  return (
    <section
      id="services"
      data-gsap-reveal
      className="border-b border-[var(--border-subtle)] py-12 sm:py-16 lg:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <div data-gsap-rule className="h-px w-full bg-[var(--border-subtle)]" />
        </div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <h2 className="font-poster poster-slant text-[clamp(2.4rem,4.8vw,4rem)] leading-[0.92] uppercase text-[var(--text-primary)]">
              {locale === 'id' ? 'LAYANAN' : 'SERVICES'}
            </h2>
            <p className="mt-3 text-sm text-[var(--text-muted)]">
              {locale === 'id'
                ? 'Jasa pembuatan aplikasi mobile Flutter, website bisnis, dan sistem backend custom. Biaya menyesuaikan ruang lingkup proyek tanpa paket kaku.'
                : 'Custom Flutter mobile app development, business websites, and backend systems. Pricing depends on your exact scope without fixed packages.'}
            </p>
            <a
              href="#contact"
              className="mt-5 inline-flex min-h-[44px] items-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-5 py-2.5 text-xs font-bold tracking-wider uppercase text-[var(--accent-contrast)]"
            >
              {locale === 'id' ? 'Diskusi Ruang Lingkup' : 'Discuss Scope'}
            </a>
          </div>

          <div className="lg:col-span-8">
            <div
              className="divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]"
              style={{ overflowAnchor: 'none' }}
            >
              {services.map((service) => {
                const isOpen = openCode === service.code;
                const panelId = `service-panel-${service.code}`;
                return (
                  <div key={service.code}>
                    <h3>
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        onClick={() => handleToggle(service.code)}
                        className="flex min-h-[58px] w-full cursor-pointer items-center justify-between gap-4 py-4 text-left transition-colors hover:text-[var(--accent-ink)]"
                      >
                        <span className="flex items-baseline gap-3.5">
                          <span className="font-mono-code text-xs font-semibold tabular-nums text-[var(--accent-ink)]">
                            {service.code}
                          </span>
                          <span className="font-industrial text-lg font-bold uppercase text-[var(--text-primary)] sm:text-xl">
                            {service.title[locale]}
                          </span>
                        </span>
                        <span
                          aria-hidden="true"
                          className="font-mono-code inline-flex h-8 w-8 shrink-0 items-center justify-center border border-[var(--border-strong)] text-sm text-[var(--text-primary)]"
                        >
                          {isOpen ? '-' : '+'}
                        </span>
                      </button>
                    </h3>

                    <div
                      id={panelId}
                      role="region"
                      aria-hidden={!isOpen}
                      className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                        isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="flex flex-col justify-between gap-3 pb-5 pl-8 sm:flex-row sm:items-center sm:pl-9">
                          <p className="text-sm text-[var(--text-muted)]">
                            {service.summary[locale]}
                          </p>
                          <ul className="flex shrink-0 flex-wrap gap-1.5">
                            {service.tags.map((tag) => (
                              <li
                                key={tag}
                                className="font-mono-code border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] text-[var(--text-primary)]"
                              >
                                {tag}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-10 border-t border-[var(--border-subtle)] pt-6">
              <h3 className="font-industrial text-base font-bold uppercase text-[var(--text-primary)]">
                {locale === 'id'
                  ? 'Pertanyaan Umum Jasa Pembuatan Aplikasi'
                  : 'Frequently Asked Questions'}
              </h3>
              <div
                className="mt-3 divide-y divide-[var(--border-subtle)] border-y border-[var(--border-subtle)]"
                style={{ overflowAnchor: 'none' }}
              >
                {SEO_FAQS.map((faq, idx) => {
                  const faqOpen = openFaqIdx === idx;
                  const faqPanelId = `faq-panel-${idx}`;
                  return (
                    <div key={faq.question.en}>
                      <button
                        type="button"
                        aria-expanded={faqOpen}
                        aria-controls={faqPanelId}
                        onClick={() => {
                          setOpenFaqIdx(faqOpen ? -1 : idx);
                          if (settleTimerRef.current !== null) {
                            window.clearTimeout(settleTimerRef.current);
                          }
                          settleTimerRef.current = window.setTimeout(() => {
                            settleTimerRef.current = null;
                            window.dispatchEvent(new CustomEvent('rashqa:layout-settled'));
                          }, 230);
                        }}
                        className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-4 py-3 text-left text-sm font-semibold text-[var(--text-primary)] transition-colors hover:text-[var(--accent-ink)]"
                      >
                        <span>{faq.question[locale]}</span>
                        <span aria-hidden="true" className="font-mono-code shrink-0 text-xs text-[var(--accent-ink)]">
                          {faqOpen ? '-' : '+'}
                        </span>
                      </button>
                      <div
                        id={faqPanelId}
                        role="region"
                        aria-hidden={!faqOpen}
                        className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                          faqOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                        }`}
                      >
                        <div className="overflow-hidden">
                          <p className="pb-4 text-sm leading-relaxed text-[var(--text-muted)]">
                            {faq.answer[locale]}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
