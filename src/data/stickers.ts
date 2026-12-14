import type { Edition, Sticker } from '../types';
import { BG } from './helpers';
import { STICKERS_70 } from './editions/e70';
import { STICKERS_74 } from './editions/e74';
import { STICKERS_78 } from './editions/e78';
import { STICKERS_82 } from './editions/e82';
import { STICKERS_86 } from './editions/e86';
import { STICKERS_90 } from './editions/e90';
import { STICKERS_94 } from './editions/e94';
import { STICKERS_98 } from './editions/e98';
import { STICKERS_02 } from './editions/e02';
import { STICKERS_06 } from './editions/e06';
import { STICKERS_10 } from './editions/e10';
import { STICKERS_14 } from './editions/e14';
import { STICKERS_18 } from './editions/e18';
import { STICKERS_22 } from './editions/e22';
import { STICKERS_26 } from './editions/e26';

// Données découpées : une édition par fichier dans ./editions, helpers dans ./helpers.
export { BG } from './helpers';
export { PLAYERS } from './players';

// ─── Editions ────────────────────────────────────────────────────────────────

export const EDITIONS: Edition[] = [
  { id: '70', year: 1970, label: 'Mexique 1970',             hostCountry: 'Mexique',           hostFlag: '🇲🇽', totalStickers: 271, bgGradient: BG.mx,  colKey: 'mx'  },
  { id: '74', year: 1974, label: 'Allemagne 1974',           hostCountry: 'Allemagne',          hostFlag: '🇩🇪', totalStickers: 388, bgGradient: BG.de,  colKey: 'de'  },
  { id: '78', year: 1978, label: 'Argentine 1978',           hostCountry: 'Argentine',          hostFlag: '🇦🇷', totalStickers: 396, bgGradient: BG.ar,  colKey: 'ar'  },
  { id: '82', year: 1982, label: 'Espagne 1982',             hostCountry: 'Espagne',            hostFlag: '🇪🇸', totalStickers: 438, bgGradient: BG.es,  colKey: 'es'  },
  { id: '86', year: 1986, label: 'Mexique 1986',             hostCountry: 'Mexique',            hostFlag: '🇲🇽', totalStickers: 427, bgGradient: BG.mx,  colKey: 'mx'  },
  { id: '90', year: 1990, label: 'Italie 1990',              hostCountry: 'Italie',             hostFlag: '🇮🇹', totalStickers: 455, bgGradient: BG.it,  colKey: 'it'  },
  { id: '94', year: 1994, label: 'États-Unis 1994',          hostCountry: 'États-Unis',         hostFlag: '🇺🇸', totalStickers: 476, bgGradient: BG.us,  colKey: 'us'  },
  { id: '98', year: 1998, label: 'France 1998',              hostCountry: 'France',             hostFlag: '🇫🇷', totalStickers: 400, bgGradient: BG.fr,  colKey: 'fr'  },
  { id: '02', year: 2002, label: 'Corée-Japon 2002',         hostCountry: 'Corée/Japon',        hostFlag: '🇯🇵', totalStickers: 384, bgGradient: BG.jp,  colKey: 'jp'  },
  { id: '06', year: 2006, label: 'Allemagne 2006',           hostCountry: 'Allemagne',          hostFlag: '🇩🇪', totalStickers: 598, bgGradient: BG.de,  colKey: 'de'  },
  { id: '10', year: 2010, label: 'Afrique du Sud 2010',      hostCountry: 'Afrique du Sud',     hostFlag: '🇿🇦', totalStickers: 638, bgGradient: BG.za,  colKey: 'za'  },
  { id: '14', year: 2014, label: 'Brésil 2014',              hostCountry: 'Brésil',             hostFlag: '🇧🇷', totalStickers: 640, bgGradient: BG.br,  colKey: 'br'  },
  { id: '18', year: 2018, label: 'Russie 2018',              hostCountry: 'Russie',             hostFlag: '🇷🇺', totalStickers: 682, bgGradient: BG.ru,  colKey: 'ru'  },
  { id: '22', year: 2022, label: 'Qatar 2022',               hostCountry: 'Qatar',              hostFlag: '🇶🇦', totalStickers: 670, bgGradient: BG.qa,  colKey: 'qa'  },
  { id: '26', year: 2026, label: 'USA/Canada/Mexique 2026',  hostCountry: 'USA/Canada/Mexique', hostFlag: '🌎',  totalStickers: 1034, bgGradient: BG.us,  colKey: 'us'  },
];

// ─── Stickers data ───────────────────────────────────────────────────────────

export const STICKERS_BY_EDITION: Record<string, Sticker[]> = {
  '70': STICKERS_70,
  '74': STICKERS_74,
  '78': STICKERS_78,
  '82': STICKERS_82,
  '86': STICKERS_86,
  '90': STICKERS_90,
  '94': STICKERS_94,
  '98': STICKERS_98,
  '02': STICKERS_02,
  '06': STICKERS_06,
  '10': STICKERS_10,
  '14': STICKERS_14,
  '18': STICKERS_18,
  '22': STICKERS_22,
  '26': STICKERS_26,
};
