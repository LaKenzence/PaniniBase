import type { Edition, Sticker } from '../types';
import { BG } from './helpers';
import { TEAM_GRADIENTS } from './teams';
import { parseChecklist } from './checklist';
import { PLAYERS } from './players';
import { STICKERS_94 } from './editions/e94';
import { STICKERS_26 } from './editions/e26';

// Données découpées : une édition par fichier dans ./editions, helpers dans ./helpers.
export { BG } from './helpers';
export { PLAYERS } from './players';

// Couleurs des équipes ajoutées avec les checklists officielles
Object.assign(BG, { ...TEAM_GRADIENTS, ...BG });

// ─── Editions ────────────────────────────────────────────────────────────────

export const EDITIONS: Edition[] = [
  { id: '70', year: 1970, label: 'Mexique 1970',             hostCountry: 'Mexique',           hostFlag: '🇲🇽', totalStickers: 288, bgGradient: BG.mx,  colKey: 'mx'  },
  { id: '74', year: 1974, label: 'Allemagne 1974',           hostCountry: 'Allemagne',          hostFlag: '🇩🇪', totalStickers: 400, bgGradient: BG.de,  colKey: 'de'  },
  { id: '78', year: 1978, label: 'Argentine 1978',           hostCountry: 'Argentine',          hostFlag: '🇦🇷', totalStickers: 400, bgGradient: BG.ar,  colKey: 'ar'  },
  { id: '82', year: 1982, label: 'Espagne 1982',             hostCountry: 'Espagne',            hostFlag: '🇪🇸', totalStickers: 427, bgGradient: BG.es,  colKey: 'es'  },
  { id: '86', year: 1986, label: 'Mexique 1986',             hostCountry: 'Mexique',            hostFlag: '🇲🇽', totalStickers: 427, bgGradient: BG.mx,  colKey: 'mx'  },
  { id: '90', year: 1990, label: 'Italie 1990',              hostCountry: 'Italie',             hostFlag: '🇮🇹', totalStickers: 448, bgGradient: BG.it,  colKey: 'it'  },
  { id: '94', year: 1994, label: 'États-Unis 1994',          hostCountry: 'États-Unis',         hostFlag: '🇺🇸', totalStickers: 444, bgGradient: BG.us,  colKey: 'us'  },
  { id: '98', year: 1998, label: 'France 1998',              hostCountry: 'France',             hostFlag: '🇫🇷', totalStickers: 561, bgGradient: BG.fr,  colKey: 'fr'  },
  { id: '02', year: 2002, label: 'Corée-Japon 2002',         hostCountry: 'Corée/Japon',        hostFlag: '🇯🇵', totalStickers: 576, bgGradient: BG.jp,  colKey: 'jp'  },
  { id: '06', year: 2006, label: 'Allemagne 2006',           hostCountry: 'Allemagne',          hostFlag: '🇩🇪', totalStickers: 597, bgGradient: BG.de,  colKey: 'de'  },
  { id: '10', year: 2010, label: 'Afrique du Sud 2010',      hostCountry: 'Afrique du Sud',     hostFlag: '🇿🇦', totalStickers: 639, bgGradient: BG.za,  colKey: 'za'  },
  { id: '14', year: 2014, label: 'Brésil 2014',              hostCountry: 'Brésil',             hostFlag: '🇧🇷', totalStickers: 640, bgGradient: BG.br,  colKey: 'br'  },
  { id: '18', year: 2018, label: 'Russie 2018',              hostCountry: 'Russie',             hostFlag: '🇷🇺', totalStickers: 682, bgGradient: BG.ru,  colKey: 'ru'  },
  { id: '22', year: 2022, label: 'Qatar 2022',               hostCountry: 'Qatar',              hostFlag: '🇶🇦', totalStickers: 670, bgGradient: BG.qa,  colKey: 'qa'  },
  { id: '26', year: 2026, label: 'USA/Canada/Mexique 2026',  hostCountry: 'USA/Canada/Mexique', hostFlag: '🌎',  totalStickers: 1034, bgGradient: BG.us,  colKey: 'us'  },
];

// ─── Stickers data ───────────────────────────────────────────────────────────
// 1970–2022 (sauf 1994) : checklists officielles Panini, une par fichier dans ./checklists.
// 1994 : saisie partielle à la main (444 stickers dans l'album international : 15 villes et stades,
// 21 équipes × 19 et 3 équipes × 10 ; checklist officielle encore à trouver). 2026 : codes officiels saisis dans ./editions/e26.ts.

const CHECKLISTS = import.meta.glob<string>('./checklists/*.ts', { eager: true, import: 'default' });

export const STICKERS_BY_EDITION: Record<string, Sticker[]> = { '94': STICKERS_94, '26': STICKERS_26 };

for (const edition of EDITIONS) {
  const text = CHECKLISTS[`./checklists/${edition.id}.ts`];
  if (!text) continue;
  STICKERS_BY_EDITION[edition.id] = parseChecklist(edition, text);
  edition.totalStickers = STICKERS_BY_EDITION[edition.id].length; // taille exacte, même si une ligne est ajoutée
}

// ─── Index des joueurs ───────────────────────────────────────────────────────
// Les légendes de ./players gardent leur fiche ; tout joueur reçoit la sienne.
// Les clés des checklists sont calculées à l'import (même joueur sous deux orthographes) ;
// en 1994 et 2026, un joueur sans clé est relié par nom exact et nationalité.
// editionIds = albums où le joueur a réellement un sticker.

const normName = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const slug = (s: string) => normName(s).replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const byName = new Map<string, string>(); // « nationalité|nom » → clé

for (const p of Object.values(PLAYERS)) {
  p.editionIds = [];
  byName.set(`${p.nationality}|${normName(p.name)}`, p.key);
}
for (const edition of EDITIONS) {
  for (const s of STICKERS_BY_EDITION[edition.id] ?? []) {
    const p = s.player;
    if (!p || s.category === 'badge' || (s.category !== 'player' && !p.playerKey && !p.position)) continue;
    const nameKey = `${p.nationality}|${normName(p.name)}`;
    if (!p.playerKey) {
      let k = byName.get(nameKey);
      if (!k) {
        const base = slug(p.name) || `joueur-${s.id}`;
        k = base;
        for (let i = 2; PLAYERS[k]; i++) k = `${base}-${i}`;
      }
      p.playerKey = k;
    }
    byName.set(nameKey, p.playerKey);
    const known = (PLAYERS[p.playerKey] ??= {
      key: p.playerKey, name: p.name, flag: p.flag, nationality: p.nationality, position: p.position ?? '', editionIds: [],
    });
    if (!known.editionIds.includes(edition.id)) known.editionIds.push(edition.id);
    if (!known.position && p.position) known.position = p.position;
  }
}
