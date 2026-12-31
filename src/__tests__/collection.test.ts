import { describe, it, expect } from 'vitest';
import { collectionKey, parseCollectionJson, toRow } from '../lib/collection';

describe('collectionKey', () => {
  it('distingue les codes 2026 de même numéro', () => {
    expect(collectionKey('26', 'FRA1')).not.toBe(collectionKey('26', 'ARG1'));
  });
  it('donne la même clé pour 12 et "12" (retour Supabase en texte)', () => {
    expect(collectionKey('70', 12)).toBe(collectionKey('70', '12'));
  });
});

describe('parseCollectionJson', () => {
  it('accepte un export valide', () => {
    const json = JSON.stringify({
      '26-FRA10': { stickerEditionId: '26', stickerNumber: 'FRA10', owned: true, duplicates: 2 },
    });
    expect(parseCollectionJson(json)).toEqual({
      '26-FRA10': { stickerEditionId: '26', stickerNumber: 'FRA10', owned: true, duplicates: 2 },
    });
  });
  it('rejette un JSON mal formé', () => {
    expect(parseCollectionJson('{oops')).toBeNull();
  });
  it('rejette un tableau ou une entrée incomplète', () => {
    expect(parseCollectionJson('[]')).toBeNull();
    expect(parseCollectionJson(JSON.stringify({ a: { owned: true } }))).toBeNull();
  });
  it('rejette des doublons négatifs', () => {
    const json = JSON.stringify({ x: { stickerEditionId: '70', stickerNumber: 1, owned: true, duplicates: -3 } });
    expect(parseCollectionJson(json)).toBeNull();
  });
  it('remet les doublons à 0 pour un sticker non possédé', () => {
    const json = JSON.stringify({ x: { stickerEditionId: '70', stickerNumber: 1, owned: false, duplicates: 4 } });
    expect(parseCollectionJson(json)).toEqual({
      '70-1': { stickerEditionId: '70', stickerNumber: 1, owned: false, duplicates: 0 },
    });
  });
});

describe('toRow', () => {
  it('envoie le code en texte à Supabase', () => {
    expect(toRow('u1', { stickerEditionId: '26', stickerNumber: 'FRA10', owned: true, duplicates: 1 }).sticker_number).toBe('FRA10');
    expect(toRow('u1', { stickerEditionId: '70', stickerNumber: 12, owned: true, duplicates: 0 }).sticker_number).toBe('12');
  });
});

describe('missingByAlbum', () => {
  it('ignore les albums non commencés et met le plus rempli en premier', async () => {
    const { missingByAlbum } = await import('../lib/collection');
    const own = (stickerEditionId: string, stickerNumber: string | number) => ({ stickerEditionId, stickerNumber, owned: true, duplicates: 0 });
    const list = missingByAlbum({ '70-1': own('70', 1), '26-FRA1': own('26', 'FRA1'), '26-FRA2': own('26', 'FRA2') });
    expect(list.map((a) => a.editionId)).toEqual(['26', '70']);
    expect(list[0].missing).toHaveLength(978);
    expect(list[0].missing.some((s) => s.number === 'FRA1')).toBe(false);
    expect(missingByAlbum({})).toEqual([]);
  });
});
