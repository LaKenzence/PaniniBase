import type { Sticker } from '../../types';
import { mkPlayer, mkBadge } from '../helpers';

// ── 1978 Argentine ────────────────────────────────────────────────────────
export const STICKERS_78: Sticker[] = [
  mkBadge('78', 1, 'Argentine', '🇦🇷', 'ar'),
  mkPlayer('78', 2,  'Mario Kempes',       'Argentine','🇦🇷', 'ar', 'Attaquant', 10,'Valencia',    'kempes', true),
  mkPlayer('78', 3,  'Daniel Passarella',  'Argentine','🇦🇷', 'ar', 'Défenseur', 6, 'River Plate'),
  mkPlayer('78', 4,  'Osvaldo Ardiles',    'Argentine','🇦🇷', 'ar', 'Milieu',    1, 'Huracán'),
  mkPlayer('78', 5,  'Leopoldo Luque',     'Argentine','🇦🇷', 'ar', 'Attaquant', 9, 'River Plate'),
  mkBadge('78', 20, 'Pays-Bas', '🇳🇱', 'nl'),
  mkPlayer('78', 21, 'Rob Rensenbrink',    'Pays-Bas', '🇳🇱', 'nl', 'Attaquant', 11,'Anderlecht', undefined, true),
  mkPlayer('78', 22, 'Johan Neeskens',     'Pays-Bas', '🇳🇱', 'nl', 'Milieu',    8, 'Barcelone'),
  mkPlayer('78', 23, 'Ruud Krol',          'Pays-Bas', '🇳🇱', 'nl', 'Défenseur', 3, 'Ajax'),
  mkBadge('78', 35, 'Brésil', '🇧🇷', 'br'),
  mkPlayer('78', 36, 'Zico',               'Brésil',   '🇧🇷', 'br', 'Milieu',    10,'Flamengo',    'zico', true),
  mkPlayer('78', 37, 'Rivelino',           'Brésil',   '🇧🇷', 'br', 'Milieu',    11,'Fluminense'),
  mkBadge('78', 50, 'Allemagne', '🇩🇪', 'de'),
  mkPlayer('78', 51, 'Karl-Heinz Rummenigge','Allemagne','🇩🇪','de', 'Attaquant', 11,'Bayern M.',  'rummenigge'),
  mkPlayer('78', 52, 'Sepp Maier',         'Allemagne','🇩🇪', 'de', 'Gardien',   1, 'Bayern M.'),
  mkBadge('78', 65, 'Italie', '🇮🇹', 'it'),
  mkPlayer('78', 66, 'Paolo Rossi',        'Italie',   '🇮🇹', 'it', 'Attaquant', 9, 'Vicenza',     'paolorossi'),
  mkPlayer('78', 67, 'Dino Zoff',          'Italie',   '🇮🇹', 'it', 'Gardien',   1, 'Juventus'),
  mkBadge('78', 80, 'Pologne', '🇵🇱', 'pl'),
  mkPlayer('78', 81, 'Grzegorz Lato',      'Pologne',  '🇵🇱', 'pl', 'Attaquant', 7, 'Stal Mielec'),
  mkPlayer('78', 82, 'Zbigniew Boniek',    'Pologne',  '🇵🇱', 'pl', 'Attaquant', 10,'Widzew'),
];
