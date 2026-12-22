import type { Sticker, StickerCategory } from '../types';

// ─── Gradient palette ────────────────────────────────────────────────────────

export const BG: Record<string, string> = {
  fr: 'linear-gradient(160deg,#002395 0%,#002395 50%,#ED2939 100%)',
  br: 'linear-gradient(160deg,#009c3b 0%,#009c3b 50%,#FFDF00 100%)',
  de: 'linear-gradient(160deg,#222 0%,#C00 50%,#FFCE00 100%)',
  ar: 'linear-gradient(160deg,#74ACDF 0%,#fff 50%,#74ACDF 100%)',
  it: 'linear-gradient(160deg,#009246 0%,#fff 50%,#CE2B37 100%)',
  nl: 'linear-gradient(160deg,#AE1C28 0%,#fff 50%,#21468B 100%)',
  es: 'linear-gradient(160deg,#c60b1e 0%,#ffc400 50%,#c60b1e 100%)',
  cr: 'linear-gradient(160deg,#D21034 0%,#fff 50%,#0E3A8C 100%)',
  pt: 'linear-gradient(160deg,#006600 0%,#C00 50%,#003399 100%)',
  en: 'linear-gradient(160deg,#C8102E 0%,#fff 50%,#012169 100%)',
  jp: 'linear-gradient(160deg,#BC002D 0%,#fff 50%,#003087 100%)',
  za: 'linear-gradient(160deg,#007A4D 0%,#FFB612 50%,#DE3831 100%)',
  ru: 'linear-gradient(160deg,#fff 0%,#0039A6 50%,#D52B1E 100%)',
  qa: 'linear-gradient(160deg,#8D1B3D 0%,#fff 50%,#8D1B3D 100%)',
  us: 'linear-gradient(160deg,#002868 0%,#fff 50%,#BF0A30 100%)',
  be: 'linear-gradient(160deg,#000 0%,#FAE042 50%,#EF3340 100%)',
  mx: 'linear-gradient(160deg,#006847 0%,#fff 50%,#CE1126 100%)',
  ma: 'linear-gradient(160deg,#C1272D 0%,#006233 50%,#C1272D 100%)',
  sn: 'linear-gradient(160deg,#00853F 0%,#FDEF42 50%,#E31B23 100%)',
  gh: 'linear-gradient(160deg,#006B3F 0%,#FCD116 50%,#CE1126 100%)',
  cm: 'linear-gradient(160deg,#007A5E 0%,#CE1126 50%,#FCD116 100%)',
  ng: 'linear-gradient(160deg,#008751 0%,#fff 50%,#008751 100%)',
  au: 'linear-gradient(160deg,#00008B 0%,#fff 50%,#FF0000 100%)',
  kr: 'linear-gradient(160deg,#003478 0%,#fff 50%,#CD2E3A 100%)',
  ir: 'linear-gradient(160deg,#239f40 0%,#fff 50%,#DA0000 100%)',
  ec: 'linear-gradient(160deg,#FFD100 0%,#003580 50%,#E30613 100%)',
  pl: 'linear-gradient(160deg,#fff 0%,#DC143C 50%,#fff 100%)',
  ch: 'linear-gradient(160deg,#DA0001 0%,#fff 50%,#DA0001 100%)',
  dk: 'linear-gradient(160deg,#C60C30 0%,#fff 50%,#C60C30 100%)',
  uy: 'linear-gradient(160deg,#5EB6E4 0%,#fff 50%,#5EB6E4 100%)',
  mx2: 'linear-gradient(160deg,#006847 0%,#fff 50%,#CE1126 100%)',
  ca: 'linear-gradient(160deg,#FF0000 0%,#fff 50%,#FF0000 100%)',
  tr: 'linear-gradient(160deg,#E30A17 0%,#fff 50%,#E30A17 100%)',
  ro: 'linear-gradient(160deg,#002B7F 0%,#FCD116 50%,#CE1126 100%)',
  ye: 'linear-gradient(160deg,#CE1126 0%,#fff 50%,#007A3D 100%)',
  bul: 'linear-gradient(160deg,#FFFFFF 0%,#009B74 50%,#D62612 100%)',
  cs: 'linear-gradient(160deg,#D7141A 0%,#fff 50%,#11457E 100%)',
};

// ─── Editions ────────────────────────────────────────────────────────────────

// ─── Helpers ─────────────────────────────────────────────────────────────────

// Le numéro affiché = le code Panini tel quel (ex: 'MEX14', 'FWC3').
// On NE PARSE PAS les chiffres : ça créerait des collisions (MEX1, FRA1, ARG1 -> tous '1').
const parseStickerNumber = (n: string | number): string | number => n;

export const mkPlayer = (
  editionId: string, 
  n: string | number, 
  name: string, 
  team: string,
  flag: string, 
  colKey: string, 
  pos: 'Gardien' | 'Défenseur' | 'Milieu' | 'Attaquant',
  jersey: number, 
  club: string, 
  playerKey?: string, 
  isShiny = false, 
  imageUrl?: string
): Sticker => ({
  id: `${editionId}-${n}`,
  editionId,
  number: parseStickerNumber(n),
  category: isShiny ? 'shiny' : 'player',
  isShiny,
  imageUrl,
  player: { name, nationality: team, flag, position: pos, jerseyNumber: jersey, club, colKey, playerKey },
  teamName: team,
});

export const mkBadge = (editionId: string, n: string | number, teamName: string, flag: string, colKey: string): Sticker => ({
  id: `${editionId}-${n}`,
  editionId,
  number: parseStickerNumber(n),
  category: 'badge',
  isShiny: false,
  teamName,
  player: { name: `Écusson ${teamName}`, nationality: teamName, flag, colKey },
});

export const mkSpecial = (
  editionId: string, 
  idSuffix: string | number, 
  name: string, 
  category: StickerCategory, 
  teamName: string, 
  flag: string, 
  colKey: string,
  imageUrl?: string
): Sticker => ({
  id: `${editionId}-${idSuffix}`,
  editionId,
  number: parseStickerNumber(idSuffix),
  category,
  isShiny: category === 'shiny',
  imageUrl,
  teamName,
  player: { name, nationality: teamName, flag, colKey },
});
