import { describe, it, expect } from 'vitest';
import { chunkRows, columnCount } from '../components/VirtualGrid';

describe('grille virtualisée', () => {
  it('calcule le nombre de colonnes', () => {
    expect(columnCount(400, 88, 8)).toBe(4); // 4 × 88 + 3 × 8 = 376 ≤ 400
    expect(columnCount(1056, 88, 8)).toBe(11);
    expect(columnCount(50, 88, 8)).toBe(1);
    expect(columnCount(0, 88, 8)).toBe(1); // pas encore mesuré
    expect(columnCount(800, undefined, 4)).toBe(1); // liste
  });

  it('découpe en lignes, la dernière éventuellement incomplète', () => {
    expect(chunkRows([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
    expect(chunkRows([], 3)).toEqual([]);
  });
});
