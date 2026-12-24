import { describe, it, expect, beforeAll } from 'vitest';
import { en } from './en';
import { es } from './es';
import { translate, albumName, loadLang, useLangStore } from './index';
import { EDITIONS, STICKERS_BY_EDITION, PLAYERS } from '../data/stickers';
import { TEAMS_EN, TEAMS_ES } from './teams';

// Toutes les sources de l'appli, en texte brut (hors données, tests et i18n)
const sources = import.meta.glob(['../**/*.{ts,tsx}', '!../data/**', '!../**/*.test.*', '!../__tests__/**', '!./**'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** Textes passés à t(), tr() ou marqués N_() dans le code. */
const usedKeys = () => {
  const keys = new Set<string>();
  for (const src of Object.values(sources)) {
    for (const m of src.matchAll(/\b(?:t|tr|N_)\(\s*(['"`])((?:\\.|(?!\1).)*)\1/g)) keys.add(m[2].replace(/\\(['"`])/g, '$1'));
  }
  keys.add('Photo {team}'); // playerLabel(), dans i18n/index.ts
  keys.add('Écusson {team}'); // stickerName(), dans i18n/index.ts
  ['Gardien', 'Défenseur', 'Milieu', 'Attaquant'].forEach((k) => keys.add(k)); // postes des données
  // Noms d'albums (albumName) et pays hôtes
  for (const ed of EDITIONS) {
    keys.add(ed.hostCountry);
    keys.add(ed.label.replace(/ \d{4}$/, ''));
  }
  return keys;
};

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

describe('traductions', () => {
  const keys = usedKeys();
  beforeAll(() => Promise.all([loadLang('en'), loadLang('es')]));

  it.each([['en', en], ['es', es]] as const)('%s : chaque texte de l’appli est traduit', (_, dict) => {
    const missing = [...keys].filter((k) => !(k in dict) && !(k in TEAMS_EN));
    expect(missing).toEqual([]);
  });

  it.each([['en', en], ['es', es]] as const)('%s : pas de traduction orpheline', (_, dict) => {
    const orphans = Object.keys(dict).filter((k) => !keys.has(k));
    expect(orphans).toEqual([]);
  });

  it.each([['en', en], ['es', es]] as const)('%s : mêmes variables et mêmes formes plurielles que le français', (_, dict) => {
    const bad = Object.entries(dict).filter(([fr, tr]) => placeholders(fr) !== placeholders(tr) || fr.includes('|') !== tr.includes('|'));
    expect(bad).toEqual([]);
  });

  it('chaque équipe et nationalité des données est traduite', () => {
    const teams = new Set<string>();
    for (const ed of EDITIONS) for (const s of STICKERS_BY_EDITION[ed.id] ?? []) {
      if (s.teamName) teams.add(s.teamName);
      if (s.player?.nationality) teams.add(s.player.nationality);
    }
    for (const p of Object.values(PLAYERS)) teams.add(p.nationality);
    expect([...teams].filter((x) => !(x in TEAMS_EN))).toEqual([]);
    expect([...teams].filter((x) => !(x in TEAMS_ES))).toEqual([]);
  });

  it('choisit le pluriel selon la langue', () => {
    const k = '{n} doublon|{n} doublons';
    expect(translate('fr', k, { n: 0 })).toBe('0 doublon');
    expect(translate('fr', k, { n: 2 })).toBe('2 doublons');
    expect(translate('en', k, { n: 0 })).toBe('0 duplicates');
    expect(translate('en', k, { n: 1 })).toBe('1 duplicate');
  });

  it('traduit le pays d’un nom d’album et garde l’année', () => {
    expect(albumName('Mexique 1970', (s) => translate('en', s))).toBe('Mexico 1970');
  });

  it('charge un dictionnaire à la demande et prévient les composants', async () => {
    const before = useLangStore.getState().loaded;
    await loadLang('en'); // déjà chargé : rien ne change
    expect(useLangStore.getState().loaded).toBe(before);
    expect(translate('es', 'Albums')).not.toBe('');
  });

  it('retombe sur le français pour un texte inconnu', () => {
    expect(translate('en', 'Texte absent du dictionnaire')).toBe('Texte absent du dictionnaire');
  });
});
