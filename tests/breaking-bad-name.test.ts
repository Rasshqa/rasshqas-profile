import { describe, expect, it } from 'vitest';
import { splitBreakingBadName } from '../src/lib/breaking-bad-name';

describe('splitBreakingBadName', () => {
  it('splits the default full name into Ra (88) and F (9) lines', () => {
    expect(splitBreakingBadName('Rashqa Andrean Fitrah Sulaeman')).toEqual([
      { symbol: 'Ra', atomicNumber: 88, rest: 'shqa Andrean' },
      { symbol: 'F', atomicNumber: 9, rest: 'itrah Sulaeman' },
    ]);
  });

  it('matches the iconic Breaking Bad symbols Br (35) and Ba (56)', () => {
    expect(splitBreakingBadName('Breaking Bad')).toEqual([
      { symbol: 'Br', atomicNumber: 35, rest: 'eaking' },
      { symbol: 'Ba', atomicNumber: 56, rest: 'd' },
    ]);
  });

  it('handles custom names gracefully including non-symbol leading letters', () => {
    expect(splitBreakingBadName('Alpha')).toEqual([
      { symbol: 'Al', atomicNumber: 13, rest: 'pha' },
    ]);
    expect(splitBreakingBadName('Jovan Doe')).toEqual([
      { symbol: 'J', atomicNumber: 1, rest: 'ovan' },
      { symbol: 'D', atomicNumber: 1, rest: 'oe' },
    ]);
  });
});
