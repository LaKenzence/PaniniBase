import type { Sticker } from '../../types';
import { mkPlayer, mkBadge } from '../helpers';

// ── 1970 Mexique ──────────────────────────────────────────────────────────
export const STICKERS_70: Sticker[] = [
  mkBadge('70', 1, 'Mexique', '🇲🇽', 'mx'),
  mkPlayer('70', 2,  'Ignacio Calderón',   'Mexique',  '🇲🇽', 'mx', 'Gardien',   1, 'Cruz Azul'),
  mkPlayer('70', 3,  'Gustavo Peña',       'Mexique',  '🇲🇽', 'mx', 'Milieu',    5, 'Cruz Azul'),
  mkPlayer('70', 4,  'Javier Valdivia',    'Mexique',  '🇲🇽', 'mx', 'Défenseur', 3, 'Guadalajara'),
  mkBadge('70', 20, 'Brésil', '🇧🇷', 'br'),
  mkPlayer('70', 21, 'Pelé',               'Brésil',   '🇧🇷', 'br', 'Attaquant', 10,'Santos',      'pele', true),
  mkPlayer('70', 22, 'Rivelino',           'Brésil',   '🇧🇷', 'br', 'Milieu',    11,'Corinthians'),
  mkPlayer('70', 23, 'Tostão',             'Brésil',   '🇧🇷', 'br', 'Attaquant', 9, 'Cruzeiro'),
  mkPlayer('70', 24, 'Jairzinho',          'Brésil',   '🇧🇷', 'br', 'Attaquant', 8, 'Botafogo'),
  mkPlayer('70', 25, 'Carlos Alberto',     'Brésil',   '🇧🇷', 'br', 'Défenseur', 6, 'Santos'),
  mkBadge('70', 40, 'Italie', '🇮🇹', 'it'),
  mkPlayer('70', 41, 'Gigi Riva',          'Italie',   '🇮🇹', 'it', 'Attaquant', 11,'Cagliari'),
  mkPlayer('70', 42, 'Sandro Mazzola',     'Italie',   '🇮🇹', 'it', 'Milieu',    10,'Inter'),
  mkPlayer('70', 43, 'Roberto Boninsegna', 'Italie',   '🇮🇹', 'it', 'Attaquant', 9, 'Inter'),
  mkBadge('70', 55, 'Allemagne', '🇩🇪', 'de'),
  mkPlayer('70', 56, 'Gerd Müller',        'Allemagne','🇩🇪', 'de', 'Attaquant', 13,'Bayern M.',   'gerdmuller', true),
  mkPlayer('70', 57, 'Franz Beckenbauer',  'Allemagne','🇩🇪', 'de', 'Défenseur', 5, 'Bayern M.',   'beckenbauer'),
  mkPlayer('70', 58, 'Uwe Seeler',         'Allemagne','🇩🇪', 'de', 'Attaquant', 9, 'Hamburg'),
  mkBadge('70', 70, 'Uruguay', '🇺🇾', 'uy'),
  mkPlayer('70', 71, 'Luis Cubilla',       'Uruguay',  '🇺🇾', 'uy', 'Attaquant', 7, 'Nacional'),
  mkPlayer('70', 72, 'Pedro Rocha',        'Uruguay',  '🇺🇾', 'uy', 'Milieu',    10,'Peñarol'),
  mkBadge('70', 80, 'Angleterre', '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'en'),
  mkPlayer('70', 81, 'Bobby Charlton',     'Angleterre','🏴󠁧󠁢󠁥󠁮󠁧󠁿','en', 'Milieu',   9, 'Man Utd'),
  mkPlayer('70', 82, 'Geoff Hurst',        'Angleterre','🏴󠁧󠁢󠁥󠁮󠁧󠁿','en', 'Attaquant',10,'West Ham'),
  mkPlayer('70', 83, 'Bobby Moore',        'Angleterre','🏴󠁧󠁢󠁥󠁮󠁧󠁿','en', 'Défenseur',6, 'West Ham'),
];
