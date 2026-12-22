import { describe, it, expect } from 'vitest';
import { EDITIONS, STICKERS_BY_EDITION, PLAYERS } from '../data/stickers';
import { LEGACY_NUMBERS } from '../data/legacyNumbers';
import { migrateLegacyCollection, migrateLegacyTradeEntries } from '../lib/legacyNumbers';

const CHECKLIST_EDITIONS = ['70', '74', '78', '82', '86', '90', '98', '02', '06', '10', '14', '18', '22'];
const norm = (s = '') => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const find = (ed: string, name: string) => STICKERS_BY_EDITION[ed].find((s) => norm(s.player?.name) === norm(name));

describe('checklists officielles Panini 1970–2022', () => {
  it('chaque album est complet : autant de stickers que le total annoncé', () => {
    for (const ed of CHECKLIST_EDITIONS) {
      const edition = EDITIONS.find((e) => e.id === ed)!;
      expect(STICKERS_BY_EDITION[ed].length, `album ${ed}`).toBe(edition.totalStickers);
      expect(STICKERS_BY_EDITION[ed].length, `album ${ed}`).toBeGreaterThan(280);
    }
  });

  it('vrais numéros Panini (codes imprimés en 2022)', () => {
    expect(find('18', 'Kylian Mbappé')?.number).toBe(209);
    expect(find('06', 'Zinédine Zidane')?.number).toBe(467);
    expect(find('70', 'Pelé')?.number).toBe(180);
    expect(find('22', 'Kylian Mbappé')?.number).toBe('FRA19');
    expect(STICKERS_BY_EDITION['22'][0].number).toBe('00');
  });

  it('écussons, pages spéciales et joueurs ont la bonne catégorie et le bon drapeau', () => {
    const s22 = STICKERS_BY_EDITION['22'];
    expect(s22.find((s) => s.number === 'FRA2')?.category).toBe('badge');
    expect(s22.find((s) => s.number === 'FWC8')?.category).toBe('stadium');
    const mbappe = find('22', 'Kylian Mbappé')!;
    expect(mbappe.player).toMatchObject({ flag: '🇫🇷', position: 'Attaquant', playerKey: 'mbappe' });
    expect(mbappe.teamName).toBe('France');
  });

  it('la plupart des joueurs ont un poste (effectifs officiels)', () => {
    for (const ed of CHECKLIST_EDITIONS) {
      const players = STICKERS_BY_EDITION[ed].filter((s) => s.category === 'player' || (s.category === 'shiny' && s.player?.playerKey));
      const withPos = players.filter((s) => s.player?.position).length;
      expect(withPos / players.length, `album ${ed}`).toBeGreaterThan(0.6);
    }
  });

  it('relie un joueur d’une Coupe du Monde à l’autre et lui donne une fiche', () => {
    const keys = ['06', '10', '14', '18', '22'].map((ed) => STICKERS_BY_EDITION[ed].find((s) => /Messi$/.test(s.player?.name ?? ''))?.player?.playerKey);
    expect(new Set(keys)).toEqual(new Set(['messi']));
    expect(PLAYERS.messi.editionIds).toEqual(expect.arrayContaining(['06', '10', '14', '18', '22', '26']));
    // Un joueur absent des légendes reçoit aussi sa fiche
    const griezmann18 = find('18', 'Antoine Griezmann')!;
    expect(PLAYERS[griezmann18.player!.playerKey!].editionIds).toContain('18');
    const lloris = find('18', 'Hugo Lloris')!;
    expect(PLAYERS[lloris.player!.playerKey!]).toMatchObject({ nationality: 'France', editionIds: expect.arrayContaining(['10', '14', '18', '22']) });
  });

  it('chaque fiche joueur pointe vers des albums où il a vraiment un sticker', () => {
    for (const p of Object.values(PLAYERS)) {
      for (const ed of p.editionIds) {
        expect(STICKERS_BY_EDITION[ed].some((s) => s.player?.playerKey === p.key), `${p.key} / ${ed}`).toBe(true);
      }
    }
  });
});

