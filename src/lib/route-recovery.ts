export interface RecoverableRoute {
  href: string;
  key: string;
  label: {
    en: string;
    id: string;
  };
  description: {
    en: string;
    id: string;
  };
  aliases: string[];
}

export const SITE_ROUTES: RecoverableRoute[] = [
  {
    href: '/',
    key: 'home',
    label: { en: 'Pro Page (Home)', id: 'Halaman Pro (Beranda)' },
    description: {
      en: 'Overview, 3D lanyard, works, tech stack, and contact brief.',
      id: 'Ringkasan profil, lanyard 3D, karya, tech stack, dan brief proyek.',
    },
    aliases: ['home', 'index', 'profile', 'about', 'bio', 'intro', 'pro', 'beranda', 'tentang'],
  },
  {
    href: '/lab',
    key: 'lab',
    label: { en: 'Lab World (3D)', id: 'Lab World (3D)' },
    description: {
      en: 'Interactive Superlab and Basement explored with Karen.',
      id: 'Superlab dan Basement 3D interaktif yang dijelajahi bersama Karen.',
    },
    aliases: ['lab', 'labs', 'superlab', 'basement', '3d', 'world', 'guestbook', 'arcade', 'soap'],
  },
  {
    href: '/cv',
    key: 'cv',
    label: { en: 'Printable CV', id: 'CV Siap Cetak' },
    description: {
      en: 'Clean A4 resume ready for print or PDF export.',
      id: 'Resume A4 bersih yang siap dicetak atau disimpan ke PDF.',
    },
    aliases: ['cv', 'resume', 'pdf', 'hire', 'curriculum', 'vitae'],
  },
  {
    href: '/#works',
    key: 'works',
    label: { en: 'Works & Certificates', id: 'Proyek & Sertifikat' },
    description: {
      en: 'Pinned Works Rail showcasing projects, certificates, and GitHub stats.',
      id: 'Daftar proyek, sertifikat, dan statistik GitHub langsung.',
    },
    aliases: ['work', 'works', 'project', 'projects', 'portfolio', 'cert', 'certificate', 'certificates', 'github', 'karya', 'proyek', 'sertifikat'],
  },
  {
    href: '/#services',
    key: 'services',
    label: { en: 'Services', id: 'Layanan' },
    description: {
      en: 'Custom web, mobile, and engineering services.',
      id: 'Layanan pengembangan web, mobile, dan rekayasa perangkat lunak.',
    },
    aliases: ['service', 'services', 'layanan', 'pricing', 'scope', 'jasa'],
  },
  {
    href: '/#stack',
    key: 'stack',
    label: { en: 'Tech Stack', id: 'Tech Stack' },
    description: {
      en: 'Interactive 3D mechanical keyboard of core skills.',
      id: 'Papan tombol mekanikal 3D interaktif untuk daftar keahlian.',
    },
    aliases: ['stack', 'skill', 'skills', 'tech', 'tools', 'keyboard', 'keahlian'],
  },
  {
    href: '/#dossier',
    key: 'dossier',
    label: { en: 'Books & Record', id: 'Buku & Prestasi' },
    description: {
      en: 'Published A5 books and documented honors.',
      id: 'Buku A5 terbitan dan arsip dokumentasi prestasi.',
    },
    aliases: ['book', 'books', 'dossier', 'record', 'records', 'award', 'awards', 'honor', 'honors', 'buku', 'prestasi'],
  },
  {
    href: '/#contact',
    key: 'contact',
    label: { en: 'Contact & Project Brief', id: 'Kontak & Brief Proyek' },
    description: {
      en: 'Direct email, social links, and project brief form.',
      id: 'Email langsung, tautan sosial, dan formulir brief proyek.',
    },
    aliases: ['contact', 'contacts', 'email', 'mail', 'brief', 'inquiry', 'kontak', 'hubungi'],
  },
];

function normalizePathToken(pathname: string): string {
  const clean = pathname.trim().toLowerCase().split(/[?#]/)[0] ?? '';
  const stripped = clean.replace(/^\/+|\/+$/g, '');
  if (!stripped) return '';
  const parts = stripped.split('/').filter(Boolean);
  return parts[parts.length - 1] ?? '';
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = new Array<number>(n + 1);
  for (let j = 0; j <= n; j += 1) dp[j] = j;

  for (let i = 1; i <= m; i += 1) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

/**
 * Matches a mistyped pathname against real site routes using alias normalization
 * and bounded Levenshtein distance. Returns `null` when no plausible match exists.
 */
export function suggestClosestRoute(pathname: string): RecoverableRoute | null {
  const token = normalizePathToken(pathname);
  if (!token || token.length > 36) return null;

  // Exact alias match first
  for (const route of SITE_ROUTES) {
    if (route.aliases.includes(token)) {
      return route;
    }
  }

  let bestRoute: RecoverableRoute | null = null;
  let bestScore = Infinity;

  for (const route of SITE_ROUTES) {
    for (const alias of route.aliases) {
      const maxAllowed = alias.length <= 4 ? 1 : alias.length <= 7 ? 2 : 3;
      const dist = levenshtein(token, alias);
      if (dist <= maxAllowed && dist < bestScore) {
        bestScore = dist;
        bestRoute = route;
      }
    }
  }

  return bestRoute;
}
