import { describe, expect, it } from 'vitest';
import { STICKERS_BY_EDITION } from '../data/stickers';
import { collectionKey } from '../lib/collection';
import { getQuest, QUESTS, questProgress, rankQuests } from '../lib/quests';
import type { CollectionMap, Sticker } from '../types';

const own = (stickers: Sticker[]): CollectionMap =>
  Object.fromEntries(stickers.map((s) => [collectionKey(s.editionId, s.number), { stickerEditionId: s.editionId, stickerNumber: s.number, owned: true, duplicates: 0 }]));

describe('quêtes', () => {
  it('réunit les six Messi, un par album', () => {
    expect(getQuest('joueur-messi')!.slots.map((s) => s.year)).toEqual([2006, 2010, 2014, 2018, 2022, 2026]);
  });

  it('a une équipe championne par album complet, et des identifiants uniques', () => {
    expect(QUESTS.filter((q) => q.kind === 'champion').map((q) => q.year)).toEqual([2026, 2022, 2018, 2014, 2010, 2006, 2002, 1998, 1990, 1986, 1982, 1978, 1974, 1970]);
    for (const q of QUESTS.filter((x) => x.kind === 'champion')) expect(q.slots.length).toBeGreaterThanOrEqual(17);
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(QUESTS.length);
  });

  it('écarte les homonymes de deux générations', () => {
    for (const id of ['joueur-oscar', 'joueur-renato', 'joueur-ze-maria']) expect(getQuest(id)).toBeNull();
  });

  it('compte une case remplie par un seul des stickers de l’album', () => {
    const quest = QUESTS.find((q) => q.slots.some((s) => s.stickers.length > 1))!;
    const slot = quest.slots.find((s) => s.stickers.length > 1)!;
    expect(questProgress(quest, own([slot.stickers[1]])).owned).toBe(1);
    expect(questProgress(quest, own(slot.stickers)).owned).toBe(1);
  });

  it('classe en cours, à commencer, puis terminées', () => {
    const bleus = STICKERS_BY_EDITION['98'].filter((s) => s.teamName === 'France');
    const messi = getQuest('joueur-messi')!.slots.slice(0, 5).map((s) => s.stickers[0]);
    const ranked = rankQuests(own([...bleus, ...messi]));
    expect(ranked[0].quest.id).toBe('joueur-messi');
    const done = ranked.findIndex((q) => q.done);
    expect(ranked.slice(done).every((q) => q.done)).toBe(true);
    expect(ranked.find((q) => q.quest.id === 'champion-98')!.done).toBe(true);
  });
});
