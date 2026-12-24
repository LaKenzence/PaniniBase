import { EDITIONS, PLAYERS, STICKERS_BY_EDITION } from '../data/stickers';
import type { CollectionMap, Sticker } from '../types';
import { collectionKey } from './collection';

// Onze de légende : une équipe toutes époques confondues, faite avec les stickers possédés.

export const LINES = ['G', 'D', 'M', 'A'] as const;
export type Line = (typeof LINES)[number];
export type Position = NonNullable<NonNullable<Sticker['player']>['position']>;

export const LINE_POSITION: Record<Line, Position> = { G: 'Gardien', D: 'Défenseur', M: 'Milieu', A: 'Attaquant' };

export const FORMATIONS = {
  '4-3-3': { G: 1, D: 4, M: 3, A: 3 },
  '4-4-2': { G: 1, D: 4, M: 4, A: 2 },
  '3-5-2': { G: 1, D: 3, M: 5, A: 2 },
  '3-4-3': { G: 1, D: 3, M: 4, A: 3 },
  '5-3-2': { G: 1, D: 5, M: 3, A: 2 },
} as const satisfies Record<string, Record<Line, number>>;
export type Formation = keyof typeof FORMATIONS;
export const isFormation = (v: unknown): v is Formation => typeof v === 'string' && Object.keys(FORMATIONS).includes(v);

/**
 * Choix par ligne (id de sticker ou null). Une ligne garde ses joueurs même quand
 * la formation en montre moins : revenir à l'ancienne formation les fait réapparaître.
 */
export type Picks = Record<Line, Array<string | null>>;
export const emptyPicks = (): Picks => ({ G: [], D: [], M: [], A: [] });

export interface Slot { line: Line; index: number; sticker: Sticker | null }
export type Team = Record<Line, Slot[]>;

const BY_ID = new Map<string, Sticker>();
for (const list of Object.values(STICKERS_BY_EDITION)) {
  // Les stickers à deux joueurs (« Kunde & Abega », 1982) compteraient pour un seul titulaire
  for (const s of list) if (s.player?.playerKey && s.category !== 'badge' && !s.player.name.includes(' & ')) BY_ID.set(s.id, s);
}
const YEAR = new Map(EDITIONS.map((e) => [e.id, e.year]));
export const stickerYear = (s: Sticker) => YEAR.get(s.editionId) ?? 0;

/** Poste du sticker, sinon celui du joueur dans un autre album ; undefined s'il est inconnu. */
export const positionOf = (s: Sticker): string | undefined =>
  s.player?.position ?? (PLAYERS[s.player?.playerKey ?? '']?.position || undefined);

const ownedIn = (collection: CollectionMap) => (s: Sticker) => collection[collectionKey(s.editionId, s.number)]?.owned ?? false;

/** Tous les joueurs possédés, du plus récent au plus ancien. */
export function ownedPlayers(collection: CollectionMap): Sticker[] {
  return [...BY_ID.values()].filter(ownedIn(collection)).sort((a, b) => stickerYear(b) - stickerYear(a));
}

/**
 * Équipe affichée. Un sticker inconnu, refusé par `accept` (plus possédé) ou dont le joueur
 * est déjà dans l'équipe laisse sa case vide.
 */
export function resolveTeam(formation: Formation, picks: Picks, accept: (s: Sticker) => boolean = () => true): Team {
  const used = new Set<string>();
  const team = { G: [], D: [], M: [], A: [] } as Team;
  for (const line of LINES) {
    for (let index = 0; index < FORMATIONS[formation][line]; index++) {
      const found = BY_ID.get(picks[line][index] ?? '');
      const key = found?.player?.playerKey;
      const sticker = found && key && !used.has(key) && accept(found) ? found : null;
      if (sticker) used.add(key!);
      team[line].push({ line, index, sticker });
    }
  }
  return team;
}

export const myTeam = (formation: Formation, picks: Picks, collection: CollectionMap) => resolveTeam(formation, picks, ownedIn(collection));
export const teamSlots = (team: Team): Slot[] => LINES.flatMap((l) => team[l]);
export const teamStickers = (team: Team): Sticker[] => teamSlots(team).flatMap((s) => (s.sticker ? [s.sticker] : []));

export function setPick(picks: Picks, line: Line, index: number, id: string | null): Picks {
  const next = [...picks[line]];
  while (next.length <= index) next.push(null);
  next[index] = id;
  return { ...picks, [line]: next };
}

/** Remplit les cases vides au hasard parmi les joueurs possédés au bon poste. */
export function fillTeam(formation: Formation, picks: Picks, collection: CollectionMap, random: () => number = Math.random): Picks {
  const team = myTeam(formation, picks, collection);
  const used = new Set(teamStickers(team).map((s) => s.player!.playerKey!));
  const pool = ownedPlayers(collection);
  let next = picks;
  for (const slot of teamSlots(team)) {
    if (slot.sticker) continue;
    const options = pool.filter((s) => positionOf(s) === LINE_POSITION[slot.line] && !used.has(s.player!.playerKey!));
    if (options.length === 0) continue;
    const pick = options[Math.floor(random() * options.length)];
    used.add(pick.player!.playerKey!);
    next = setPick(next, slot.line, slot.index, pick.id);
  }
  return next;
}

// ─── Lien de partage ─────────────────────────────────────────────────────────
// /onze?f=4-3-3&e=06-467,,26-ARG17…&p=Pseudo : une valeur par case, vide si la case l'est.

export function lineupPath(formation: Formation, team: Team, pseudo?: string | null): string {
  const params = new URLSearchParams({ f: formation, e: teamSlots(team).map((s) => s.sticker?.id ?? '').join(',') });
  const p = pseudo?.trim();
  if (p) params.set('p', p.slice(0, 40));
  return `/onze?${params.toString().replace(/%2C/g, ',')}`;
}

export function parseLineup(search: URLSearchParams): { formation: Formation; team: Team; pseudo: string | null } | null {
  const formation = search.get('f');
  if (!isFormation(formation) || !search.has('e')) return null;
  const ids = search.get('e')!.split(',');
  const picks = emptyPicks();
  let i = 0;
  for (const line of LINES) for (let n = 0; n < FORMATIONS[formation][line]; n++) picks[line].push(ids[i++] || null);
  return { formation, team: resolveTeam(formation, picks), pseudo: search.get('p')?.trim().slice(0, 40) || null };
}
