import type { StickerNumber } from '../types';

export interface MatchEntry { editionId: string; number: StickerNumber; }

/** Un collectionneur avec qui un échange est possible dans les deux sens. */
export interface TradeMatch {
  username: string | null;
  contact: string | null;
  /** Ses doublons qui me manquent */
  theyGive: MatchEntry[];
  /** Mes doublons qui lui manquent */
  iGive: MatchEntry[];
  /** Nombre d'échanges un contre un possibles */
  fairTrades: number;
}

export const CONTACT_MAX = 120;

const toEntries = (v: unknown): MatchEntry[] =>
  Array.isArray(v)
    ? v.flatMap((e) => {
        if (!e || typeof e !== 'object') return [];
        const { editionId, number } = e as Record<string, unknown>;
        if (typeof editionId !== 'string') return [];
        if (typeof number !== 'string' && typeof number !== 'number') return [];
        return [{ editionId, number }];
      })
    : [];

const toText = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : null);

/** Convertit les lignes renvoyées par la RPC `find_trade_matches`. */
export function parseMatches(data: unknown): TradeMatch[] {
  if (!Array.isArray(data)) return [];
  return data.flatMap((row) => {
    if (!row || typeof row !== 'object') return [];
    const r = row as Record<string, unknown>;
    const theyGive = toEntries(r.they_give);
    const iGive = toEntries(r.i_give);
    if (theyGive.length === 0 || iGive.length === 0) return [];
    return [{
      username: toText(r.username),
      contact: toText(r.contact),
      theyGive,
      iGive,
      fairTrades: Math.min(theyGive.length, iGive.length),
    }];
  });
}

/** Nettoie le contact saisi : espaces retirés, vide → null, longueur bornée. */
export const normalizeContact = (raw: string): string | null => {
  const v = raw.trim().slice(0, CONTACT_MAX);
  return v ? v : null;
};

/** Lien cliquable quand le contact est un email ou une URL, sinon null. */
export function contactHref(contact: string): string | null {
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) return `mailto:${contact}`;
  if (/^https?:\/\/[^\s]+$/i.test(contact)) return contact;
  return null;
}
