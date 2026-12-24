import { collectionKey } from './collection';
import type { CollectionMap, Sticker, StickerCategory } from '../types';
import { N_ } from '../i18n';

// Calculs de statistiques purs (sans React ni store) : faciles à tester.

export interface ProgressCount {
  owned: number;
  total: number;
  dupes: number;
  /** Pourcentage entier (0-100) de `owned / total` */
  pct: number;
}

export interface TeamProgress extends ProgressCount {
  name: string;
  flag: string;
  missing: number;
}

export interface DuplicateItem {
  sticker: Sticker;
  count: number;
}

export interface EditionBreakdown extends ProgressCount {
  missing: number;
  teams: TeamProgress[];
  categories: Array<ProgressCount & { category: StickerCategory; label: string }>;
  positions: Array<ProgressCount & { position: string }>;
  duplicates: DuplicateItem[];
}

export const pctOf = (owned: number, total: number) => (total > 0 ? Math.round((owned / total) * 100) : 0);

export const CATEGORY_LABELS: Record<StickerCategory, string> = {
  player: N_('Joueurs'),
  shiny: N_('Brillants'),
  badge: N_('Écussons'),
  logo: N_('Logos'),
  stadium: N_('Stades'),
  special: N_('Spéciaux'),
};

const POSITIONS = ['Gardien', 'Défenseur', 'Milieu', 'Attaquant'] as const;

const teamOf = (s: Sticker) => s.teamName ?? s.player?.nationality ?? N_('Autres');

/** Statistiques détaillées d'un album : par équipe, par type, par poste, doublons. */
export function computeEditionBreakdown(
  editionId: string,
  stickers: Sticker[],
  collection: CollectionMap,
  albumTotal = stickers.length,
): EditionBreakdown {
  const teams = new Map<string, TeamProgress>();
  const categories = new Map<StickerCategory, ProgressCount>();
  const positions = new Map<string, ProgressCount>();
  const duplicates: DuplicateItem[] = [];
  let owned = 0;
  let dupes = 0;

  const bump = (c: ProgressCount, isOwned: boolean, d: number) => {
    c.total++;
    if (isOwned) c.owned++;
    c.dupes += d;
  };
  const empty = (): ProgressCount => ({ owned: 0, total: 0, dupes: 0, pct: 0 });

  for (const s of stickers) {
    const entry = collection[collectionKey(editionId, s.number)];
    const isOwned = entry?.owned ?? false;
    const d = isOwned ? entry?.duplicates ?? 0 : 0;
    if (isOwned) owned++;
    dupes += d;
    if (d > 0) duplicates.push({ sticker: s, count: d });

    const teamName = teamOf(s);
    if (!teams.has(teamName)) teams.set(teamName, { name: teamName, flag: s.player?.flag ?? '', missing: 0, ...empty() });
    bump(teams.get(teamName)!, isOwned, d);

    if (!categories.has(s.category)) categories.set(s.category, empty());
    bump(categories.get(s.category)!, isOwned, d);

    const pos = s.player?.position;
    if (pos) {
      if (!positions.has(pos)) positions.set(pos, empty());
      bump(positions.get(pos)!, isOwned, d);
    }
  }

  const withPct = <T extends ProgressCount>(c: T): T => ({ ...c, pct: pctOf(c.owned, c.total) });

  return {
    owned,
    total: albumTotal,
    dupes,
    pct: pctOf(owned, albumTotal),
    missing: stickers.length - owned,
    // Ordre de l'album conservé (Map garde l'ordre d'insertion)
    teams: [...teams.values()].map((t) => withPct({ ...t, missing: t.total - t.owned })),
    categories: [...categories.entries()].map(([category, c]) => withPct({ ...c, category, label: CATEGORY_LABELS[category] })),
    positions: POSITIONS.filter((p) => positions.has(p)).map((position) => withPct({ ...positions.get(position)!, position })),
    duplicates: duplicates.sort((a, b) => b.count - a.count),
  };
}

/** Équipes commencées mais incomplètes, des plus proches de la fin aux plus éloignées. */
export function closestTeams(teams: TeamProgress[], limit = 5): TeamProgress[] {
  return teams
    .filter((t) => t.missing > 0 && t.owned > 0)
    .sort((a, b) => a.missing - b.missing || b.pct - a.pct)
    .slice(0, limit);
}

// ─── Historique de progression ───────────────────────────────────────────────

/** Une photo par jour : nombre de stickers possédés par album, et doublons au total. */
export interface ProgressSnapshot {
  date: string; // YYYY-MM-DD (heure locale)
  owned: Record<string, number>;
  dupes: number;
}

export const MAX_SNAPSHOTS = 365;

export const localDay = (d = new Date()) => {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** Résume la collection en une photo du jour. */
export function snapshotOf(collection: CollectionMap, date = localDay()): ProgressSnapshot {
  const owned: Record<string, number> = {};
  let dupes = 0;
  for (const e of Object.values(collection)) {
    if (!e.owned) continue;
    owned[e.stickerEditionId] = (owned[e.stickerEditionId] ?? 0) + 1;
    dupes += e.duplicates;
  }
  return { date, owned, dupes };
}

const sameCounts = (a: ProgressSnapshot, b: ProgressSnapshot) => {
  if (a.dupes !== b.dupes) return false;
  const keys = new Set([...Object.keys(a.owned), ...Object.keys(b.owned)]);
  for (const k of keys) if ((a.owned[k] ?? 0) !== (b.owned[k] ?? 0)) return false;
  return true;
};

/**
 * Ajoute ou remplace la photo du jour. Renvoie le même tableau si rien n'a changé,
 * pour éviter des écritures inutiles dans le stockage local.
 */
export function recordSnapshot(history: ProgressSnapshot[], snap: ProgressSnapshot): ProgressSnapshot[] {
  const last = history[history.length - 1];
  if (last && sameCounts(last, snap)) return history;
  const base = last?.date === snap.date ? history.slice(0, -1) : history;
  return [...base, snap].slice(-MAX_SNAPSHOTS);
}

/** Série temporelle pour un album (ou toute la collection si editionId est null). */
export function historySeries(history: ProgressSnapshot[], editionId: string | null) {
  return history.map((h) => ({
    date: h.date,
    owned: editionId ? h.owned[editionId] ?? 0 : Object.values(h.owned).reduce((a, b) => a + b, 0),
  }));
}

/** Nombre de stickers gagnés depuis `days` jours (0 si pas assez d'historique). */
export function gainSince(series: Array<{ date: string; owned: number }>, days: number, today = new Date()) {
  if (series.length === 0) return 0;
  const from = new Date(today);
  from.setDate(from.getDate() - days);
  const cutoff = localDay(from);
  // Dernière valeur connue avant ou au jour limite ; sinon la première photo.
  let base = series[0].owned;
  for (const p of series) {
    if (p.date <= cutoff) base = p.owned;
    else break;
  }
  return series[series.length - 1].owned - base;
}
