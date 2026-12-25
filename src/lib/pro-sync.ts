import type {
  Locale,
  PortfolioItemRecord,
  UnifiedSkillRecord,
} from '../data/portfolio';

export interface SplitPortfolioItems {
  projects: PortfolioItemRecord[];
  certificates: PortfolioItemRecord[];
}

export function splitItemsByType(items: PortfolioItemRecord[]): SplitPortfolioItems {
  const projects: PortfolioItemRecord[] = [];
  const certificates: PortfolioItemRecord[] = [];

  for (const item of items) {
    if (item.type === 'CERTIFICATE') {
      certificates.push(item);
    } else {
      projects.push(item);
    }
  }

  return { projects, certificates };
}

export function selectFeaturedProjects(
  items: PortfolioItemRecord[],
  fallbackCount = 4,
): PortfolioItemRecord[] {
  const cap = Math.max(0, fallbackCount);
  const projects = items.filter((item) => item.type === 'PROJECT');
  const featured = projects.filter((item) => item.isFeatured);
  if (featured.length > 0) {
    return featured.slice(0, cap);
  }
  return projects.slice(0, cap);
}

export function getLocalizedItemText(
  item: PortfolioItemRecord,
  field: 'title' | 'role' | 'desc',
  locale: Locale,
): string {
  if (field === 'title') {
    return locale === 'id' ? item.titleId || item.titleEn : item.titleEn || item.titleId;
  }
  if (field === 'role') {
    return locale === 'id' ? item.roleId || item.roleEn : item.roleEn || item.roleId;
  }
  return locale === 'id' ? item.descId || item.descEn : item.descEn || item.descId;
}

export function getLocalizedSkillCategory(skill: UnifiedSkillRecord, locale: Locale): string {
  return locale === 'id'
    ? skill.categoryId || skill.categoryEn
    : skill.categoryEn || skill.categoryId;
}

export function getLocalizedSkillSummary(skill: UnifiedSkillRecord, locale: Locale): string {
  return locale === 'id'
    ? skill.summaryId || skill.summaryEn
    : skill.summaryEn || skill.summaryId;
}

export function hasExplicitSkillLevel(level: number | null | undefined): level is number {
  return typeof level === 'number' && Number.isFinite(level) && level >= 1 && level <= 100;
}

export function formatIssuedDate(iso: string | null | undefined, locale: Locale): string | null {
  if (!iso) return null;
  const trimmed = iso.trim();
  if (!trimmed) return null;

  const dateOnlyMatch = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(trimmed);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = dateOnlyMatch[3] ? Number(dateOnlyMatch[3]) : null;
    if (month >= 1 && month <= 12) {
      const date = new Date(Date.UTC(year, month - 1, day ?? 1));
      try {
        return new Intl.DateTimeFormat(locale === 'id' ? 'id-ID' : 'en-US', {
          year: 'numeric',
          month: 'short',
          ...(day ? { day: 'numeric' } : {}),
          timeZone: 'UTC',
        }).format(date);
      } catch {
        return trimmed;
      }
    }
  }

  return trimmed;
}
