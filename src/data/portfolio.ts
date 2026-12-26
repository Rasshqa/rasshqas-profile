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

export type LabStationKey =
  | 'reactor'
  | 'periodic'
  | 'desk'
  | 'terminal'
  | 'elevator_l1'
  | 'elevator_b1'
  | 'rules'
  | 'retro'
  | 'contact'
  | 'arcade';

export interface LabStationTextOverride {
  label: BilingualText;
  actionHint: BilingualText;
}

export interface LabWorldContentPayload {
  superlabBadge: string;
  basementBadge: string;
  periodicBoardTitle: string;
  terminalHeader: BilingualText;
  elevatorTitle: string;
  elevatorSubtitle: string;
  basementNeonTitle: string;
  basementNeonSubtitle: string;
  rulesWallTitle: BilingualText;
  arcadeTitle: string;
  arcadeScreenPrompt: string;
  heavyBagLabel: string;
  karenSuperlabLabel: string;
  karenBasementLabel: string;
  stations: Record<LabStationKey, LabStationTextOverride>;
}

export interface BasementPlaylistTrack {
  title: string;
  artist: string;
  spotifyUrl?: string | null;
}

export interface BasementProfilePayload {
  bioPersonal: BilingualText;
  rules: BilingualText[];
  hobbies: BilingualText[];
  favoriteMovies: string[];
  spotifyPlaylistUrl?: string | null;
  playlistTracks: BasementPlaylistTrack[];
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
  lab: LabWorldContentPayload;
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
    id: 'Saya membangun website, aplikasi Flutter, dan sistem backend untuk bisnis maupun sekolah.',
    en: 'I build websites, Flutter mobile apps, and backend systems for businesses and schools.',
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
  photoFrontDefaultUrl: '/images/lanyard-front-1.webp',
  photoFrontMaskUrl: '/images/lanyard-front-2.webp',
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
      id: 'Halaman cepat dan responsif yang jelas dibaca di HP maupun desktop.',
      en: 'Fast, responsive landing pages that read well on phones and desktops.',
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
      id: 'Gerak GSAP, Motion, dan 3D ringan yang tetap halus tanpa bikin berat.',
      en: 'GSAP, Motion, and light 3D that stay smooth without slowing down the page.',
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
      id: 'Frontend, API, login, database relasional, sampai pasang di VPS.',
      en: 'Frontend, API, login, relational database, and getting it running on a VPS.',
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
      id: 'Katalog produk, stok barang, alur belanja, dan dashboard admin.',
      en: 'Product catalog, stock tracking, checkout flow, and an admin panel.',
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
      id: 'Satu kode untuk Android dan iOS, terhubung ke API dan SQLite.',
      en: 'One codebase for Android and iOS, connected to your API and SQLite.',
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
      id: 'Rapikan tampilan lama, perbaiki layout HP, atau pindah hosting ke VPS.',
      en: 'Clean up an outdated site, fix mobile layouts, or move hosting to a VPS.',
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
      id: 'Interaksi halaman, animasi GSAP/Lenis, dan panggilan API.',
      en: 'Page interactions, GSAP/Lenis motion, and API calls.',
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
      id: 'TypeScript dari skema Drizzle sampai komponen UI biar bug cepat ketahuan.',
      en: 'TypeScript from Drizzle schemas up to UI components so bugs show up early.',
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
      id: 'Backend untuk sistem informasi, portal web, dan aplikasi bisnis.',
      en: 'Backends for information systems, web portals, and business apps.',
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
      id: 'Dipakai bareng Flutter untuk bikin aplikasi Android dan iOS.',
      en: 'Paired with Flutter for Android and iOS apps.',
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
    capBg: '#b3192b',
    capText: '#f5f3e6',
    summary: {
      id: 'Web app React, SSR, dan dashboard dengan data dinamis.',
      en: 'React web apps, SSR pages, and data dashboards.',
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
    capBg: '#b3192b',
    capText: '#f5f3e6',
    summary: {
      id: 'Satu kode untuk rilis aplikasi Android dan iOS.',
      en: 'One codebase shipped to both Android and iOS.',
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
    capBg: '#b3192b',
    capText: '#f5f3e6',
    summary: {
      id: 'Routing MVC, autentikasi, toko online, dan REST API.',
      en: 'MVC apps, login flows, online stores, and REST APIs.',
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
    capBg: '#b3192b',
    capText: '#f5f3e6',
    summary: {
      id: 'Website cepat dengan island React dan 3D ringan.',
      en: 'Fast sites using React islands where interactivity is actually needed.',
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
      id: 'Lagi belajar bikin backend API dan proxy ringan pakai Go.',
      en: 'Learning to write small, fast backend APIs and proxies in Go.',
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
      id: 'Lagi mendalami pemrograman sistem yang aman memori.',
      en: 'Exploring memory-safe systems programming and CLI tools.',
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
      id: 'Database relasional utama saya, biasanya di-host di Neon.',
      en: 'My main relational database, usually hosted on Neon.',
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
      id: 'Relasi tabel dan transaksi di proyek Laravel atau VPS.',
      en: 'Table relations and transactions for Laravel and VPS projects.',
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
      id: 'Simpan data lokal di HP supaya aplikasi tetap jalan saat offline.',
      en: 'Local storage on phones so apps keep working offline.',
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
      id: 'Setup server Linux, reverse proxy, SSL, dan deploy mandiri.',
      en: 'Linux setup, reverse proxies, SSL certs, and self-hosted deploys.',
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
      id: 'Deploy otomatis dan fungsi serverless untuk Next.js serta Astro.',
      en: 'Auto-deploys and serverless routes for Next.js and Astro.',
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
      id: 'Deploy lewat Netlify maupun kelola shared hosting milik klien.',
      en: 'Netlify deploys as well as cPanel and shared hosting for clients.',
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
      en: 'A man regrets wishing he could turn back time to save his late wife, until he finally learns to let go.',
    },
  },
  {
    year: '2026',
    title: 'Pada Akhirnya Aku Sendiri',
    program: 'SABUKU, SMK Negeri 1 Cianjur',
    coverUrl: '/images/book-pada-akhirnya-aku-sendiri.jpg',
    synopsis: {
      id: 'Seseorang yang selalu merasa sepi di tengah keramaian, hingga memilih memanipulasi orang sekitar demi mengusir kesepian.',
      en: 'Someone who feels alone even in a crowd, and starts manipulating the people around him to keep the quiet away.',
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
    year: 'Agu 2026',
    category: 'academic',
    title: {
      id: 'Juara Harapan 2 Olimpiade Pancasila Nasional',
      en: '2nd Honorable Mention, National Pancasila Olympiad',
    },
    organization: { id: 'Perkumpulan Pendidik Insan Bangsa (PPIB)', en: 'Perkumpulan Pendidik Insan Bangsa (PPIB)' },
    docImageUrl: '/images/certificates/olimpiade-pancasila-juara-harapan-2.webp',
  },
  {
    year: 'Apr 2026',
    category: 'academic',
    title: {
      id: 'Sertifikasi Dicoding: Web, JavaScript & Front-End',
      en: 'Dicoding Certifications: Web, JavaScript & Front-End',
    },
    organization: { id: 'Dicoding Indonesia', en: 'Dicoding Indonesia' },
    docImageUrl: '/images/certificates/dicoding-frontend-pemula.webp',
    docLinkUrl: 'https://www.dicoding.com/certificates/JMZVO4VY3XN9',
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
      id: 'Peserta Lomba Debat Bahasa Inggris ENIGMA XII',
      en: 'Participant, ENIGMA XII English Debate Competition',
    },
    organization: { id: 'HIMAGIS, FKIP Universitas Suryakancana', en: 'HIMAGIS, FKIP Universitas Suryakancana' },
    docImageUrl: '/images/certificates/enigma-xii-debate.webp',
  },
  {
    year: '25 Okt 2025',
    category: 'debate',
    title: {
      id: 'Peserta Lomba Debat PAI (PENTAS PAI) Kab. Cianjur',
      en: 'Participant, PAI Debate Competition (PENTAS PAI)',
    },
    organization: { id: 'MGMP PAI SMK Kab. Cianjur', en: 'MGMP PAI SMK, Cianjur Regency' },
    docImageUrl: '/images/certificates/pentas-pai-debat.webp',
  },
  {
    year: '30 Sep 2024',
    category: 'academic',
    title: {
      id: 'Tangible Coding Tournament (Demystify Coding)',
      en: 'Tangible Coding Tournament (Demystify Coding)',
    },
    organization: { id: 'UNS, Nelson Mandela University & Leva Foundation', en: 'UNS, Nelson Mandela University & Leva Foundation' },
    docImageUrl: '/images/certificates/tangible-coding-tournament.webp',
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
      id: 'Katalog kuliner dan pengelolaan menu yang dibuat dengan Laravel dan MySQL.',
      en: 'A food catalog and menu management app built with Laravel and MySQL.',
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
      id: 'Aplikasi pemesanan tiket acara pakai Golang, Next.js, dan Neon Postgres.',
      en: 'An event ticket booking app built with Golang, Next.js, and Neon Postgres.',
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
      id: 'Portal pendaftaran dan pengecekan data peserta LDKS di sekolah.',
      en: 'A registration and participant check-in portal for our school leadership camp.',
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
      id: 'Reverse proxy kecil dengan Golang untuk mengatur rute permintaan API.',
      en: 'A small reverse proxy in Go for routing API requests.',
    },
    stack: ['Golang', 'Linux VPS', 'HTTP Proxy'],
    repoUrl: 'https://github.com/rasshqa',
  },
];

export const DEFAULT_BASEMENT_PROFILE: BasementProfilePayload = {
  bioPersonal: {
    id: 'Siswa PPLG - RPL di SMK Negeri 1 Cianjur. Sehari-hari bikin web dan aplikasi, nulis buku di program SABUKU, dan ikut lomba debat. Bagian atas untuk portofolio rapi; lantai bawah ini tempat simpan sisi yang lebih santai.',
    en: 'I study software engineering (PPLG) at SMK Negeri 1 Cianjur. Most days I build web and mobile apps, write fiction through SABUKU, and compete in debate. Upstairs is the neat portfolio; down here is the looser side of things.',
  },
  rules: [
    {
      id: 'Jangan pernah membicarakan Fight Club.',
      en: 'You do not talk about Fight Club.',
    },
    {
      id: 'JANGAN PERNAH membicarakan Fight Club.',
      en: 'You DO NOT talk about Fight Club.',
    },
    {
      id: 'Jika seseorang berteriak "berhenti!", lemas, atau menyerah, pertarungan berakhir.',
      en: 'If someone yells "stop!", goes limp, or taps out, the fight is over.',
    },
    {
      id: 'Hanya dua orang dalam satu pertarungan.',
      en: 'Only two guys to a fight.',
    },
    {
      id: 'Satu pertarungan dalam satu waktu.',
      en: 'One fight at a time, fellas.',
    },
    {
      id: 'Tanpa baju, tanpa sepatu.',
      en: 'No shirts, no shoes.',
    },
    {
      id: 'Pertarungan berlangsung selama diperlukan.',
      en: 'Fights will go on as long as they have to.',
    },
    {
      id: 'Jika ini malam pertamamu di Fight Club, kamu harus bertarung.',
      en: 'If this is your first night at Fight Club, you have to fight.',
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
  spotifyPlaylistUrl: null,
  playlistTracks: [
    {
      title: 'Where Is My Mind?',
      artist: 'Pixies',
      spotifyUrl: 'https://open.spotify.com/track/0KzAbK6nItSqNh8q70tb0K',
    },
    {
      title: 'Baby Blue',
      artist: 'Badfinger',
      spotifyUrl: 'https://open.spotify.com/track/6S3JlDAGk3uu3NtZbPnuhS',
    },
  ],
  hologramCutoutUrl: '/images/lanyard-front-2.webp',
  subliminalImageUrl: null,
};

export const DEFAULT_LAB_CONTENT: LabWorldContentPayload = {
  superlabBadge: 'L1 - SUPERLAB',
  basementBadge: 'B1 - BASEMENT',
  periodicBoardTitle: 'STACK & LANGUAGES',
  terminalHeader: {
    id: 'TERMINAL LAB // ARSIP',
    en: 'LAB TERMINAL // DOSSIER',
  },
  elevatorTitle: 'BASEMENT',
  elevatorSubtitle: 'ELEVATOR',
  basementNeonTitle: 'PAPER ST. SOAP',
  basementNeonSubtitle: 'B1 // FIGHT CLUB BASEMENT',
  rulesWallTitle: {
    id: 'ATURAN FIGHT CLUB',
    en: 'FIGHT CLUB RULES',
  },
  arcadeTitle: 'Soap Breaker',
  arcadeScreenPrompt: 'PLAY SOAP BREAKER',
  heavyBagLabel: 'HEAVY BAG HITS',
  karenSuperlabLabel: 'L1 // KAREN-OS',
  karenBasementLabel: 'B1 // KAREN-OS',
  stations: {
    reactor: {
      label: { en: 'Reactor Core', id: 'Inti Reaktor' },
      actionHint: { en: 'Enter Focus Mode', id: 'Masuk Mode Fokus' },
    },
    periodic: {
      label: { en: 'Periodic Board', id: 'Papan Periodik' },
      actionHint: { en: 'Inspect skills', id: 'Lihat keahlian' },
    },
    desk: {
      label: { en: 'Experiment Desk', id: 'Meja Eksperimen' },
      actionHint: { en: 'Inspect featured work', id: 'Lihat karya unggulan' },
    },
    terminal: {
      label: { en: 'Lab Terminal', id: 'Terminal Lab' },
      actionHint: { en: 'Read dossier & books', id: 'Baca rekam jejak & buku' },
    },
    elevator_l1: {
      label: { en: 'Industrial Elevator', id: 'Lift Industri' },
      actionHint: { en: 'Go to B1 - Basement', id: 'Turun ke B1 - Basement' },
    },
    elevator_b1: {
      label: { en: 'Industrial Elevator', id: 'Lift Industri' },
      actionHint: { en: 'Return to L1 - Superlab', id: 'Naik ke L1 - Superlab' },
    },
    rules: {
      label: { en: 'Rules Wall', id: 'Dinding Aturan' },
      actionHint: { en: 'Read bio & rules', id: 'Baca bio & aturan' },
    },
    retro: {
      label: { en: 'Retro Corner', id: 'Sudut Retro' },
      actionHint: { en: 'Inspect hobbies & media', id: 'Lihat hobi & media' },
    },
    contact: {
      label: { en: 'Contact Booth', id: 'Bilik Kontak' },
      actionHint: { en: 'Links, brief & guestbook', id: 'Tautan, brief & buku tamu' },
    },
    arcade: {
      label: { en: 'Arcade Cabinet', id: 'Mesin Arkade' },
      actionHint: { en: 'Play Soap Breaker', id: 'Main Soap Breaker' },
    },
  },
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

const DEFAULT_CERTIFICATES: PortfolioItemRecord[] = [
  {
    id: '00000000-0000-4000-8000-000000000101',
    slug: 'dicoding-frontend-pemula',
    type: 'CERTIFICATE',
    isFeatured: false,
    titleEn: 'Front-End Web Development for Beginners',
    titleId: 'Belajar Membuat Front-End Web untuk Pemula',
    roleEn: 'Dicoding Indonesia',
    roleId: 'Dicoding Indonesia',
    descEn: 'Completed Dicoding Indonesia front-end web course covering DOM manipulation, events, and web storage. Credential ID: JMZVO4VY3XN9.',
    descId: 'Lulus kelas Dicoding Indonesia tentang manipulasi DOM, event browser, dan penyimpanan lokal. ID Sertifikat: JMZVO4VY3XN9.',
    techStack: ['HTML', 'CSS', 'JavaScript', 'DOM'],
    thumbUrl: '/images/certificates/dicoding-frontend-pemula.webp',
    imageUrl: '/images/certificates/dicoding-frontend-pemula.webp',
    liveUrl: 'https://www.dicoding.com/certificates/JMZVO4VY3XN9',
    repoUrl: null,
    issuedDate: '2026-04-21',
    sortOrder: 4,
    createdAt: DEFAULT_SEED_TIMESTAMP,
    updatedAt: DEFAULT_SEED_TIMESTAMP,
  },
  {
    id: '00000000-0000-4000-8000-000000000102',
    slug: 'dicoding-dasar-js',
    type: 'CERTIFICATE',
    isFeatured: false,
    titleEn: 'JavaScript Programming Fundamentals',
    titleId: 'Belajar Dasar Pemrograman JavaScript',
    roleEn: 'Dicoding Indonesia',
    roleId: 'Dicoding Indonesia',
    descEn: 'Completed Dicoding Indonesia JavaScript fundamentals covering data structures, functional style, OOP, and async code. Credential ID: 2VX304K33XYQ.',
    descId: 'Lulus kelas dasar JavaScript di Dicoding Indonesia mencakup struktur data, OOP, dan pemrograman asinkron. ID Sertifikat: 2VX304K33XYQ.',
    techStack: ['JavaScript', 'ES6', 'Async'],
    thumbUrl: '/images/certificates/dicoding-dasar-js.webp',
    imageUrl: '/images/certificates/dicoding-dasar-js.webp',
    liveUrl: 'https://www.dicoding.com/certificates/2VX304K33XYQ',
    repoUrl: null,
    issuedDate: '2026-04-20',
    sortOrder: 5,
    createdAt: DEFAULT_SEED_TIMESTAMP,
    updatedAt: DEFAULT_SEED_TIMESTAMP,
  },
  {
    id: '00000000-0000-4000-8000-000000000103',
    slug: 'dicoding-dasar-web',
    type: 'CERTIFICATE',
    isFeatured: false,
    titleEn: 'Web Programming Basics',
    titleId: 'Belajar Dasar Pemrograman Web',
    roleEn: 'Dicoding Indonesia',
    roleId: 'Dicoding Indonesia',
    descEn: 'Completed Dicoding Indonesia web basics covering semantic HTML, CSS flexbox, and responsive layouts. Credential ID: KEXLQ1RO0PG2.',
    descId: 'Lulus kelas dasar pemrograman web Dicoding Indonesia mencakup HTML semantik, flexbox, dan tata letak responsif. ID Sertifikat: KEXLQ1RO0PG2.',
    techStack: ['HTML5', 'CSS3', 'Responsive Web'],
    thumbUrl: '/images/certificates/dicoding-dasar-web.webp',
    imageUrl: '/images/certificates/dicoding-dasar-web.webp',
    liveUrl: 'https://www.dicoding.com/certificates/KEXLQ1RO0PG2',
    repoUrl: null,
    issuedDate: '2026-04-15',
    sortOrder: 6,
    createdAt: DEFAULT_SEED_TIMESTAMP,
    updatedAt: DEFAULT_SEED_TIMESTAMP,
  },
  {
    id: '00000000-0000-4000-8000-000000000104',
    slug: 'olimpiade-pancasila-juara-harapan-2',
    type: 'CERTIFICATE',
    isFeatured: false,
    titleEn: '2nd Honorable Mention, National Pancasila Olympiad',
    titleId: 'Juara Harapan 2 Olimpiade Pancasila Nasional',
    roleEn: 'Perkumpulan Pendidik Insan Bangsa (PPIB)',
    roleId: 'Perkumpulan Pendidik Insan Bangsa (PPIB)',
    descEn: 'Awarded 2nd Honorable Mention in the nationwide high school Pancasila Olympiad held by PPIB (No. 003/PP/PP PPIB/VIII/2026).',
    descId: 'Meraih Juara Harapan 2 pada Olimpiade Pancasila tingkat nasional SMA/SMK/MA oleh PPIB (No. 003/PP/PP PPIB/VIII/2026).',
    techStack: ['National Olympiad', 'Civic Education'],
    thumbUrl: '/images/certificates/olimpiade-pancasila-juara-harapan-2.webp',
    imageUrl: '/images/certificates/olimpiade-pancasila-juara-harapan-2.webp',
    liveUrl: null,
    repoUrl: null,
    issuedDate: '2026-08-17',
    sortOrder: 7,
    createdAt: DEFAULT_SEED_TIMESTAMP,
    updatedAt: DEFAULT_SEED_TIMESTAMP,
  },
  {
    id: '00000000-0000-4000-8000-000000000105',
    slug: 'olimpiade-pancasila-finalis-25',
    type: 'CERTIFICATE',
    isFeatured: false,
    titleEn: 'Top 25 Finalist, National Pancasila Olympiad',
    titleId: 'Finalis (25 Besar) Olimpiade Pancasila Nasional',
    roleEn: 'Perkumpulan Pendidik Insan Bangsa (PPIB)',
    roleId: 'Perkumpulan Pendidik Insan Bangsa (PPIB)',
    descEn: 'Qualified for the Top 25 National Finalists in the PPIB Pancasila Olympiad for high school students across Indonesia (No. 002/PP/PP PPIB/VIII/2026).',
    descId: 'Masuk jajaran Finalis 25 Besar tingkat nasional Olimpiade Pancasila SMA/SMK/MA oleh PPIB (No. 002/PP/PP PPIB/VIII/2026).',
    techStack: ['National Finalist', 'PPIB'],
    thumbUrl: '/images/certificates/olimpiade-pancasila-finalis-25.webp',
    imageUrl: '/images/certificates/olimpiade-pancasila-finalis-25.webp',
    liveUrl: null,
    repoUrl: null,
    issuedDate: '2026-08-12',
    sortOrder: 8,
    createdAt: DEFAULT_SEED_TIMESTAMP,
    updatedAt: DEFAULT_SEED_TIMESTAMP,
  },
  {
    id: '00000000-0000-4000-8000-000000000106',
    slug: 'olimpiade-pancasila-peserta',
    type: 'CERTIFICATE',
    isFeatured: false,
    titleEn: 'Participant, National Pancasila Olympiad 2026',
    titleId: 'Peserta Olimpiade Pancasila Tingkat Nasional 2026',
    roleEn: 'Perkumpulan Pendidik Insan Bangsa (PPIB)',
    roleId: 'Perkumpulan Pendidik Insan Bangsa (PPIB)',
    descEn: 'Certificate of participation in the 2026 National Pancasila Olympiad organized by PPIB (No. 003/S/PP PPIB/VIII/2026).',
    descId: 'Sertifikat partisipasi pada Olimpiade Pancasila Tingkat Nasional 2026 oleh PPIB (No. 003/S/PP PPIB/VIII/2026).',
    techStack: ['National Olympiad', 'PPIB'],
    thumbUrl: '/images/certificates/olimpiade-pancasila-peserta.webp',
    imageUrl: '/images/certificates/olimpiade-pancasila-peserta.webp',
    liveUrl: null,
    repoUrl: null,
    issuedDate: '2026-08-05',
    sortOrder: 9,
    createdAt: DEFAULT_SEED_TIMESTAMP,
    updatedAt: DEFAULT_SEED_TIMESTAMP,
  },
  {
    id: '00000000-0000-4000-8000-000000000107',
    slug: 'pentas-pai-debat',
    type: 'CERTIFICATE',
    isFeatured: false,
    titleEn: 'Participant, PAI Debate Competition (PENTAS PAI)',
    titleId: 'Peserta Lomba Debat PAI (LDP) PENTAS PAI',
    roleEn: 'MGMP PAI SMK, Cianjur Regency',
    roleId: 'MGMP PAI SMK Kab. Cianjur',
    descEn: 'Represented SMKN 1 Cianjur in the Cianjur Regency vocational school PAI Debate Competition held at SMKN 1 Cilaku (No. 015.PP/Pst/PENTASPAI.SMK/X/2025).',
    descId: 'Mewakili SMKN 1 Cianjur pada Lomba Debat PAI (LDP) PENTAS PAI SMK tingkat Kabupaten Cianjur di SMKN 1 Cilaku.',
    techStack: ['Debate', 'Public Speaking'],
    thumbUrl: '/images/certificates/pentas-pai-debat.webp',
    imageUrl: '/images/certificates/pentas-pai-debat.webp',
    liveUrl: null,
    repoUrl: null,
    issuedDate: '2025-10-25',
    sortOrder: 10,
    createdAt: DEFAULT_SEED_TIMESTAMP,
    updatedAt: DEFAULT_SEED_TIMESTAMP,
  },
  {
    id: '00000000-0000-4000-8000-000000000108',
    slug: 'enigma-xii-debate',
    type: 'CERTIFICATE',
    isFeatured: false,
    titleEn: 'Participant, ENIGMA XII English Debate Competition',
    titleId: 'Peserta Lomba Debat Bahasa Inggris ENIGMA XII',
    roleEn: 'HIMAGIS, FKIP Universitas Suryakancana',
    roleId: 'HIMAGIS, FKIP Universitas Suryakancana',
    descEn: 'Competed in the ENIGMA XII English Debate Competition hosted by Universitas Suryakancana (No. 061/Pan-ENIGMAXII/HIMAGIS/FKIP-UNSUR/IV/2025).',
    descId: 'Mengikuti Lomba Debat Bahasa Inggris ENIGMA XII yang diselenggarakan HIMAGIS FKIP Universitas Suryakancana.',
    techStack: ['English Debate', 'UNSUR'],
    thumbUrl: '/images/certificates/enigma-xii-debate.webp',
    imageUrl: '/images/certificates/enigma-xii-debate.webp',
    liveUrl: null,
    repoUrl: null,
    issuedDate: '2025-05-03',
    sortOrder: 11,
    createdAt: DEFAULT_SEED_TIMESTAMP,
    updatedAt: DEFAULT_SEED_TIMESTAMP,
  },
  {
    id: '00000000-0000-4000-8000-000000000109',
    slug: 'tangible-coding-tournament',
    type: 'CERTIFICATE',
    isFeatured: false,
    titleEn: 'Tangible Coding Tournament (Demystify Coding)',
    titleId: 'Peserta Tangible Coding Tournament (Demystify Coding)',
    roleEn: 'UNS, Nelson Mandela University & Leva Foundation',
    roleId: 'UNS, Nelson Mandela University & Leva Foundation',
    descEn: 'Certificate of recognition for participating in the Tangible Coding Tournament organized by STEAM Center FKIP UNS with Nelson Mandela University and Leva Foundation.',
    descId: 'Sertifikat pengakuan sebagai peserta Tangible Coding Tournament oleh STEAM Center FKIP UNS bersama Nelson Mandela University dan Leva Foundation.',
    techStack: ['Coding', 'Algorithms', 'UNS'],
    thumbUrl: '/images/certificates/tangible-coding-tournament.webp',
    imageUrl: '/images/certificates/tangible-coding-tournament.webp',
    liveUrl: null,
    repoUrl: null,
    issuedDate: '2024-09-30',
    sortOrder: 12,
    createdAt: DEFAULT_SEED_TIMESTAMP,
    updatedAt: DEFAULT_SEED_TIMESTAMP,
  },
];

export const DEFAULT_PORTFOLIO_ITEMS: PortfolioItemRecord[] = [
  ...PROJECTS.map((project, index) => ({
    id: `00000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
    slug: project.slug,
    type: 'PROJECT' as const,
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
  })),
  ...DEFAULT_CERTIFICATES,
];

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
  lab: DEFAULT_LAB_CONTENT,
};
