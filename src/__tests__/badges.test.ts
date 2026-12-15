import { describe, it, expect } from 'vitest';
import { computeBadges } from '../lib/badges';
import { EDITIONS, STICKERS_BY_EDITION } from '../data/stickers';
import type { CollectionMap } from '../types';

const own = (pairs: Array<[string, string | number]>, duplicates = 0): CollectionMap =>
  Object.fromEntries(pairs.map(([ed, n]) => [`${ed}-${n}`, { stickerEditionId: ed, stickerNumber: n, owned: true, duplicates }]));
const get = (c: CollectionMap, id: string, trade = false) => computeBadges(c, trade).find((b) => b.id === id)!;

describe('trophées', () => {
  it('collection vide : aucun trophée, avancement à 0', () => {
    const badges = computeBadges({}, false);
    expect(badges.filter((b) => b.earned)).toEqual([]);
    expect(get({}, 'collector').progress).toEqual({ value: 0, goal: 50 });
  });

  it('premier sticker et explorateur', () => {
    const c = own([['70', 1], ['74', 1], ['78', 1], ['82', 1], ['86', 1]]);
    expect(get(c, 'first').earned).toBe(true);
    expect(get(c, 'explorer').earned).toBe(true);
    expect(get(c, 'time').progress).toEqual({ value: 2, goal: 6 }); // années 70 et 80
  });

  it('équipe au complet : écusson et tous les joueurs d’une page', () => {
    const team = STICKERS_BY_EDITION['26'].filter((s) => s.teamName === 'France' && ['badge', 'player', 'shiny'].includes(s.category));
    expect(team.length).toBeGreaterThanOrEqual(5);
    const c = own(team.map((s) => ['26', s.number]));
    expect(get(c, 'team').earned).toBe(true);
    expect(get(own(team.slice(1).map((s) => ['26', s.number])), 'team').earned).toBe(false);
  });

  it('échangeur : annonce d’échange ou 10 doublons', () => {
    expect(get({}, 'trader', true).earned).toBe(true);
    expect(get(own([['26', 'FRA10']], 10), 'trader').earned).toBe(true);
    expect(get(own([['26', 'FRA10']], 3), 'trader').progress).toEqual({ value: 3, goal: 10 });
  });

  it('album complet seulement si toute sa checklist est cochée', () => {
    const all = STICKERS_BY_EDITION['26'].map((s): [string, string | number] => ['26', s.number]);
    const ed = EDITIONS.find((e) => e.id === '26')!;
    expect(get(own(all), 'album').earned).toBe(STICKERS_BY_EDITION['26'].length >= ed.totalStickers);
    expect(get(own(all.slice(1)), 'album').earned).toBe(false);
  });
});
