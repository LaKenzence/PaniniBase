import { STICKERS_BY_EDITION } from '../data/stickers';
import type { Sticker, StickerNumber } from '../types';
import { collectionKey } from './collection';

/** Index `${editionId}-${code}` → Sticker, construit une seule fois. */
const INDEX = new Map<string, Sticker>();
for (const [editionId, stickers] of Object.entries(STICKERS_BY_EDITION)) {
  for (const s of stickers) INDEX.set(collectionKey(editionId, s.number), s);
}

export const getSticker = (editionId: string, number: StickerNumber): Sticker | null =>
  INDEX.get(collectionKey(editionId, number)) ?? null;
