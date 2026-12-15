import type { Sticker } from '../../types';
import { mkPlayer, mkBadge } from '../helpers';

// ── 1982 Espagne ──────────────────────────────────────────────────────────
export const STICKERS_82: Sticker[] = [
  mkBadge('82', 1, 'Italie', '🇮🇹', 'it'),
  mkPlayer('82', 2,  'Paolo Rossi',        'Italie',   '🇮🇹', 'it', 'Attaquant', 9, 'Juventus',    'paolorossi', true),
  mkPlayer('82', 3,  'Dino Zoff',          'Italie',   '🇮🇹', 'it', 'Gardien',   1, 'Juventus'),
  mkPlayer('82', 4,  'Marco Tardelli',     'Italie',   '🇮🇹', 'it', 'Milieu',    14,'Juventus'),
  mkPlayer('82', 5,  'Giancarlo Antognoni','Italie',   '🇮🇹', 'it', 'Milieu',    10,'Fiorentina'),
  mkPlayer('82', 6,  'Bruno Conti',        'Italie',   '🇮🇹', 'it', 'Milieu',    7, 'Roma'),
  mkBadge('82', 30, 'Allemagne', '🇩🇪', 'de'),
  mkPlayer('82', 31, 'Karl-Heinz Rummenigge','Allemagne','🇩🇪','de','Attaquant', 11,'Bayern M.', 'rummenigge', true),
  mkPlayer('82', 32, 'Paul Breitner',      'Allemagne','🇩🇪', 'de', 'Milieu',    3, 'Bayern M.'),
  mkPlayer('82', 33, 'Klaus Fischer',      'Allemagne','🇩🇪', 'de', 'Attaquant', 9, 'Schalke'),
  mkBadge('82', 55, 'Brésil', '🇧🇷', 'br'),
  mkPlayer('82', 56, 'Zico',               'Brésil',   '🇧🇷', 'br', 'Milieu',    10,'Flamengo',    'zico', true),
  mkPlayer('82', 57, 'Falcão',             'Brésil',   '🇧🇷', 'br', 'Milieu',    5, 'Roma'),
  mkPlayer('82', 58, 'Sócrates',           'Brésil',   '🇧🇷', 'br', 'Milieu',    8, 'Corinthians'),
  mkPlayer('82', 59, 'Éder',               'Brésil',   '🇧🇷', 'br', 'Attaquant', 9, 'Atlético-MG'),
  mkBadge('82', 80, 'Argentine', '🇦🇷', 'ar'),
  mkPlayer('82', 81, 'Diego Maradona',     'Argentine','🇦🇷', 'ar', 'Milieu',    10,'Barcelone',   'maradona', true),
  mkPlayer('82', 82, 'Daniel Passarella',  'Argentine','🇦🇷', 'ar', 'Défenseur', 6, 'River Plate'),
  mkBadge('82', 100, 'France', '🇫🇷', 'fr'),
  mkPlayer('82', 101, 'Michel Platini',    'France',   '🇫🇷', 'fr', 'Milieu',    10,'Juventus',    'platini', true),
  mkPlayer('82', 102, 'Alain Giresse',     'France',   '🇫🇷', 'fr', 'Milieu',    8, 'Bordeaux'),
  mkPlayer('82', 103, 'Didier Six',        'France',   '🇫🇷', 'fr', 'Attaquant', 11,'Stuttgart'),
  mkBadge('82', 120, 'Espagne', '🇪🇸', 'es'),
  mkPlayer('82', 121, 'Roberto López Ufarte','Espagne','🇪🇸', 'es', 'Milieu',    7, 'Real Sociedad'),
  mkPlayer('82', 122, 'Jesús Zamora',      'Espagne',  '🇪🇸', 'es', 'Défenseur', 4, 'Real Madrid'),
  mkBadge('82', 140, 'Pologne', '🇵🇱', 'pl'),
  mkPlayer('82', 141, 'Zbigniew Boniek',   'Pologne',  '🇵🇱', 'pl', 'Attaquant', 11,'Juventus'),
  mkPlayer('82', 142, 'Grzegorz Lato',     'Pologne',  '🇵🇱', 'pl', 'Attaquant', 7, 'Atlanta'),
];
