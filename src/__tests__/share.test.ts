import { describe, expect, it } from 'vitest';
import { STICKERS_BY_EDITION } from '../data/stickers';
import { collectionKey } from '../lib/collection';
import {
  buildShareList, compactCodes, expandToken, matchLists, parseShareSearch, shareSearch, shareText,
} from '../lib/share';
import type { CollectionMap, StickerNumber } from '../types';

const own = (editionId: string, entries: Array<[StickerNumber, number]>): CollectionMap =>
  Object.fromEntries(entries.map(([n, d]) => [
    collectionKey(editionId, n),
    { stickerEditionId: editionId, stickerNumber: n, owned: true, duplicates: d },
  ]));

describe('compactCodes / expandToken', () => {
  it('regroupe les numéros consécutifs', () => {
    expect(compactCodes([1, 2, 3, 5, 6, 9])).toEqual(['1-3', '5', '6', '9']);
  });
  it('regroupe les codes texte par préfixe', () => {
    expect(compactCodes(['MEX1', 'MEX2', 'MEX3', 'RSA1', 'FWC1'])).toEqual(['MEX1-3', 'RSA1', 'FWC1']);
  });
  it('garde les zéros de tête', () => {
    expect(compactCodes(['00', 'FWC1'])).toEqual(['00', 'FWC1']);
    expect(expandToken('00')).toEqual(['00']);
  });
  it('déroule une plage', () => {
    expect(expandToken('MEX4-6')).toEqual(['MEX4', 'MEX5', 'MEX6']);
    expect(expandToken('10-12')).toEqual(['10', '11', '12']);
  });
  it('refuse les plages absurdes', () => {
    expect(expandToken('5-2')).toEqual([]);
    expect(expandToken('1-999999')).toEqual([]);
  });
});

describe('lien de partage', () => {
  it('fait l\'aller-retour manquants + doubles + pseudo', () => {
    const stickers = STICKERS_BY_EDITION['22'];
    const coll = own('22', [[stickers[0].number, 0], [stickers[1].number, 2], [stickers[2].number, 1]]);
    const list = buildShareList('22', coll);
    expect(list.missing).toHaveLength(stickers.length - 3);
    expect(list.dupes.map((d) => d.count)).toEqual([2, 1]);

    const back = parseShareSearch('22', new URLSearchParams(shareSearch(list, 'Kenzo')));
    expect(back?.pseudo).toBe('Kenzo');
    expect(back?.missing.map((s) => s.number)).toEqual(list.missing.map((s) => s.number));
    expect(back?.dupes.map((d) => [d.sticker.number, d.count])).toEqual(list.dupes.map((d) => [d.sticker.number, d.count]));
  });

  it('fait l\'aller-retour sur l\'album 2026 (codes texte) et reste court', () => {
    const list = buildShareList('26', {});
    const search = shareSearch(list);
    expect(search.length).toBeLessThan(1500);
    const back = parseShareSearch('26', new URLSearchParams(search));
    expect(back?.missing.map((s) => s.number)).toEqual(STICKERS_BY_EDITION['26'].map((s) => s.number));
  });

  it('ignore les codes inconnus et les albums inexistants', () => {
    expect(parseShareSearch('zz', new URLSearchParams('m=1'))).toBeNull();
    const back = parseShareSearch('22', new URLSearchParams('m=99999,abc&d=QAT2*500'));
    expect(back?.missing).toEqual([]);
    expect(back?.dupes[0]?.count).toBe(99);
  });
});

describe('texte et correspondances', () => {
  it('produit un texte lisible avec le lien', () => {
    const list = buildShareList('22', own('22', [['QAT2', 3]]));
    const text = shareText(list, 'https://exemple.fr/x');
    expect(text).toContain('Qatar 2022');
    expect(text).toContain('QAT2 (×3)');
    expect(text).toContain('https://exemple.fr/x');
  });

  it('trouve ce que chacun peut donner', () => {
    const a = buildShareList('22', own('22', [['QAT1', 1], ['QAT2', 0]]));
    const b = buildShareList('22', own('22', [['QAT3', 2]]));
    const m = matchLists(a, b);
    expect(m.iCanGive.map((s) => s.number)).toEqual(['QAT1']);
    expect(m.theyCanGive.map((s) => s.number)).toEqual(['QAT3']);
  });
});
