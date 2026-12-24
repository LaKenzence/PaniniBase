import { describe, it, expect } from 'vitest';
import { expandPhoto, licenseUrl, findPhotoTuple, type PhotoTuple } from '../lib/photos';
import { STICKERS_BY_EDITION, PLAYERS } from '../data/stickers';

const FILES = import.meta.glob<Record<string, PhotoTuple>>('../data/photos/*.ts', { eager: true, import: 'default' });

describe('photos libres (Wikimedia Commons)', () => {
  it('reconstruit l’URL et la page Commons', () => {
    expect(expandPhoto(['t:c/cb/Johan_Cruijff_%281974%29.jpg/500px-Johan_Cruijff_%281974%29.jpg', 'Rob Mieremet', 'CC0'])).toEqual({
      url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/cb/Johan_Cruijff_%281974%29.jpg/500px-Johan_Cruijff_%281974%29.jpg',
      author: 'Rob Mieremet',
      license: 'CC0',
      licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
      source: 'https://commons.wikimedia.org/wiki/File:Johan_Cruijff_%281974%29.jpg',
    });
    expect(expandPhoto(['u:5/5e/Pele.jpg', 'Inconnu', 'Public domain']).url).toBe('https://upload.wikimedia.org/wikipedia/commons/5/5e/Pele.jpg');
  });

  it('déduit le lien de la licence', () => {
    expect(licenseUrl('CC BY-SA 4.0')).toBe('https://creativecommons.org/licenses/by-sa/4.0/');
    expect(licenseUrl('CC BY 3.0 br')).toBe('https://creativecommons.org/licenses/by/3.0/br/');
    expect(licenseUrl('Public domain')).toBe('');
  });

  it('chaque photo d’album correspond à un sticker existant, jamais un écusson', () => {
    let count = 0;
    for (const [file, map] of Object.entries(FILES)) {
      const id = file.match(/\/(\w+)\.ts$/)![1];
      if (id === 'players') continue;
      const byNumber = new Map(STICKERS_BY_EDITION[id].map((s) => [String(s.number), s]));
      for (const n of Object.keys(map)) {
        const sticker = byNumber.get(n);
        expect(sticker, `${id} #${n}`).toBeTruthy();
        expect(sticker!.category, `${id} #${n}`).not.toBe('badge');
        count++;
      }
    }
    expect(count).toBeGreaterThan(5500);
  });

  it('chaque photo a une adresse, un auteur et une licence affichables', () => {
    for (const [file, map] of Object.entries(FILES)) {
      for (const [n, [path, author, license]] of Object.entries(map)) {
        const at = `${file} ${n}`;
        expect(path, at).toMatch(/^[tu]:[0-9a-f]\/[0-9a-f]{2}\/[^?]+$/);
        expect(author.trim(), at).not.toBe('');
        expect(license.trim(), at).not.toBe('');
      }
    }
  });

  it('au moins 9 joueurs sur 10 de l’album 2026 ont une photo', () => {
    const maps = Object.fromEntries(Object.entries(FILES).map(([f, m]) => [f.match(/\/(\w+)\.ts$/)![1], m]));
    const players = STICKERS_BY_EDITION['26'].filter((s) => s.player?.playerKey);
    expect(players.filter((s) => findPhotoTuple(maps, s)).length / players.length).toBeGreaterThan(0.9);
  });

  it('les photos de joueurs connus sont reliées à leur fiche', () => {
    const keys = Object.keys(FILES['../data/photos/players.ts']);
    const known = keys.filter((k) => PLAYERS[k]?.editionIds.length);
    expect(known.length / keys.length).toBeGreaterThan(0.8);
  });

  it('préfère la photo du joueur à celle de l’album, jamais pour un écusson', () => {
    const s = STICKERS_BY_EDITION['18'].find((x) => x.player?.playerKey === 'mbappe')!;
    const maps = { players: { mbappe: ['u:a', 'A', 'CC0'] as PhotoTuple }, '18': { [String(s.number)]: ['u:b', 'B', 'CC0'] as PhotoTuple } };
    expect(findPhotoTuple(maps, s)?.[0]).toBe('u:a');
    expect(findPhotoTuple({ '18': maps['18'] }, s)?.[0]).toBe('u:b');
    const badge = STICKERS_BY_EDITION['18'].find((x) => x.category === 'badge')!;
    expect(findPhotoTuple(maps, badge)).toBeUndefined();
  });
});
