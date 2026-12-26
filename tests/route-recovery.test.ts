import { describe, expect, it } from 'vitest';
import { suggestClosestRoute } from '../src/lib/route-recovery';

describe('suggestClosestRoute', () => {
  it('matches common route aliases and plurals', () => {
    expect(suggestClosestRoute('/labs')?.href).toBe('/lab');
    expect(suggestClosestRoute('/basement')?.href).toBe('/lab');
    expect(suggestClosestRoute('/resume')?.href).toBe('/cv');
    expect(suggestClosestRoute('/projects')?.href).toBe('/#works');
    expect(suggestClosestRoute('/SERVICES/')?.href).toBe('/#services');
    expect(suggestClosestRoute('/books')?.href).toBe('/#dossier');
  });

  it('matches bounded Levenshtein typos', () => {
    expect(suggestClosestRoute('/proects')?.href).toBe('/#works');
    expect(suggestClosestRoute('/skils')?.href).toBe('/#stack');
    expect(suggestClosestRoute('/contac')?.href).toBe('/#contact');
    expect(suggestClosestRoute('/resme')?.href).toBe('/cv');
  });

  it('returns null for unrelated or empty paths', () => {
    expect(suggestClosestRoute('')).toBeNull();
    expect(suggestClosestRoute('/')).toBeNull();
    expect(suggestClosestRoute('/xyz123999')).toBeNull();
    expect(suggestClosestRoute('/totally-unrelated-route-name')).toBeNull();
  });
});
