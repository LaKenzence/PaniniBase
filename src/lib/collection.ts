import type { CollectionEntry, CollectionMap, StickerNumber } from '../types';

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
 * Valide un JSON de collection exporté. Retourne la collection normalisée
 * (clés recalculées) ou null si le format est invalide.
 */
export function parseCollectionJson(json: string): CollectionMap | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }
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
