import type { Sticker } from '../../types';
import { mkPlayer, mkBadge } from '../helpers';

// ── 1986 Mexique ──────────────────────────────────────────────────────────
export const STICKERS_86: Sticker[] = [
  mkBadge('86', 1, 'Argentine', '🇦🇷', 'ar'),
  mkPlayer('86', 2,  'Diego Maradona',     'Argentine','🇦🇷', 'ar', 'Milieu',    10,'Napoli',      'maradona', true),
  mkPlayer('86', 3,  'Jorge Burruchaga',   'Argentine','🇦🇷', 'ar', 'Milieu',    7, 'Nantes'),
  mkPlayer('86', 4,  'Jorge Valdano',      'Argentine','🇦🇷', 'ar', 'Attaquant', 11,'Real Madrid'),
  mkPlayer('86', 5,  'Daniel Passarella',  'Argentine','🇦🇷', 'ar', 'Défenseur', 6, 'Fiorentina'),
  mkBadge('86', 25, 'Allemagne', '🇩🇪', 'de'),
  mkPlayer('86', 26, 'Lothar Matthäus',    'Allemagne','🇩🇪', 'de', 'Milieu',    10,'Bayern M.', 'lothar', true),
  mkPlayer('86', 27, 'Karl-Heinz Rummenigge','Allemagne','🇩🇪','de','Attaquant',11,'Inter',     'rummenigge'),
  mkPlayer('86', 28, 'Rudi Völler',        'Allemagne','🇩🇪', 'de', 'Attaquant', 9, 'Werder'),
  mkBadge('86', 50, 'France', '🇫🇷', 'fr'),
  mkPlayer('86', 51, 'Michel Platini',     'France',   '🇫🇷', 'fr', 'Milieu',    10,'Juventus',   'platini', true),
  mkPlayer('86', 52, 'Jean Tigana',        'France',   '🇫🇷', 'fr', 'Milieu',    6, 'Lyon'),
  mkPlayer('86', 53, 'Alain Giresse',      'France',   '🇫🇷', 'fr', 'Milieu',    8, 'Marseille'),
  mkBadge('86', 70, 'Brésil', '🇧🇷', 'br'),
  mkPlayer('86', 71, 'Zico',               'Brésil',   '🇧🇷', 'br', 'Milieu',    10,'Udinese',    'zico'),
  mkPlayer('86', 72, 'Sócrates',           'Brésil',   '🇧🇷', 'br', 'Milieu',    8, 'Fiorentina'),
  mkPlayer('86', 73, 'Careca',             'Brésil',   '🇧🇷', 'br', 'Attaquant', 9, 'São Paulo'),
  mkBadge('86', 90, 'Mexique', '🇲🇽', 'mx'),
  mkPlayer('86', 91, 'Hugo Sánchez',       'Mexique',  '🇲🇽', 'mx', 'Attaquant', 9, 'Real Madrid'),
  mkBadge('86', 105, 'Angleterre', '🏴󠁧󠁢󠁥󠁮󠁧󠁿', 'en'),
  mkPlayer('86', 106, 'Gary Lineker',      'Angleterre','🏴󠁧󠁢󠁥󠁮󠁧󠁿','en','Attaquant', 10,'Everton', 'lineker', true),
  mkPlayer('86', 107, 'Bryan Robson',      'Angleterre','🏴󠁧󠁢󠁥󠁮󠁧󠁿','en','Milieu',    7, 'Man Utd'),
  mkBadge('86', 120, 'Espagne', '🇪🇸', 'es'),
  mkPlayer('86', 121, 'Emilio Butragueño', 'Espagne',  '🇪🇸', 'es', 'Attaquant', 7, 'Real Madrid'),
  mkPlayer('86', 122, 'Míchel',            'Espagne',  '🇪🇸', 'es', 'Milieu',    8, 'Real Madrid'),
  mkBadge('86', 135, 'Uruguay', '🇺🇾', 'uy'),
  mkPlayer('86', 136, 'Enzo Francescoli',  'Uruguay',  '🇺🇾', 'uy', 'Attaquant', 10,'River Plate', 'francescoli'),
];
