export type Locale = 'id' | 'en';

export interface BilingualText {
  id: string;
  en: string;
}

export interface ProfileData {
  fullName: string;
  shortName: string;
  elementSymbol: string;
  role: BilingualText;
  tagline: BilingualText;
  school: string;
  major: BilingualText;
  location: BilingualText;
  toeicScore: number;
  photoFrontDefaultUrl: string;
  photoFrontMaskUrl: string;
  photoBackDefaultUrl: string;
  photoBackMaskUrl: string;
  contacts: {
    email: string;
    githubUrl: string;
    githubHandle: string;
    linkedinUrl: string;
    instagramUrl: string;
    instagramHandle: string;
  };
}

export interface ServiceItem {
  code: string;
  title: BilingualText;
  summary: BilingualText;
  tags: string[];
}

export interface ProjectEntry {
  slug: string;
  isPlaceholder: boolean;
  title: BilingualText;
  role: BilingualText;
  summary: BilingualText;
  stack: string[];
  repoUrl?: string;
  liveUrl?: string;
}

export interface SkillItem {
  id: string;
  iconKey: string;
  capLabel: string;
  hotkey: string;
  name: string;
  category: BilingualText;
  status: 'core' | 'learning';
  capBg: string;
  capText: string;
  summary: BilingualText;
}

export interface BookWork {
  year: string;
  title: string;
  program: string;
  coverUrl?: string;
  synopsis: BilingualText;
}

export interface TrackRecordItem {
  year: string;
  category: 'leadership' | 'debate' | 'academic' | 'speaking';
  title: BilingualText;
  organization: BilingualText;
  docImageUrl?: string;
  docLinkUrl?: string;
  docCaption?: BilingualText;
}

export type ItemType = 'PROJECT' | 'CERTIFICATE';

