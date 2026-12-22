import { describe, it, expect } from 'vitest';
import { mkBadge, mkPlayer, mkSpecial } from '../data/helpers';
import {
  closestTeams, computeEditionBreakdown, gainSince, historySeries, recordSnapshot, snapshotOf, MAX_SNAPSHOTS,
  type ProgressSnapshot,
} from '../lib/stats';
import type { CollectionMap, StickerNumber } from '../types';

const stickers = [
  mkBadge('26', 'FRA1', 'France', '🇫🇷', 'fr'),
  mkPlayer('26', 'FRA2', 'A', 'France', '🇫🇷', 'fr', 'Gardien', 1, 'X'),
  mkPlayer('26', 'FRA3', 'B', 'France', '🇫🇷', 'fr', 'Attaquant', 9, 'X', undefined, true),
  mkBadge('26', 'ARG1', 'Argentine', '🇦🇷', 'ar'),
  mkPlayer('26', 'ARG2', 'C', 'Argentine', '🇦🇷', 'ar', 'Attaquant', 10, 'Y'),
  mkSpecial('26', 'FWC1', 'Trophée', 'special', 'FIFA', '🏆', 'us'),
];

const own = (entries: Array<[StickerNumber, number?]>): CollectionMap =>
  Object.fromEntries(entries.map(([n, d = 0]) => [`26-${n}`, { stickerEditionId: '26', stickerNumber: n, owned: true, duplicates: d }]));

describe('computeEditionBreakdown', () => {
  const c = own([['FRA1'], ['FRA2', 2], ['ARG2', 1]]);
  const s = computeEditionBreakdown('26', stickers, c, 10);

  it('compte possédés, manquants, doublons et pourcentage sur le total de l\'album', () => {
    expect(s.owned).toBe(3);
    expect(s.missing).toBe(3);
    expect(s.dupes).toBe(3);
    expect(s.pct).toBe(30);
  });

  it('regroupe par équipe dans l\'ordre de l\'album', () => {
    expect(s.teams.map((t) => [t.name, t.owned, t.total, t.pct])).toEqual([
      ['France', 2, 3, 67], ['Argentine', 1, 2, 50], ['FIFA', 0, 1, 0],
    ]);
  });

  it('regroupe par type et par poste', () => {
    const cat = Object.fromEntries(s.categories.map((x) => [x.category, [x.owned, x.total]]));
    expect(cat).toEqual({ badge: [1, 2], player: [2, 2], shiny: [0, 1], special: [0, 1] });
    expect(s.positions.map((p) => [p.position, p.owned, p.total])).toEqual([['Gardien', 1, 1], ['Attaquant', 1, 2]]);
  });

  it('liste les doublons du plus fréquent au moins fréquent', () => {
    expect(s.duplicates.map((d) => [d.sticker.number, d.count])).toEqual([['FRA2', 2], ['ARG2', 1]]);
  });

  it('ignore les doublons d\'un sticker non possédé', () => {
    const c2: CollectionMap = { '26-FRA2': { stickerEditionId: '26', stickerNumber: 'FRA2', owned: false, duplicates: 4 } };
    expect(computeEditionBreakdown('26', stickers, c2).dupes).toBe(0);
  });

  it('closestTeams garde les équipes commencées, les plus proches de la fin d\'abord', () => {
    expect(closestTeams(s.teams).map((t) => t.name)).toEqual(['France', 'Argentine']);
  });
});

describe('historique de progression', () => {
  it('résume la collection par album', () => {
    const c = { ...own([['FRA1', 1], ['FRA2']]), '70-5': { stickerEditionId: '70', stickerNumber: 5, owned: true, duplicates: 0 } };
    expect(snapshotOf(c, '2026-12-01')).toEqual({ date: '2026-12-01', owned: { '26': 2, '70': 1 }, dupes: 1 });
  });

  it('remplace la photo du jour et ne réécrit pas si rien n\'a changé', () => {
    const a: ProgressSnapshot = { date: '2026-12-01', owned: { '26': 2 }, dupes: 0 };
    let h = recordSnapshot([], a);
    expect(recordSnapshot(h, { ...a, date: '2026-12-02' })).toBe(h);
    h = recordSnapshot(h, { date: '2026-12-01', owned: { '26': 3 }, dupes: 0 });
    expect(h).toHaveLength(1);
    h = recordSnapshot(h, { date: '2026-12-02', owned: { '26': 4 }, dupes: 0 });
    expect(h.map((x) => x.owned['26'])).toEqual([3, 4]);
  });

  it('limite la taille de l\'historique', () => {
    let h: ProgressSnapshot[] = [];
    for (let i = 0; i < MAX_SNAPSHOTS + 5; i++) h = recordSnapshot(h, { date: `d${String(i).padStart(4, '0')}`, owned: { '26': i }, dupes: 0 });
    expect(h).toHaveLength(MAX_SNAPSHOTS);
  });

  it('calcule la série d\'un album ou de toute la collection, et le gain', () => {
    const h: ProgressSnapshot[] = [
      { date: '2026-11-01', owned: { '26': 10, '70': 1 }, dupes: 0 },
      { date: '2026-12-05', owned: { '26': 20 }, dupes: 0 },
      { date: '2026-12-14', owned: { '26': 25, '70': 2 }, dupes: 0 },
    ];
    expect(historySeries(h, '70').map((p) => p.owned)).toEqual([1, 0, 2]);
    const all = historySeries(h, null);
    expect(all.map((p) => p.owned)).toEqual([11, 20, 27]);
    const today = new Date(2026, 11, 15);
    expect(gainSince(all, 7, today)).toBe(7);
    expect(gainSince(all, 30, today)).toBe(16);
    expect(gainSince([], 7, today)).toBe(0);
  });
});
