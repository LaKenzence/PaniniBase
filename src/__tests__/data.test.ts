import { describe, it, expect } from 'vitest';
import { EDITIONS, STICKERS_BY_EDITION } from '../data/stickers';

describe('données stickers', () => {
  it('pas de doublon de code dans une même édition', () => {
    for (const ed of EDITIONS) {
      const codes = (STICKERS_BY_EDITION[ed.id] ?? []).map((s) => String(s.number));
      const dupes = codes.filter((c, i) => codes.indexOf(c) !== i);
      expect(dupes, `édition ${ed.id}`).toEqual([]);
    }
  });
  it('pas plus de stickers catalogués que le total annoncé', () => {
    for (const ed of EDITIONS) {
      expect((STICKERS_BY_EDITION[ed.id] ?? []).length, `édition ${ed.id}`).toBeLessThanOrEqual(ed.totalStickers);
    }
  });
});
