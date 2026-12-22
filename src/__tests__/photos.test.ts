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

  it('chaque photo d’album correspond à un sticker joueur', () => {
    let count = 0;
    for (const [file, map] of Object.entries(FILES)) {
      const id = file.match(/\/(\w+)\.ts$/)![1];
      if (id === 'players') continue;
      const byNumber = new Map(STICKERS_BY_EDITION[id].map((s) => [String(s.number), s]));
      for (const n of Object.keys(map)) {
        expect(byNumber.get(n)?.player?.playerKey, `${id} #${n}`).toBeTruthy();
        count++;
      }
    }
    expect(count).toBeGreaterThan(4000);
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