describe('conversion des collections cochées avec les anciens numéros', () => {
  it('la table ne pointe que vers des stickers existants, sans collision', () => {
    for (const [ed, table] of Object.entries(LEGACY_NUMBERS)) {
      const codes = new Set(STICKERS_BY_EDITION[ed].map((s) => String(s.number)));
      const targets = Object.values(table).map(String);
      for (const t of targets) expect(codes.has(t), `${ed} → ${t}`).toBe(true);
      expect(new Set(targets).size, `album ${ed}`).toBe(targets.length);
    }
  });

  it('déplace les stickers cochés vers leur numéro officiel et retire ceux qui n’existent plus', () => {
    const { map, changed } = migrateLegacyCollection({
      '18-10': { stickerEditionId: '18', stickerNumber: 10, owned: true, duplicates: 2 },
      '18-999': { stickerEditionId: '18', stickerNumber: 999, owned: true, duplicates: 0 },
      '22-57': { stickerEditionId: '22', stickerNumber: '57', owned: true, duplicates: 0 },
      '26-FRA10': { stickerEditionId: '26', stickerNumber: 'FRA10', owned: true, duplicates: 1 },
      '94-1': { stickerEditionId: '94', stickerNumber: 1, owned: true, duplicates: 0 },
    });
    expect(changed).toBe(true);
    expect(map).toEqual({
      '18-209': { stickerEditionId: '18', stickerNumber: 209, owned: true, duplicates: 2 },
      '22-FRA19': { stickerEditionId: '22', stickerNumber: 'FRA19', owned: true, duplicates: 0 },
      '26-FRA10': { stickerEditionId: '26', stickerNumber: 'FRA10', owned: true, duplicates: 1 },
      '94-1': { stickerEditionId: '94', stickerNumber: 1, owned: true, duplicates: 0 },
    });
  });

  it('ne change rien quand aucun album converti n’est concerné', () => {
    const c = { '26-FRA10': { stickerEditionId: '26', stickerNumber: 'FRA10', owned: true, duplicates: 0 } };
    expect(migrateLegacyCollection(c)).toEqual({ map: c, changed: false });
  });

  it('convertit aussi les listes d’échange', () => {
    expect(migrateLegacyTradeEntries([
      { editionId: '18', number: 10 },
      { editionId: '18', number: 999 },
      { editionId: '26', number: 'FRA10' },
    ])).toEqual([{ editionId: '18', number: 209 }, { editionId: '26', number: 'FRA10' }]);
  });
});

describe('file d’attente de sync', () => {
  it('convertit les clés en attente', async () => {
    const { migrateLegacyKeys } = await import('../lib/legacyNumbers');
    expect(migrateLegacyKeys({ '18-10': true, '18-999': true, '26-FRA10': true })).toEqual({ '18-209': true, '26-FRA10': true });
  });
});

describe('équipes', () => {
  it('chaque page d’équipe est connue (nom français, drapeau, couleurs)', async () => {
    const { TEAM_BY_NAME } = await import('../data/teams');
    const { BG } = await import('../data/stickers');
    const PAGES = new Set(['Introduction', 'Stades', 'Histoire', 'Villes hôtes', 'Affiches', 'Musée FIFA', 'Légendes']);
    for (const ed of EDITIONS) {
      for (const s of STICKERS_BY_EDITION[ed.id]) {
        const page = s.teamName ?? '';
        if (PAGES.has(page)) continue;
        expect(TEAM_BY_NAME[page], `${ed.id} : ${page}`).toBeDefined();
        expect(BG[s.player?.colKey ?? ''], `${ed.id} : couleurs de ${page}`).toBeDefined();
      }
    }
  });
});

describe('export / import JSON', () => {
  it('exporte avec la version et réimporte sans conversion ; convertit un ancien export', async () => {
    const { parseCollectionExport } = await import('../lib/collection');
    const entry = { stickerEditionId: '18', stickerNumber: 10, owned: true, duplicates: 0 };
    expect(parseCollectionExport(JSON.stringify({ version: 1, collection: { '18-10': entry } }))).toEqual({ map: { '18-10': entry }, version: 1 });
    expect(parseCollectionExport(JSON.stringify({ '18-10': entry }))).toEqual({ map: { '18-10': entry }, version: 0 });
    expect(parseCollectionExport(JSON.stringify({ version: 1, collection: [] }))).toBeNull();
  });
});
