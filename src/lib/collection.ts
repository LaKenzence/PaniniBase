import type { CollectionEntry, CollectionMap, Sticker, StickerNumber } from '../types';
import { EDITIONS, STICKERS_BY_EDITION } from '../data/stickers';

/** Clé unique d'un sticker dans la collection : `${editionId}-${code}`. */
export const collectionKey = (editionId: string, number: StickerNumber) => `${editionId}-${number}`;

const isEntry = (v: unknown): v is CollectionEntry => {
  if (!v || typeof v !== 'object') return false;
  const e = v as Record<string, unknown>;
  return (
    typeof e.stickerEditionId === 'string' &&
    (typeof e.stickerNumber === 'string' || typeof e.stickerNumber === 'number') &&
    typeof e.owned === 'boolean' &&
    typeof e.duplicates === 'number' &&
    Number.isFinite(e.duplicates) &&
    e.duplicates >= 0
  );
};

/**
 * Lit un export de collection : `{ version, collection }` (version ≥ 1, numéros officiels)
 * ou l'ancien format, la collection seule (version 0, anciens numéros).
 * Retourne la collection normalisée (clés recalculées) et sa version, ou null si invalide.
 */
export function parseCollectionExport(json: string): { map: CollectionMap; version: number } | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const wrapper = parsed as { version?: unknown; collection?: unknown };
  if (typeof wrapper.version === 'number') {
    const map = parseEntries(wrapper.collection);
    return map && { map, version: wrapper.version };
  }
  const map = parseEntries(parsed);
  return map && { map, version: 0 };
}

/** Comme parseCollectionExport, sans la version. */
export const parseCollectionJson = (json: string): CollectionMap | null => parseCollectionExport(json)?.map ?? null;

function parseEntries(parsed: unknown): CollectionMap | null {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
  const out: CollectionMap = {};
  for (const value of Object.values(parsed as Record<string, unknown>)) {
    if (!isEntry(value)) return null;
    const duplicates = value.owned ? Math.floor(value.duplicates) : 0;
    out[collectionKey(value.stickerEditionId, value.stickerNumber)] = {
      stickerEditionId: value.stickerEditionId,
      stickerNumber: value.stickerNumber,
      owned: value.owned,
      duplicates,
    };
  }
  return out;
}

/** Ligne de la table Supabase `collection` pour un utilisateur. */
export const toRow = (userId: string, e: CollectionEntry) => ({
  user_id: userId,
  edition_id: e.stickerEditionId,
  sticker_number: String(e.stickerNumber),
  owned: e.owned,
  duplicates: e.owned ? e.duplicates : 0,
});

/** Manquants des albums commencés (au moins un sticker possédé), l'album le plus rempli d'abord. */
export function missingByAlbum(collection: CollectionMap): Array<{ editionId: string; missing: Sticker[] }> {
  return EDITIONS.map((ed) => {
    const stickers = STICKERS_BY_EDITION[ed.id] ?? [];
    const missing = stickers.filter((s) => !collection[collectionKey(ed.id, s.number)]?.owned);
    return { editionId: ed.id, missing, owned: stickers.length - missing.length };
  })
    .filter((a) => a.owned > 0 && a.missing.length > 0)
    .sort((a, b) => b.owned - a.owned)
    .map(({ editionId, missing }) => ({ editionId, missing }));
}
