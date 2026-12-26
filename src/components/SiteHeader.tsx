import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { usePreferences } from '../lib/preferences';
import { triggerLabGateway } from './LabGateways';

interface SiteHeaderProps {
  currentPath?: '/' | '/cv' | '/rashqaaa';
}

const SECTION_IDS = ['intro', 'services', 'works', 'stack', 'dossier', 'contact'];

export default function SiteHeader({ currentPath = '/' }: SiteHeaderProps) {
  const { locale, theme, toggleLocale, toggleTheme } = usePreferences();
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('intro');
  const [scrollProgress, setScrollProgress] = useState(0);

  const prefix = currentPath === '/' ? '' : '/';
  const navItems =
    locale === 'id'
      ? [
          { id: 'intro', href: `${prefix}#intro`, label: 'Beranda' },
          { id: 'services', href: `${prefix}#services`, label: 'Layanan' },
          { id: 'works', href: `${prefix}#works`, label: 'Karya' },
          { id: 'stack', href: `${prefix}#stack`, label: 'Stack' },
          { id: 'dossier', href: `${prefix}#dossier`, label: 'Rekam Jejak' },
          { id: 'contact', href: `${prefix}#contact`, label: 'Kontak' },
        ]
      : [
          { id: 'intro', href: `${prefix}#intro`, label: 'Home' },
          { id: 'services', href: `${prefix}#services`, label: 'Services' },
          { id: 'works', href: `${prefix}#works`, label: 'Works' },
          { id: 'stack', href: `${prefix}#stack`, label: 'Stack' },
          { id: 'dossier', href: `${prefix}#dossier`, label: 'Record' },
          { id: 'contact', href: `${prefix}#contact`, label: 'Contact' },
        ];

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  // Scroll progress hairline + active section scroll-spy
  useEffect(() => {
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable > 0) {
        setScrollProgress(Math.min(1, Math.max(0, window.scrollY / scrollable)));
      }
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });

    if (currentPath !== '/') {
      return () => window.removeEventListener('scroll', onScroll);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target.id) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-32% 0px -52% 0px', threshold: 0 }
    );

    SECTION_IDS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => {
      window.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, [currentPath]);

  return (
    <header className="no-print sticky top-0 z-50 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
        <a
          href={currentPath === '/' ? '#intro' : '/'}
          className="group inline-flex min-h-[44px] shrink-0 items-center gap-2.5 py-1 text-[var(--text-primary)]"
        >
          <span
            aria-hidden="true"
            className="font-poster inline-flex h-8 w-8 items-center justify-center border border-[var(--accent-fill)] bg-[var(--accent-fill)] text-base text-[var(--accent-contrast)] transition-transform group-hover:-translate-y-0.5"
          >
            <span className="poster-slant">Ra</span>
          </span>
          <span className="font-poster poster-slant text-lg uppercase">RASHQA</span>
        </a>

        <nav aria-label="Primary Navigation" className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const isActive = currentPath === '/' && activeSection === item.id;
            return (
              <a
                key={item.href}
                href={item.href}
                className={`font-industrial relative inline-flex min-h-[44px] items-center px-3 text-xs font-bold tracking-wider uppercase transition-colors ${
                  isActive
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="nav-active-bar"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute right-2.5 bottom-1.5 left-2.5 h-[2px] bg-[var(--accent)]"
                  />
                )}
              </a>
            );
          })}
          <a
            href="/cv"
            aria-current={currentPath === '/cv' ? 'page' : undefined}
            className={`tactile-lift font-industrial ml-1.5 inline-flex min-h-[40px] items-center border px-3 text-xs font-bold tracking-wider uppercase ${
              currentPath === '/cv'
                ? 'border-[var(--accent-fill)] bg-[var(--accent-fill)] text-[var(--accent-contrast)]'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--accent)]'
            }`}
          >
            CV
          </a>
          <button
            type="button"
            onClick={() => triggerLabGateway('vault')}
            aria-label={locale === 'id' ? 'Masuk ke dunia 3D Lab' : 'Enter the 3D Lab world'}
            className="tactile-lift font-mono-code ml-1 inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 text-[11px] font-semibold tracking-wider uppercase text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            <span>/lab</span>
          </button>
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={locale === 'id' ? 'Switch to English' : 'Ganti ke Bahasa Indonesia'}
            className="tactile-lift font-mono-code inline-flex min-h-[44px] min-w-[48px] cursor-pointer items-center justify-center border border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            {locale === 'id' ? 'ID' : 'EN'}
          </button>

          <button
            type="button"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const x = e.clientX === 0 && e.clientY === 0 ? rect.left + rect.width / 2 : e.clientX;
              const y = e.clientX === 0 && e.clientY === 0 ? rect.top + rect.height / 2 : e.clientY;
              toggleTheme({ x, y });
            }}
            aria-label={theme === 'dark' ? 'Switch to Blanc Mode' : 'Switch to Noir Mode'}
            className="tactile-lift inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-semibold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
          >
            <svg
              aria-hidden="true"
              width="13"
              height="13"
              viewBox="0 0 16 16"
              fill="none"
              className="text-[var(--accent)]"
            >
              <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" />
              <path d="M8 1.5A6.5 6.5 0 0 1 8 14.5Z" fill="currentColor" />
            </svg>
            <span className="hidden sm:inline">{theme === 'dark' ? 'Blanc' : 'Noir'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            className="font-industrial inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 text-xs font-bold tracking-wider uppercase text-[var(--text-primary)] lg:hidden"
          >
            <span>{menuOpen ? (locale === 'id' ? 'Tutup' : 'Close') : 'Menu'}</span>
            <svg
              aria-hidden="true"
              width="15"
              height="15"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
            >
              {menuOpen ? (
                <path d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5" />
              ) : (
                <path d="M2 4.5H14M2 8H14M2 11.5H14" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Hairline Scroll Progress Bar */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full origin-left bg-[var(--accent)]"
        style={{ transform: `scaleX(${scrollProgress})` }}
      />

      <AnimatePresence>
        {menuOpen && (
          <motion.nav
            id="mobile-nav-drawer"
            aria-label="Mobile Navigation"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="overflow-hidden border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] lg:hidden"
          >
            <div className="mx-auto grid max-w-7xl grid-cols-2 gap-1.5 px-4 py-3 sm:px-6">
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`font-industrial flex min-h-[44px] items-center justify-between border px-3.5 text-xs font-bold uppercase ${
                    currentPath === '/' && activeSection === item.id
                      ? 'border-[var(--accent)] bg-[var(--bg-primary)] text-[var(--accent)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)]'
                  }`}
                >
                  <span>{item.label}</span>
                </a>
              ))}
              <a
                href="/cv"
                onClick={() => setMenuOpen(false)}
                className="font-industrial col-span-2 flex min-h-[44px] items-center justify-between border border-[var(--accent-fill)] bg-[var(--accent-fill)] px-3.5 text-xs font-bold uppercase text-[var(--accent-contrast)]"
              >
                <span>CV (PDF)</span>
                <span className="font-mono-code text-[11px]">PRINT</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  triggerLabGateway('vault');
                }}
                className="font-industrial col-span-2 flex min-h-[44px] cursor-pointer items-center justify-between border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3.5 text-xs font-bold uppercase text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                <span>{locale === 'id' ? 'Masuk ke Lab' : 'Enter the Lab'}</span>
                <span className="font-mono-code text-[11px] text-[var(--accent)]">/lab</span>
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
