import type { Sticker } from '../../types';
import { mkPlayer, mkBadge } from '../helpers';

// ── 1974 Allemagne ────────────────────────────────────────────────────────
export const STICKERS_74: Sticker[] = [
  mkBadge('74', 1, 'Allemagne', '🇩🇪', 'de'),
  mkPlayer('74', 2,  'Franz Beckenbauer',  'Allemagne','🇩🇪', 'de', 'Défenseur', 5, 'Bayern M.', 'beckenbauer', true),
  mkPlayer('74', 3,  'Gerd Müller',        'Allemagne','🇩🇪', 'de', 'Attaquant', 13,'Bayern M.', 'gerdmuller'),
  mkPlayer('74', 4,  'Sepp Maier',         'Allemagne','🇩🇪', 'de', 'Gardien',   1, 'Bayern M.'),
  mkPlayer('74', 5,  'Paul Breitner',      'Allemagne','🇩🇪', 'de', 'Défenseur', 3, 'Bayern M.'),
  mkPlayer('74', 6,  'Bernd Hölzenbein',   'Allemagne','🇩🇪', 'de', 'Attaquant', 11,'Eintracht'),
  mkBadge('74', 20, 'Pays-Bas', '🇳🇱', 'nl'),
  mkPlayer('74', 21, 'Johan Cruyff',       'Pays-Bas', '🇳🇱', 'nl', 'Attaquant', 14,'Barcelone',  'cruyff', true),
  mkPlayer('74', 22, 'Johan Neeskens',     'Pays-Bas', '🇳🇱', 'nl', 'Milieu',    8, 'Ajax'),
  mkPlayer('74', 23, 'Rob Rensenbrink',    'Pays-Bas', '🇳🇱', 'nl', 'Attaquant', 11,'Anderlecht'),
  mkBadge('74', 35, 'Brésil', '🇧🇷', 'br'),
  mkPlayer('74', 36, 'Rivelino',           'Brésil',   '🇧🇷', 'br', 'Milieu',    11,'Fluminense'),
  mkPlayer('74', 37, 'Leivinha',           'Brésil',   '🇧🇷', 'br', 'Milieu',    10,'Atletico-MG'),
  mkBadge('74', 50, 'Italie', '🇮🇹', 'it'),
  mkPlayer('74', 51, 'Dino Zoff',          'Italie',   '🇮🇹', 'it', 'Gardien',   1, 'Juventus'),
  mkPlayer('74', 52, 'Romeo Benetti',      'Italie',   '🇮🇹', 'it', 'Milieu',    6, 'Milan'),
  mkBadge('74', 65, 'Pologne', '🇵🇱', 'pl'),
  mkPlayer('74', 66, 'Grzegorz Lato',      'Pologne',  '🇵🇱', 'pl', 'Attaquant', 7, 'Stal Mielec'),
  mkPlayer('74', 67, 'Kazimierz Deyna',    'Pologne',  '🇵🇱', 'pl', 'Milieu',    10,'Legia Varsovie'),
  mkBadge('74', 80, 'Argentine', '🇦🇷', 'ar'),
  mkPlayer('74', 81, 'Mario Kempes',       'Argentine','🇦🇷', 'ar', 'Attaquant', 10,'Valencia'),
  mkPlayer('74', 82, 'René Houseman',      'Argentine','🇦🇷', 'ar', 'Attaquant', 7, 'Huracán'),
];
