import { EDITIONS, PLAYERS, STICKERS_BY_EDITION } from '../data/stickers';
import type { CollectionMap, Sticker } from '../types';
import { collectionKey } from './collection';

// Quêtes à travers les albums : un but qui réunit des stickers de plusieurs Coupes du Monde.
// Tout est calculé à partir des checklists et de la collection, rien n'est enregistré.

export type QuestKind = 'career' | 'champion' | 'crest';

/** Une case de la quête : un seul de ces stickers suffit à la remplir. */
export interface QuestSlot {
  year: number;
  stickers: Sticker[];
}

export interface Quest {
  id: string;
  kind: QuestKind;
  /** Joueur (career) ou équipe, à traduire (champion, crest) */
  subject: string;
  /** Album d'une quête « champion » */
  year?: number;
  flag: string;
  slots: QuestSlot[];
}

/** Vainqueurs de chaque Coupe du Monde. 1994 (Brésil) est absent : sa checklist est incomplète. */
const CHAMPIONS: Record<string, string> = {
  '70': 'Brésil', '74': 'Allemagne', '78': 'Argentine', '82': 'Italie', '86': 'Argentine', '90': 'Allemagne',
  '98': 'France', '02': 'Brésil', '06': 'Italie', '10': 'Espagne', '14': 'Allemagne', '18': 'France', '22': 'Argentine', '26': 'Espagne',
};

const MIN_CAREER = 3;
const MIN_CRESTS = 9;
/** Plus de 12 ans entre deux albums : ce sont deux joueurs du même nom (Oscar 1986 et 2014). */
const MAX_GAP = 12;

const YEAR = new Map(EDITIONS.map((e) => [e.id, e.year]));

function buildQuests(): Quest[] {
  const byPlayer = new Map<string, Map<string, Sticker[]>>();
  const crests = new Map<string, Map<string, Sticker[]>>();
  const add = (index: Map<string, Map<string, Sticker[]>>, key: string, s: Sticker) => {
    const albums = index.get(key) ?? new Map<string, Sticker[]>();
    albums.set(s.editionId, [...(albums.get(s.editionId) ?? []), s]);
    index.set(key, albums);
  };
  for (const { id } of EDITIONS) {
    for (const s of STICKERS_BY_EDITION[id] ?? []) {
      if (s.category === 'badge') { if (s.teamName) add(crests, s.teamName, s); }
      else if (s.player?.playerKey) add(byPlayer, s.player.playerKey, s);
    }
  }
  const toSlots = (albums: Map<string, Sticker[]>): QuestSlot[] =>
    [...albums].map(([id, stickers]) => ({ year: YEAR.get(id) ?? 0, stickers })).sort((a, b) => a.year - b.year);

  const careers: Quest[] = [];
  for (const [key, albums] of byPlayer) {
    const player = PLAYERS[key];
    if (!player || albums.size < MIN_CAREER) continue;
    const slots = toSlots(albums);
    if (slots.some((slot, i) => i > 0 && slot.year - slots[i - 1].year > MAX_GAP)) continue;
    careers.push({ id: `joueur-${key}`, kind: 'career', subject: player.name, flag: player.flag, slots });
  }

  const champions: Quest[] = [];
  for (const [editionId, team] of Object.entries(CHAMPIONS)) {
    const stickers = (STICKERS_BY_EDITION[editionId] ?? []).filter((s) => s.teamName === team);
    if (stickers.length === 0) continue;
    const year = YEAR.get(editionId)!;
    champions.push({
      id: `champion-${editionId}`, kind: 'champion', subject: team, year,
      flag: stickers.find((s) => s.player)?.player?.flag ?? '🏆',
      slots: stickers.map((s) => ({ year, stickers: [s] })),
    });
  }

  const crestQuests: Quest[] = [];
  for (const [team, albums] of crests) {
    if (albums.size < MIN_CRESTS) continue;
    const slots = toSlots(albums);
    crestQuests.push({ id: `ecussons-${team}`, kind: 'crest', subject: team, flag: slots[0].stickers[0].player?.flag ?? '🛡️', slots });
  }

  return [
    ...careers.sort((a, b) => b.slots.length - a.slots.length),
    ...champions.sort((a, b) => b.year! - a.year!),
    ...crestQuests.sort((a, b) => b.slots.length - a.slots.length),
  ];
}

export const QUESTS: Quest[] = buildQuests();
export const getQuest = (id: string) => QUESTS.find((q) => q.id === id) ?? null;

const isOwned = (collection: CollectionMap, s: Sticker) => collection[collectionKey(s.editionId, s.number)]?.owned ?? false;

/** Sticker à montrer dans une case : celui qu'on possède, sinon le premier. */
export const slotSticker = (slot: QuestSlot, collection: CollectionMap): Sticker =>
  slot.stickers.find((s) => isOwned(collection, s)) ?? slot.stickers[0];

export function questProgress(quest: Quest, collection: CollectionMap) {
  const total = quest.slots.length;
  const owned = quest.slots.filter((slot) => slot.stickers.some((s) => isOwned(collection, s))).length;
  return { owned, total, done: owned === total };
}

export interface QuestWithProgress { quest: Quest; owned: number; total: number; done: boolean }

/** Quêtes en cours (les plus proches de la fin d'abord), puis à commencer, puis terminées. */
export function rankQuests(collection: CollectionMap, quests: Quest[] = QUESTS): QuestWithProgress[] {
  const rank = (q: QuestWithProgress) => (q.done ? 2 : q.owned > 0 ? 0 : 1);
  return quests
    .map((quest) => ({ quest, ...questProgress(quest, collection) }))
    .sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? b.owned / b.total - a.owned / a.total : 0));
}
