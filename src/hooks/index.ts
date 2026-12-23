import { useMemo } from 'react';
import { EDITIONS, STICKERS_BY_EDITION } from '../data/stickers';
import { useCollectionStore } from '../store';
import { collectionKey } from '../lib/collection';
import { fold } from '../lib/text';
import type { Sticker, AlbumFilter, StickerNumber, CollectionMap } from '../types';

// Les hooks dépendent de `collection` (et non des fonctions stables isOwned/getDuplicates)
// pour que les useMemo se recalculent bien à chaque modification.
const ownedIn = (c: CollectionMap, editionId: string, n: StickerNumber) => c[collectionKey(editionId, n)]?.owned ?? false;
const dupesIn = (c: CollectionMap, editionId: string, n: StickerNumber) => c[collectionKey(editionId, n)]?.duplicates ?? 0;

// ─── Global stats across all editions ────────────────────────────────────────

export function useGlobalStats() {
  const collection = useCollectionStore((s) => s.collection);

  return useMemo(() => {
    const totalStickers = EDITIONS.reduce((sum, e) => sum + e.totalStickers, 0);
    const totalCatalogued = Object.values(STICKERS_BY_EDITION).reduce((sum, arr) => sum + arr.length, 0);
    const entries = Object.values(collection);
    const totalOwned = entries.filter((e) => e.owned).length;
    const totalDupes = entries.reduce((sum, e) => sum + e.duplicates, 0);
    return { totalStickers, totalCatalogued, totalOwned, totalDupes };
  }, [collection]);
}

// ─── Per-edition stats ────────────────────────────────────────────────────────

export function useEditionStats(editionId: string) {
  const collection = useCollectionStore((s) => s.collection);

  return useMemo(() => {
    const stickers = STICKERS_BY_EDITION[editionId] ?? [];
    const edition = EDITIONS.find((e) => e.id === editionId);
    const total = edition?.totalStickers ?? stickers.length;
    const catalogued = stickers.length;
    const owned = stickers.filter((s) => ownedIn(collection, editionId, s.number)).length;
    const dupes = stickers.reduce((sum, s) => sum + dupesIn(collection, editionId, s.number), 0);
    const missing = catalogued - owned;
    const pct = total > 0 ? Math.round((owned / total) * 100) : 0;
    return { catalogued, owned, missing, dupes, pct, total };
  }, [editionId, collection]);
}

// ─── Per-team stats within an album ──────────────────────────────────────────

export function useTeamStats(editionId: string) {
  const collection = useCollectionStore((s) => s.collection);

  return useMemo(() => {
    const stickers = STICKERS_BY_EDITION[editionId] ?? [];
    const teams: Record<string, { total: number; owned: number; flag: string }> = {};
    for (const s of stickers) {
      const team = s.teamName ?? s.player?.nationality ?? 'Inconnu';
      const flag = s.player?.flag ?? '';
      if (!teams[team]) teams[team] = { total: 0, owned: 0, flag };
      teams[team].total++;
      if (ownedIn(collection, editionId, s.number)) teams[team].owned++;
    }
    return Object.entries(teams).map(([name, data]) => ({ name, ...data }));
  }, [editionId, collection]);
}

// ─── Filtered stickers for album view ────────────────────────────────────────

export function useFilteredStickers(editionId: string, filter: AlbumFilter, search: string, teamFilter: string | null) {
  const collection = useCollectionStore((s) => s.collection);

  return useMemo(() => {
    const stickers = STICKERS_BY_EDITION[editionId] ?? [];
    const q = fold(search.trim());
    return stickers.filter((s: Sticker) => {
      if (filter === 'owned' && !ownedIn(collection, editionId, s.number)) return false;
      if (filter === 'missing' && ownedIn(collection, editionId, s.number)) return false;
      if (filter === 'dupes' && dupesIn(collection, editionId, s.number) === 0) return false;
      if (teamFilter && s.teamName !== teamFilter && s.player?.nationality !== teamFilter) return false;
      if (q) {
        const matchName = fold(s.player?.name ?? '').includes(q);
        const matchNum = String(s.number).toLowerCase().includes(q);
        const matchTeam = fold(s.teamName ?? '').includes(q);
        if (!matchName && !matchNum && !matchTeam) return false;
      }
      return true;
    });
  }, [editionId, filter, search, teamFilter, collection]);
}

// ─── Neighbor stickers (for detail panel) ────────────────────────────────────

/** Stickers voisins dans l'ordre de l'album (les codes 2026 ne sont pas triables numériquement). */
export function useNeighborStickers(editionId: string, number: StickerNumber | null, count = 5) {
  return useMemo(() => {
    if (number == null) return [];
    const stickers = STICKERS_BY_EDITION[editionId] ?? [];
    const idx = stickers.findIndex((s) => String(s.number) === String(number));
    if (idx === -1) return [];
    const start = Math.max(0, Math.min(idx - Math.floor(count / 2), stickers.length - count));
    return stickers.slice(start, start + count);
  }, [editionId, number, count]);
}
