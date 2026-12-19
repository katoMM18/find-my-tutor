import { describe, expect, it } from 'vitest';

import { parsePriceRange } from './lesson';

describe('parsePriceRange', () => {
  it('reads a closed band', () => {
    expect(parsePriceRange('50-100')).toEqual({ minPrice: 50, maxPrice: 100 });
  });

  it('reads open ends', () => {
    expect(parsePriceRange('0-50')).toEqual({ minPrice: undefined, maxPrice: 50 });
    expect(parsePriceRange('300-')).toEqual({ minPrice: 300, maxPrice: undefined });
  });

  it('ignores anything else', () => {
    expect(parsePriceRange(null)).toEqual({});
    expect(parsePriceRange('cheap')).toEqual({});
    expect(parsePriceRange('100-50')).toEqual({});
  });
});
