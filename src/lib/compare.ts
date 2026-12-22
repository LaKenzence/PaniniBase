import { EDITIONS, STICKERS_BY_EDITION } from '../data/stickers';
import type { CollectionMap, Sticker } from '../types';
import { collectionKey } from './collection';

export interface EditionComparison {
  editionId: string;
  catalogued: number;
  myOwned: number;
  theirOwned: number;
  /** Ses doublons qui me manquent */
  theyCanGive: Sticker[];
  /** Mes doublons qui lui manquent */
  iCanGive: Sticker[];
  /** Il l'a, pas moi (doublon ou non) */
  onlyThem: Sticker[];
  /** Je l'ai, pas lui */
  onlyMe: Sticker[];
  /** Manquant des deux côtés */
  bothMissing: Sticker[];
  /** Échanges un contre un possibles */
  fairTrades: number;
}

const owned = (c: CollectionMap, e: string, s: Sticker) => c[collectionKey(e, s.number)]?.owned ?? false;
const dupes = (c: CollectionMap, e: string, s: Sticker) => {
  const entry = c[collectionKey(e, s.number)];
  return entry?.owned ? entry.duplicates : 0;
};

/** Compare deux collections sur un album, sticker par sticker, dans l'ordre de l'album. */
export function compareEdition(mine: CollectionMap, theirs: CollectionMap, editionId: string): EditionComparison {
  const r: EditionComparison = {
    editionId, catalogued: 0, myOwned: 0, theirOwned: 0,
    theyCanGive: [], iCanGive: [], onlyThem: [], onlyMe: [], bothMissing: [], fairTrades: 0,
  };
  for (const s of STICKERS_BY_EDITION[editionId] ?? []) {
    r.catalogued++;
    const me = owned(mine, editionId, s);
    const them = owned(theirs, editionId, s);
    if (me) r.myOwned++;
    if (them) r.theirOwned++;
    if (them && !me) { r.onlyThem.push(s); if (dupes(theirs, editionId, s) > 0) r.theyCanGive.push(s); }
    if (me && !them) { r.onlyMe.push(s); if (dupes(mine, editionId, s) > 0) r.iCanGive.push(s); }
    if (!me && !them) r.bothMissing.push(s);
  }
  r.fairTrades = Math.min(r.theyCanGive.length, r.iCanGive.length);
  return r;
}

/** Comparaison de tous les albums où au moins l'un des deux a un sticker, les plus intéressants d'abord. */
export function compareAll(mine: CollectionMap, theirs: CollectionMap): EditionComparison[] {
  return EDITIONS
    .map((e) => compareEdition(mine, theirs, e.id))
    .filter((c) => c.myOwned > 0 || c.theirOwned > 0)
    .sort((a, b) => b.fairTrades - a.fairTrades || (b.theyCanGive.length + b.iCanGive.length) - (a.theyCanGive.length + a.iCanGive.length));
}