export interface PortfolioItemRecord {
  id: string;
  slug: string;
  type: ItemType;
  isFeatured: boolean;
  titleEn: string;
  titleId: string;
  roleEn: string;
  roleId: string;
  descEn: string;
  descId: string;
  techStack: string[];
  thumbUrl: string | null;
  imageUrl: string | null;
  liveUrl: string | null;
  repoUrl: string | null;
  issuedDate: string | null;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface UnifiedSkillRecord {
  id: string;
  name: string;
  symbol: string;
  atomicNumber: number;
  level: number | null;
  categoryEn: string;
  categoryId: string;
  summaryEn: string;
  summaryId: string;
  iconKey: string;
  capLabel: string;
  hotkey: string;
  status: 'core' | 'learning';
  capBg: string;
  capText: string;
  sortOrder: number;
}

export interface GuestbookRecord {
  id: string;
  name: string;
  message: string;
  createdAt: Date;
}

export interface BasementProfilePayload {
  bioPersonal: BilingualText;
  rules: BilingualText[];
  hobbies: BilingualText[];
  favoriteMovies: string[];
  playlistTracks: Array<{ title: string; artist: string }>;
  hologramCutoutUrl: string;
  subliminalImageUrl: string | null;
}

export interface PortfolioData {
  profile: ProfileData;
  services: ServiceItem[];
  projects: ProjectEntry[];
  skills: SkillItem[];
  books: BookWork[];
  records: TrackRecordItem[];
  basement: BasementProfilePayload;
}

export const PROFILE: ProfileData = {
  fullName: 'Rashqa Andrean Fitrah Sulaeman',
  shortName: 'Rashqa',
  elementSymbol: 'Ra',
  role: {
    id: 'Full Stack & Mobile Developer',
    en: 'Full Stack & Mobile Developer',
  },
  tagline: {
    id: 'Web kustom, aplikasi mobile Flutter, dan sistem full-stack.',
    en: 'Custom web systems, Flutter mobile apps, and full-stack architecture.',
  },
  school: 'SMK Negeri 1 Cianjur',
  major: {
    id: 'PPLG - RPL',
    en: 'PPLG - Software Engineering',
  },
  location: {
    id: 'Cianjur, Indonesia (UTC+7)',
    en: 'Cianjur, Indonesia (UTC+7)',
  },
  toeicScore: 890,
  photoFrontDefaultUrl: '/images/lanyard-front-1.png',
  photoFrontMaskUrl: '/images/lanyard-front-2.png',
  photoBackDefaultUrl: '/images/profile-1.webp',
  photoBackMaskUrl: '/images/profile-2.webp',
  contacts: {
    email: 'rashqaandrean@gmail.com',
    githubUrl: 'https://github.com/rasshqa',
    githubHandle: '@rasshqa',
    linkedinUrl: 'https://www.linkedin.com/in/rashqa-andrean-fitrah-sulaeman-58041b366/',
    instagramUrl: 'https://www.instagram.com/rasshqa.tsx/',
    instagramHandle: '@rasshqa.tsx',
  },
};

export const SERVICES: ServiceItem[] = [
  {
    code: '01',
    title: {
      id: 'Landing Page Perusahaan & UMKM',
      en: 'Company & Business Landing Pages',
    },
    summary: {
      id: 'Halaman cepat, responsif, dan terstruktur untuk konversi klien.',
      en: 'Fast, responsive promotional pages built to convert visitors.',
    },
    tags: ['Astro', 'Next.js', 'SEO'],
  },
  {
    code: '02',
    title: {
      id: 'Website Custom Beranimasi',
      en: 'Interactive Animated Websites',
    },
    summary: {
      id: 'Animasi GSAP, Motion, Lenis, dan 3D ringan di desktop maupun mobile.',
      en: 'GSAP, Motion, Lenis, and lightweight 3D tuned for desktop and mobile.',
    },
    tags: ['GSAP', 'Motion', 'Three.js'],
  },
  {
    code: '03',
    title: {
      id: 'Web App Full Stack & Sistem Informasi',
      en: 'Full-Stack Web Apps & Systems',
    },
    summary: {
      id: 'Frontend, REST API, autentikasi, database relasional, hingga VPS.',
      en: 'Frontend, API, authentication, relational database, and server setup.',
    },
    tags: ['Next.js', 'Laravel', 'PostgreSQL'],
  },
  {
    code: '04',
    title: {
      id: 'E-Commerce',
      en: 'E-Commerce Platforms',
    },
    summary: {
      id: 'Katalog produk, manajemen stok, transaksi, dan panel admin.',
      en: 'Product catalog, inventory, checkout flow, and admin dashboard.',
    },
    tags: ['Laravel', 'Next.js', 'MySQL'],
  },
  {
    code: '05',
    title: {
      id: 'Aplikasi Mobile (Flutter)',
      en: 'Mobile Apps (Flutter)',
    },
    summary: {
      id: 'Satu basis kode Android & iOS terhubung ke API dan SQLite.',
      en: 'Single Android & iOS codebase synced with REST APIs and SQLite.',
    },
    tags: ['Dart', 'Flutter', 'SQLite'],
  },
  {
    code: '06',
    title: {
      id: 'Perombakan Website Lama',
      en: 'Website Redesign & Rebuild',
    },
    summary: {
      id: 'Perbaikan tampilan, responsivitas mobile, dan migrasi server.',
      en: 'Visual overhaul, mobile layout fixes, and hosting or VPS migration.',
    },
    tags: ['UI Audit', 'Migration', 'VPS'],
  },
];

export const SKILLS: SkillItem[] = [
  {
    id: 'js',
    iconKey: 'js',
    capLabel: 'JS',
    hotkey: '1',
    name: 'JavaScript',
    category: { id: 'Bahasa', en: 'Language' },
    status: 'core',
    capBg: '#1c2224',
    capText: '#e4e2d0',
    summary: {
      id: 'Interaktivitas web, animasi DOM GSAP/Lenis, dan logika API.',
      en: 'Web interactivity, GSAP/Lenis motion, and async API logic.',
    },
  },
  {
    id: 'ts',
    iconKey: 'ts',
    capLabel: 'TS',
    hotkey: '2',
    name: 'TypeScript',
    category: { id: 'Bahasa', en: 'Language' },
    status: 'core',
    capBg: '#1c2224',
    capText: '#e4e2d0',
    summary: {
      id: 'Type-safety penuh dari skema database Drizzle hingga UI.',
      en: 'End-to-end type safety from Drizzle schemas to UI components.',
    },
  },
  {
    id: 'php',
    iconKey: 'php',
    capLabel: 'PHP',
    hotkey: '3',
    name: 'PHP',
    category: { id: 'Bahasa', en: 'Language' },
    status: 'core',
    capBg: '#1c2224',
    capText: '#e4e2d0',
    summary: {
      id: 'Backend sistem informasi, portal web, dan aplikasi bisnis.',
      en: 'Server-side web backends, portals, and business systems.',
    },
  },
  {
    id: 'dart',
    iconKey: 'dart',
    capLabel: 'DART',
    hotkey: '4',
    name: 'Dart',
    category: { id: 'Bahasa', en: 'Language' },
    status: 'core',
    capBg: '#1c2224',
    capText: '#e4e2d0',
    summary: {
      id: 'Pengembangan aplikasi mobile lintas platform bersama Flutter.',
      en: 'Cross-platform mobile development paired with Flutter.',
    },
  },
  {
    id: 'next',
    iconKey: 'next',
    capLabel: 'NEXT',
    hotkey: 'Q',
    name: 'Next.js',
    category: { id: 'Framework', en: 'Framework' },
    status: 'core',
    capBg: '#8a1c2b',
    capText: '#f5f3e6',
    summary: {
      id: 'Aplikasi web React full-stack, SSR, dan dashboard dinamis.',
      en: 'Full-stack React apps, SSR routing, and dynamic dashboards.',
    },
  },
  {
    id: 'flutter',
    iconKey: 'flutter',
    capLabel: 'FLTR',
    hotkey: 'W',
    name: 'Flutter',
    category: { id: 'Framework', en: 'Framework' },
    status: 'core',
    capBg: '#8a1c2b',
    capText: '#f5f3e6',
    summary: {
      id: 'Aplikasi mobile Android & iOS dari satu basis kode.',
      en: 'Native-compiled Android & iOS apps from one codebase.',
    },
  },
  {
    id: 'laravel',
    iconKey: 'laravel',
    capLabel: 'LRVL',
    hotkey: 'E',
    name: 'Laravel',
    category: { id: 'Framework', en: 'Framework' },
    status: 'core',
    capBg: '#8a1c2b',
    capText: '#f5f3e6',
    summary: {
      id: 'Arsitektur MVC, autentikasi, e-commerce, dan REST API.',
      en: 'MVC web architecture, auth, e-commerce, and REST APIs.',
    },
  },
  {
    id: 'astro',
    iconKey: 'astro',
    capLabel: 'ASTR',
    hotkey: 'R',
    name: 'Astro',
    category: { id: 'Framework', en: 'Framework' },
    status: 'core',
    capBg: '#8a1c2b',
    capText: '#f5f3e6',
    summary: {
      id: 'Website berkecepatan tinggi dengan React Three Fiber Islands.',
      en: 'High-speed web delivery with React Three Fiber islands.',
    },
  },
  {
    id: 'go',
    iconKey: 'go',
    capLabel: 'GO',
    hotkey: 'A',
    name: 'Go (Golang)',
    category: { id: 'Backend', en: 'Backend' },
    status: 'learning',
    capBg: '#36464c',
    capText: '#e4e2d0',
    summary: {
      id: 'Layanan backend konkurensi tinggi dan API berlatensi rendah.',
      en: 'High-concurrency backend services and low-latency APIs.',
    },
  },
  {
    id: 'rust',
    iconKey: 'rust',
    capLabel: 'RUST',
    hotkey: 'S',
    name: 'Rust',
    category: { id: 'Sistem', en: 'Systems' },
    status: 'learning',
    capBg: '#36464c',
    capText: '#e4e2d0',
    summary: {
      id: 'Eksplorasi pemrograman sistem aman memori dan performa tinggi.',
      en: 'Learning memory-safe systems programming and tooling.',
    },
  },
  {
    id: 'pg',
    iconKey: 'pg',
    capLabel: 'PG',
    hotkey: 'D',
    name: 'PostgreSQL',
    category: { id: 'Database', en: 'Database' },
    status: 'core',
    capBg: '#36464c',
    capText: '#e4e2d0',
    summary: {
      id: 'Database relasional utama & serverless deployment di Neon.',
      en: 'Primary relational database and serverless Neon Postgres.',
    },
  },
  {
    id: 'mysql',
    iconKey: 'mysql',
    capLabel: 'SQL',
    hotkey: 'F',
    name: 'MySQL / MariaDB',
    category: { id: 'Database', en: 'Database' },
    status: 'core',
    capBg: '#36464c',
    capText: '#e4e2d0',
    summary: {
      id: 'Perancangan relasi tabel dan transaksi pada ekosistem Laravel/VPS.',
      en: 'Relational schemas and transactions on Laravel & VPS.',
    },
  },
  {
    id: 'sqlite',
    iconKey: 'sqlite',
    capLabel: 'SQLT',
    hotkey: 'Z',
    name: 'SQLite',
    category: { id: 'Database', en: 'Database' },
    status: 'core',
    capBg: '#d8d6c0',
    capText: '#0e100f',
    summary: {
      id: 'Penyimpanan lokal offline-first pada aplikasi mobile & web ringan.',
      en: 'Local offline-first storage for mobile and lightweight apps.',
    },
  },
  {
    id: 'vps',
    iconKey: 'vps',
    capLabel: 'VPS',
    hotkey: 'X',
    name: 'Linux VPS',
    category: { id: 'Server', en: 'Server' },
    status: 'core',
    capBg: '#d8d6c0',
    capText: '#0e100f',
    summary: {
      id: 'Konfigurasi server Linux, reverse proxy, SSL, dan deployment mandiri.',
      en: 'Linux server administration, reverse proxy, SSL, and deployment.',
    },
  },
  {
    id: 'vercel',
    iconKey: 'vercel',
    capLabel: 'VRCL',
    hotkey: 'C',
    name: 'Vercel',
    category: { id: 'Cloud', en: 'Cloud' },
    status: 'core',
    capBg: '#d8d6c0',
    capText: '#0e100f',
    summary: {
      id: 'CI/CD otomatis dan fungsi serverless untuk Next.js & Astro.',
      en: 'Automated CI/CD and serverless functions for Next.js & Astro.',
    },
  },
  {
    id: 'hosting',
    iconKey: 'netlify',
    capLabel: 'NTLF',
    hotkey: 'V',
    name: 'Netlify & Hosting',
    category: { id: 'Cloud', en: 'Cloud' },
    status: 'core',
    capBg: '#d8d6c0',
    capText: '#0e100f',
    summary: {
      id: 'Deployment CDN Netlify hingga pengelolaan Shared Hosting klien.',
      en: 'Netlify edge hosting through cPanel and shared hosting.',
    },
  },
];

export const BOOKS: BookWork[] = [
  {
    year: '2024',
    title: 'Paradox',
    program: 'SABUKU, SMK Negeri 1 Cianjur',
    coverUrl: '/images/book-paradox.jpg',
    synopsis: {
      id: 'Penyesalan seseorang yang berharap memutar waktu demi menyelamatkan istrinya, hingga akhirnya belajar merelakan.',
      en: 'Regret of a man wishing to turn back time to save his late wife, until learning to let go.',
    },
  },
  {
    year: '2026',
    title: 'Pada Akhirnya Aku Sendiri',
    program: 'SABUKU, SMK Negeri 1 Cianjur',
    coverUrl: '/images/book-pada-akhirnya-aku-sendiri.jpg',
    synopsis: {
      id: 'Seseorang yang selalu merasa sepi di tengah keramaian, hingga memilih memanipulasi orang sekitar demi mengusir kesepian.',
      en: 'Someone haunted by loneliness amid crowds, turning to manipulation to silence the emptiness.',
    },
  },
];

// Straight-to-the-point verifiable records (no hype or inflated descriptions)
export const TRACK_RECORD: TrackRecordItem[] = [
  {
    year: '2026',
    category: 'academic',
    title: {
      id: 'TOEIC 890 (Tertinggi di Angkatan)',
      en: 'TOEIC 890 (Highest in Cohort)',
    },
    organization: { id: 'SMK Negeri 1 Cianjur', en: 'SMK Negeri 1 Cianjur' },
  },
  {
    year: '2026',
    category: 'leadership',
    title: {
      id: 'Wakil Ketua MPK & Kepanitiaan Sekolah (Acara, K3, Humas)',
      en: 'Vice Chair of Student Council (MPK) & School Committees',
    },
    organization: { id: 'SMK Negeri 1 Cianjur', en: 'SMK Negeri 1 Cianjur' },
  },
  {
    year: '28 Nov 2026',
    category: 'leadership',
    title: {
      id: 'Parlemen Pelajar Isu Lingkungan (Sidang Paripurna)',
      en: 'Student Parliament, Environmental Policy (Plenary Session)',
    },
    organization: { id: 'Gedung DPRD Kabupaten Cianjur', en: 'Cianjur Regional Parliament (DPRD)' },
  },
  {
    year: 'Sep 2026',
    category: 'academic',
    title: {
      id: 'Juara Harapan 2 Olimpiade Pancasila Nasional',
      en: '2nd Honorable Mention, National Pancasila Olympiad',
    },
    organization: { id: 'Tingkat Nasional', en: 'National Level' },
  },
  {
    year: '2024 & 2025',
    category: 'debate',
    title: {
      id: 'Juara 1 Lomba Debat Bulan Bahasa (2x Berturut-turut)',
      en: 'Back-to-Back Champion, Language Month Debate',
    },
    organization: { id: 'Bulan Bahasa', en: 'Language Month Competition' },
  },
  {
    year: '2025',
    category: 'debate',
    title: {
      id: 'Semifinalis Debat Bahasa Inggris ENiGMA XII, Peserta Debat Pentas PAI & HIMAPERSYA',
      en: 'Semifinalist ENiGMA XII English Debate, Participant Pentas PAI & HIMAPERSYA Debate',
    },
    organization: { id: 'Universitas Suryakancana / Kab. Cianjur', en: 'Suryakancana Univ. / Cianjur Regency' },
  },
  {
    year: '2025',
    category: 'speaking',
    title: {
      id: 'MC MPLS, Class Meeting, Penerimaan Tamu Ambalan & Sosialisasi MyRepublic',
      en: 'MC: MPLS, Class Meeting, Scout Guest Reception & MyRepublic Session',
    },
    organization: { id: 'SMK Negeri 1 Cianjur', en: 'SMK Negeri 1 Cianjur' },
  },
];

export const PROJECTS: ProjectEntry[] = [
  {
    slug: 'tastyfood-platform',
    isPlaceholder: false,
    title: {
      id: 'TastyFood Culinary Platform',
      en: 'TastyFood Culinary Platform',
    },
    role: { id: 'Full Stack Developer', en: 'Full Stack Developer' },
    summary: {
      id: 'Platform katalog kuliner & manajemen menu berbasis Laravel dan MySQL.',
      en: 'Culinary catalog and menu management platform built with Laravel and MySQL.',
    },
    stack: ['Laravel', 'MySQL', 'Blade', 'Tailwind CSS'],
    repoUrl: 'https://github.com/rasshqa/tastyfood',
  },
  {
    slug: 'ticketiki-booking',
    isPlaceholder: false,
    title: {
      id: 'Ticketiki Event Booking Engine',
      en: 'Ticketiki Event Booking Engine',
    },
    role: { id: 'Full Stack Developer', en: 'Full Stack Developer' },
    summary: {
      id: 'Sistem pemesanan tiket acara berarsitektur Golang, Next.js, dan Neon Postgres.',
      en: 'Event ticket booking engine engineered with Golang, Next.js, and Neon Postgres.',
    },
    stack: ['Golang', 'Next.js', 'Neon Postgres', 'TypeScript'],
    repoUrl: 'https://github.com/rasshqa',
  },
  {
    slug: 'ldks-registration-portal',
    isPlaceholder: false,
    title: {
      id: 'Portal Registrasi LDKS',
      en: 'LDKS Registration Portal',
    },
    role: { id: 'Full Stack Developer', en: 'Full Stack Developer' },
    summary: {
      id: 'Portal pendaftaran dan verifikasi otomatis peserta LDKS sekolah.',
      en: 'School leadership camp registration and automated participant verification portal.',
    },
    stack: ['Laravel', 'MySQL', 'Tailwind CSS'],
    repoUrl: 'https://github.com/rasshqa',
  },
  {
    slug: 'freellm-proxy-gateway',
    isPlaceholder: false,
    title: {
      id: 'FreeLLM Reverse Proxy Gateway',
      en: 'FreeLLM Reverse Proxy Gateway',
    },
    role: { id: 'Backend Engineer', en: 'Backend Engineer' },
    summary: {
      id: 'Gateway reverse proxy ringan untuk manajemen routing permintaan API dengan Golang.',
      en: 'Lightweight reverse proxy gateway for API request routing built with Golang.',
    },
    stack: ['Golang', 'Linux VPS', 'HTTP Proxy'],
    repoUrl: 'https://github.com/rasshqa',
  },
];

export const DEFAULT_BASEMENT_PROFILE: BasementProfilePayload = {
  bioPersonal: {
    id: 'Siswa PPLG - RPL di SMK Negeri 1 Cianjur yang menulis kode, buku, dan argumen debat. Di atas panggung tampil rapi; di bawah tanah ini tempat semua catatan mentah tentang cara bekerja dan berpikir.',
    en: 'PPLG - Software Engineering student at SMK Negeri 1 Cianjur who ships code, writes books, and competes in debate. Clean delivery upstairs; down here are the unfiltered notes on how I build and think.',
  },
  rules: [
    {
      id: 'Rilis sesuatu yang nyata sebelum bicara tentang teori.',
      en: 'Ship something real before talking theory.',
    },
    {
      id: 'Kode yang mudah dibaca lebih berharga daripada kode yang terlihat pintar.',
      en: 'Readable code outlasts clever code.',
    },
    {
      id: 'Jangan pernah mengarang data, metrik, atau hasil yang tidak bisa dibuktikan.',
      en: 'Never fabricate metrics, scores, or claims you cannot verify.',
    },
  ],
  hobbies: [
    {
      id: 'Menulis fiksi & refleksi singkat (program SABUKU)',
      en: 'Writing fiction & short reflections (SABUKU program)',
    },
    {
      id: 'Debat bahasa Indonesia & Inggris',
      en: 'Indonesian & English parliamentary debate',
    },
    {
      id: 'Public speaking & memandu acara sekolah',
      en: 'Public speaking & hosting school events',
    },
    {
      id: 'Eksplorasi Linux VPS & arsitektur backend',
      en: 'Tinkering with Linux VPS & backend architecture',
    },
  ],
  favoriteMovies: ['Fight Club', 'Breaking Bad', 'Better Call Saul'],
  playlistTracks: [
    { title: 'Where Is My Mind?', artist: 'Pixies' },
    { title: 'Baby Blue', artist: 'Badfinger' },
  ],
  hologramCutoutUrl: '/images/lanyard-front-1.png',
  subliminalImageUrl: null,
};

const SKILL_SYMBOL_MAP: Record<string, string> = {
  js: 'Js',
  ts: 'Ts',
  php: 'Ph',
  dart: 'Dt',
  next: 'Nx',
  flutter: 'Fl',
  laravel: 'Lv',
  astro: 'As',
  go: 'Go',
  rust: 'Rs',
  pg: 'Pg',
  mysql: 'My',
  sqlite: 'Sq',
  vps: 'Lx',
  vercel: 'Vc',
  hosting: 'Nf',
};

export function deriveSkillSymbol(id: string, name: string): string {
  const mapped = SKILL_SYMBOL_MAP[id.toLowerCase()];
  if (mapped) return mapped;
  const letters = (name || id).replace(/[^a-zA-Z]/g, '');
  if (!letters) return 'El';
  if (letters.length === 1) return letters.toUpperCase();
  return `${letters[0].toUpperCase()}${letters[1].toLowerCase()}`;
}

const DEFAULT_SEED_TIMESTAMP = new Date('2026-01-01T00:00:00.000Z');

export const DEFAULT_PORTFOLIO_ITEMS: PortfolioItemRecord[] = PROJECTS.map((project, index) => ({
  id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  slug: project.slug,
  type: 'PROJECT',
  isFeatured: true,
  titleEn: project.title.en,
  titleId: project.title.id,
  roleEn: project.role.en,
  roleId: project.role.id,
  descEn: project.summary.en,
  descId: project.summary.id,
  techStack: [...project.stack],
  thumbUrl: null,
  imageUrl: null,
  liveUrl: project.liveUrl ?? null,
  repoUrl: project.repoUrl ?? null,
  issuedDate: null,
  sortOrder: index,
  createdAt: DEFAULT_SEED_TIMESTAMP,
  updatedAt: DEFAULT_SEED_TIMESTAMP,
}));

export const DEFAULT_UNIFIED_SKILLS: UnifiedSkillRecord[] = SKILLS.map((skill, index) => ({
  id: skill.id,
  name: skill.name,
  symbol: deriveSkillSymbol(skill.id, skill.name),
  atomicNumber: index + 1,
  level: null,
  categoryEn: skill.category.en,
  categoryId: skill.category.id,
  summaryEn: skill.summary.en,
  summaryId: skill.summary.id,
  iconKey: skill.iconKey,
  capLabel: skill.capLabel,
  hotkey: skill.hotkey,
  status: skill.status,
  capBg: skill.capBg,
  capText: skill.capText,
  sortOrder: index,
}));

export const DEFAULT_PORTFOLIO_DATA: PortfolioData = {
  profile: PROFILE,
  services: SERVICES,
  projects: PROJECTS,
  skills: SKILLS,
  books: BOOKS,
  records: TRACK_RECORD,
  basement: DEFAULT_BASEMENT_PROFILE,
};
