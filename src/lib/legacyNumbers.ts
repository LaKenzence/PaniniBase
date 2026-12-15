import { LEGACY_NUMBERS } from '../data/legacyNumbers';
import type { CollectionEntry, CollectionMap, StickerNumber } from '../types';
import { collectionKey } from './collection';

/**
 * Version des numéros de collection.
 *  0 : numéros saisis à la main (avant les checklists officielles)
 *  1 : numéros officiels Panini pour 1970–2022
 * Stockée dans le localStorage (version du store persisté) et dans
 * user_metadata.collection_version côté Supabase, pour ne convertir qu'une fois.
 */
export const COLLECTION_VERSION = 1;

/** Nouveau numéro d'un sticker coché avant la checklist officielle (null : plus de sticker équivalent). */
export function legacyToOfficial(editionId: string, number: StickerNumber): StickerNumber | null | undefined {
  const table = LEGACY_NUMBERS[editionId];
  if (!table) return undefined; // album inchangé
  return table[String(number)] ?? null;
}

/** Convertit une collection à l'ancienne numérotation. `changed` indique s'il y a eu une modification. */
export function migrateLegacyCollection(map: CollectionMap): { map: CollectionMap; changed: boolean } {
  const out: CollectionMap = {};
  let changed = false;
  for (const entry of Object.values(map)) {
    const next = legacyToOfficial(entry.stickerEditionId, entry.stickerNumber);
    if (next === null) { changed = true; continue; }
    const number = next ?? entry.stickerNumber;
    if (next !== undefined && String(next) !== String(entry.stickerNumber)) changed = true;
    const k = collectionKey(entry.stickerEditionId, number);
    const prev = out[k];
    const merged: CollectionEntry = {
      stickerEditionId: entry.stickerEditionId,
      stickerNumber: number,
      owned: entry.owned || (prev?.owned ?? false),
      duplicates: Math.max(entry.duplicates, prev?.duplicates ?? 0),
    };
    out[k] = merged;
  }
  return { map: out, changed };
}

/** Même conversion pour une liste d'échange ({ editionId, number }). */
export function migrateLegacyTradeEntries<T extends { editionId: string; number: StickerNumber }>(entries: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const e of entries) {
    const next = legacyToOfficial(e.editionId, e.number);
    if (next === null) continue;
    const number = next ?? e.number;
    const k = collectionKey(e.editionId, number);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push({ ...e, number });
  }
  return out;
}

/** Même conversion pour un ensemble de clés `${editionId}-${code}` (file d'attente de sync). */
export function migrateLegacyKeys(keys: Record<string, true>): Record<string, true> {
  const out: Record<string, true> = {};
  for (const k of Object.keys(keys)) {
    const i = k.indexOf('-');
    const editionId = k.slice(0, i);
    const next = legacyToOfficial(editionId, k.slice(i + 1));
    if (next === null) continue;
    out[next === undefined ? k : collectionKey(editionId, next)] = true;
  }
  return out;
}
