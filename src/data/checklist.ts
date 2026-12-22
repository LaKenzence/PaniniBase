import type { Edition, Sticker, StickerCategory } from '../types';
import { TEAM_BY_NAME } from './teams';

const POSITIONS = { G: 'Gardien', D: 'Défenseur', M: 'Milieu', A: 'Attaquant' } as const;

// Pages hors équipes → catégorie du sticker
const PAGE_CATEGORY: Record<string, StickerCategory> = { Stades: 'stadium' };

/**
 * Transforme une checklist officielle (src/data/checklists/<édition>.ts) en stickers.
 * Ligne : numéro|code Panini|page|type|nom|poste|maillot|club|clé joueur.
 * Le numéro de collection est le code imprimé quand il existe (« FRA19 » en 2022),
 * sinon le numéro de l'album : même convention que 2026.
 */
export function parseChecklist(edition: Pick<Edition, 'id' | 'hostFlag' | 'colKey'>, text: string): Sticker[] {
  const editionId = edition.id;
  return text.split('\n').map((line): Sticker => {
    const [num, code, page, kind, name, pos, shirt, club, playerKey] = line.split('|');
    const number = code || Number(num);
    const team = TEAM_BY_NAME[page];
    const flag = team?.flag ?? edition.hostFlag;
    const colKey = team?.colKey ?? edition.colKey;
    const isShiny = kind.endsWith('*');
    const base = { id: `${editionId}-${number}`, editionId, number, isShiny, teamName: page };

    if (kind[0] === 'B') {
      return { ...base, category: 'badge', player: { name: `Écusson ${page}`, nationality: page, flag, colKey } };
    }
    if (kind[0] === 'P') {
      return {
        ...base,
        category: isShiny ? 'shiny' : 'player',
        player: {
          name,
          nationality: page,
          flag,
          colKey,
          position: pos ? POSITIONS[pos as keyof typeof POSITIONS] : undefined,
          jerseyNumber: shirt ? Number(shirt) : undefined,
          club: club || undefined,
          playerKey: playerKey || undefined,
        },
      };
    }
    const category: StickerCategory = isShiny ? 'shiny' : PAGE_CATEGORY[page] ?? 'special';
    return { ...base, category, player: { name, nationality: page, flag, colKey } };
  });
}
