import type { Locale, PortfolioData, PortfolioItemRecord } from '../data/portfolio';

export const SITE_URL = 'https://www.rasshqa.my.id';
export const DEFAULT_OG_IMAGE = '/images/og-cover.png';

export interface SeoFaqItem {
  question: Record<Locale, string>;
  answer: Record<Locale, string>;
}

export const SEO_FAQS: SeoFaqItem[] = [
  {
    question: {
      id: 'Jasa pembuatan aplikasi apa saja yang tersedia?',
      en: 'What app and web development services are available?',
    },
    answer: {
      id: 'Saya melayani jasa pembuatan aplikasi Android & iOS berbasis Flutter, website company profile, web app custom (Next.js, Astro, Laravel), sistem informasi sekolah atau bisnis, serta REST API dan integrasi database PostgreSQL/MySQL.',
      en: 'I build cross-platform Flutter mobile apps (Android & iOS), business websites, custom web applications (Next.js, Astro, Laravel), school or operations information systems, and REST APIs backed by PostgreSQL or MySQL.',
    },
  },
  {
    question: {
      id: 'Berapa estimasi biaya dan waktu pembuatan aplikasi atau website?',
      en: 'How much does it cost and how long does a project take?',
    },
    answer: {
      id: 'Biaya dan durasi menyesuaikan kompleksitas fitur, tidak memakai paket kaku. Landing page atau company profile biasanya selesai dalam 1 sampai 2 minggu, sedangkan aplikasi mobile Flutter atau web app custom berkisar 3 sampai 8 minggu.',
      en: 'Pricing and timelines match your exact scope rather than rigid packages. Landing pages and company profiles typically take 1 to 2 weeks, while custom Flutter apps or full-stack web systems take 3 to 8 weeks.',
    },
  },
  {
    question: {
      id: 'Teknologi apa yang dipakai untuk membuat aplikasi?',
      en: 'What tech stack do you use to build applications?',
    },
    answer: {
      id: 'Fokus utama saya meliputi Flutter & Dart untuk mobile, TypeScript, Next.js, Astro, dan Laravel untuk web, PostgreSQL & MySQL untuk database, serta deployment cepat di Vercel atau Linux VPS.',
      en: 'My core stack covers Flutter & Dart for mobile, TypeScript, Next.js, Astro, and Laravel for web, PostgreSQL & MySQL for databases, and fast deployments on Vercel or Linux VPS.',
    },
  },
  {
    question: {
      id: 'Apakah melayani jasa pembuatan aplikasi di luar Cianjur?',
      en: 'Do you work with clients outside Cianjur?',
    },
    answer: {
      id: 'Ya. Meski berbasis di Cianjur, Jawa Barat, saya melayani proyek jarak jauh untuk bisnis, sekolah, UMKM, dan startup di seluruh Indonesia maupun internasional.',
      en: 'Yes. Although based in Cianjur, West Java, I collaborate remotely with businesses, schools, and teams across Indonesia and worldwide.',
    },
  },
  {
    question: {
      id: 'Bagaimana cara konsultasi atau mulai proyek?',
      en: 'How can I start a project or request a consultation?',
    },
    answer: {
      id: 'Kirim ringkasan kebutuhan proyek lewat formulir Kontak di halaman ini atau email langsung ke rashqaandrean@gmail.com. Ceritakan fitur utama dan target waktu agar saya bisa membalas dengan estimasi yang jelas.',
      en: 'Send a brief through the Contact form on this page or email rashqaandrean@gmail.com directly. Share your core features and timeline so I can reply with a clear plan and estimate.',
    },
  },
];

export function buildHomeJsonLd(
  data: PortfolioData,
  items: PortfolioItemRecord[],
  locale: Locale,
) {
  const { profile, services, skills } = data;
  const projects = items.filter((item) => item.type === 'PROJECT');

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: 'Rashqa Andrean Fitrah Sulaeman',
        alternateName: ['Rashqa', 'Rasshqa', 'Rasshqa Dev'],
        inLanguage: ['id-ID', 'en-US'],
        description:
          locale === 'id'
            ? 'Portofolio Rashqa Andrean Fitrah Sulaeman, Full Stack & Flutter Developer dari Cianjur yang melayani jasa pembuatan aplikasi dan website.'
            : 'Portfolio of Rashqa Andrean Fitrah Sulaeman, Full Stack & Flutter Developer offering custom mobile app and web development services.',
      },
      {
        '@type': 'Person',
        '@id': `${SITE_URL}/#person`,
        name: profile.fullName,
        alternateName: ['Rashqa', 'Rasshqa'],
        url: SITE_URL,
        image: `${SITE_URL}${DEFAULT_OG_IMAGE}`,
        email: `mailto:${profile.contacts.email}`,
        jobTitle: 'Full Stack & Flutter Mobile Developer',
        description: profile.tagline[locale],
        address: {
          '@type': 'PostalAddress',
          addressLocality: 'Cianjur',
          addressRegion: 'Jawa Barat',
          addressCountry: 'ID',
        },
        alumniOf: {
          '@type': 'EducationalOrganization',
          name: profile.school,
        },
        knowsAbout: skills.map((s) => s.name),
        sameAs: [
          profile.contacts.githubUrl,
          profile.contacts.linkedinUrl,
          profile.contacts.instagramUrl,
        ].filter(Boolean),
      },
      {
        '@type': 'ProfessionalService',
        '@id': `${SITE_URL}/#service`,
        name: 'Rashqa | Jasa Pembuatan Aplikasi & Website',
        url: SITE_URL,
        image: `${SITE_URL}${DEFAULT_OG_IMAGE}`,
        email: profile.contacts.email,
        priceRange: '$$',
        provider: { '@id': `${SITE_URL}/#person` },
        areaServed: [
          { '@type': 'City', name: 'Cianjur' },
          { '@type': 'State', name: 'Jawa Barat' },
          { '@type': 'Country', name: 'Indonesia' },
        ],
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name:
            locale === 'id'
              ? 'Layanan Jasa Pembuatan Aplikasi & Website'
              : 'Mobile App & Web Development Services',
          itemListElement: services.map((service) => ({
            '@type': 'Offer',
            itemOffered: {
              '@type': 'Service',
              name: service.title[locale],
              description: service.summary[locale],
            },
          })),
        },
      },
      {
        '@type': 'ItemList',
        '@id': `${SITE_URL}/#projects`,
        name: locale === 'id' ? 'Portofolio Proyek' : 'Featured Projects',
        itemListElement: projects.slice(0, 8).map((proj, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: locale === 'id' ? proj.titleId : proj.titleEn,
          url: proj.liveUrl || proj.repoUrl || `${SITE_URL}/#works`,
        })),
      },
      {
        '@type': 'FAQPage',
        '@id': `${SITE_URL}/#faq`,
        mainEntity: SEO_FAQS.map((faq) => ({
          '@type': 'Question',
          name: faq.question[locale],
          acceptedAnswer: {
            '@type': 'Answer',
            text: faq.answer[locale],
          },
        })),
      },
    ],
  };
}
