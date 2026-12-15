/**
 * build-checklists.ts — conversion ponctuelle (déjà exécutée) des albums 1970–2022
 * vers les checklists officielles Panini.
 *
 * Entrées :
 *  - les checklists officielles et les effectifs (Fjelstul World Cup Database) importés
 *    dans la PR 1 (branche ameliorations-checklists-i18n : src/data/checklists/*.ts,
 *    src/data/squads/*.ts), copiés dans un dossier passé en argument ;
 *  - les stickers saisis à la main (src/data/editions/eXX.ts au commit fc152ed), pour
 *    garder accents, clubs, clés joueur et brillants.
 *
 * Sorties :
 *  - src/data/checklists/<édition>.ts : une ligne par sticker
 *    « numéro|code|page|type|nom|poste|maillot|club|clé joueur » ;
 *  - src/data/legacyNumbers.ts : ancien numéro saisi à la main → numéro officiel,
 *    pour convertir les collections cochées avant la checklist.
 *
 * Usage : npx vite-node scripts/build-checklists.ts -- <dossier avec checklists/ et squads/>
 */
import fs from 'node:fs';
import path from 'node:path';
import { TEAMS } from '../src/data/teams';
import { PLAYERS } from '../src/data/players';
import type { Sticker, StickerNumber } from '../src/types';

const SRC = process.argv[process.argv.length - 1];
const ROOT = path.resolve(import.meta.dirname ?? __dirname, '..');
const OUT = path.join(ROOT, 'src', 'data', 'checklists');
const EDITION_IDS = ['70', '74', '78', '82', '86', '90', '98', '02', '06', '10', '14', '18', '22'];

const readStringExport = (file: string, re: RegExp) => {
  const m = fs.readFileSync(file, 'utf8').match(re);
  if (!m) throw new Error(`format inattendu : ${file}`);
  return m[1];
};
const readChecklist = (id: string): string => JSON.parse(readStringExport(path.join(SRC, 'checklists', `${id}.ts`), /const checklist = (".*");/s));
const readSquads = (id: string): Record<string, string> => {
  const file = path.join(SRC, 'squads', `${id}.ts`);
  if (!fs.existsSync(file)) return {};
  const body = readStringExport(file, /const squads: Record<string, string> = (\{.*\});/s);
  return Function(`return ${body}`)() as Record<string, string>;
};

// ─── Comparaison de noms (reprise de la PR 1) ────────────────────────────────
const normName = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\bjr\b\.?/g, 'junior');
const lastWord = (s: string) => normName(s).split(/\s+/).pop() ?? '';
const nameWords = (s: string) => normName(s).split(/[\s.]+/).filter((w) => w.length >= 4);

function findSamePlayer(rawNames: Array<{ name: string; shirt?: number }>, rawName: string, shirt?: number) {
  const names = rawNames.map((x) => ({ ...x, name: x.name.replace(/-/g, ' ') }));
  const name = rawName.replace(/-/g, ' ');
  const exact = names.findIndex((x) => normName(x.name) === normName(name));
  if (exact !== -1) return exact;
  const last = lastWord(name);
  const words = nameWords(name);
  const initial = (n: string) => (normName(n).split(/\s+/).length > 1 ? normName(n)[0] : '');
  return names.findIndex((x) => {
    const l = lastWord(x.name);
    const sameInitial = !initial(x.name) || !initial(name) || initial(x.name) === initial(name);
    return (l === last && sameInitial)
      || words.includes(l) || nameWords(x.name).includes(last)
      || (l.length >= 5 && l.slice(0, 5) === last.slice(0, 5) && Math.abs(l.length - last.length) <= 1 && sameInitial)
      || (shirt != null && x.shirt === shirt && l.slice(0, 4) === last.slice(0, 4));
  });
}

const compact = (s: string) => normName(s).replace(/[-'.]/g, '').split(/\s+/).filter(Boolean);
const samePerson = (a: string, b: string) => {
  const x = compact(a), y = compact(b);
  if (x.join('') === y.join('')) return true;
  if (x.length === 2 && y.length === 2 && x[0] === y[1] && x[1] === y[0]) return true;
  if (x.length < 2 || y.length < 2 || x[x.length - 1] !== y[y.length - 1]) return false;
  const [fx, fy] = [x[0], y[0]];
  return fx === fy || (fx.length === 1 && fy.startsWith(fx)) || (fy.length === 1 && fx.startsWith(fy));
};
const slug = (name: string) => normName(name).replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// ─── Liens entre Coupes du Monde ─────────────────────────────────────────────
const byNation = new Map<string, Array<{ key: string; name: string }>>();
const usedKeys = new Set<string>(Object.keys(PLAYERS));
for (const p of Object.values(PLAYERS)) byNation.set(p.nationality, [...(byNation.get(p.nationality) ?? []), { key: p.key, name: p.name }]);

function playerKeyFor(editionId: string, nation: string, name: string, handKey: string | undefined, placed: Set<string>) {
  let key = handKey;
  if (!key) key = (byNation.get(nation) ?? []).find((x) => !placed.has(x.key) && samePerson(x.name, name))?.key;
  if (!key) {
    const base = slug(name) || `joueur-${editionId}`;
    key = base;
    for (let i = 2; usedKeys.has(key) && !(byNation.get(nation) ?? []).some((x) => x.key === key && samePerson(x.name, name)); i++) key = `${base}-${i}`;
  }
  if (!(byNation.get(nation) ?? []).some((x) => x.key === key)) byNation.set(nation, [...(byNation.get(nation) ?? []), { key, name }]);
  usedKeys.add(key);
  placed.add(key);
  return key;
}

// ─── Conversion ──────────────────────────────────────────────────────────────
const TEAM_CODE_BY_NAME = Object.fromEntries(Object.entries(TEAMS).map(([code, t]) => [t.name, code]));
const POS_LETTER: Record<string, string> = { Gardien: 'G', 'Défenseur': 'D', Milieu: 'M', Attaquant: 'A' };
const teamOf = (s: Sticker) => s.teamName ?? s.player?.nationality ?? '';
const clean = (s: string) => s.replace(/[|\n]/g, ' ').trim();

const legacy: Record<string, Record<string, StickerNumber>> = {};
const sizes: Record<string, number> = {};

for (const id of EDITION_IDS) {
  const mod = await import(`../src/data/editions/e${id}.ts`);
  const hand: Sticker[] = mod[`STICKERS_${id}`];
  const squads = readSquads(id);
  const placed = new Set<string>();
  const usedHand = new Set<Sticker>();
  const out: string[] = [];
  const built: Array<{ number: StickerNumber; team: string; badge: boolean; name: string }> = [];

  for (const line of readChecklist(id).split('\n')) {
    const [num, code, section, kindRaw, rawName] = line.split('|');
    const number: StickerNumber = code || Number(num);
    const kind = kindRaw;
    let name = rawName;
    let pos = '', shirt = '', club = '', key = '';
    if (kindRaw[0] === 'P') {
      const pool = hand.filter((h) => h.player && h.category !== 'badge' && !usedHand.has(h) && teamOf(h) === section);
      const h = pool[findSamePlayer(pool.map((x) => ({ name: x.player!.name, shirt: x.player!.jerseyNumber })), rawName)];
      const teamCode = TEAM_CODE_BY_NAME[section];
      const squad = (teamCode && squads[teamCode] ? squads[teamCode].split(';') : []).map((e) => e.split('|'));
      const q = squad[findSamePlayer(squad.map(([sh, , n]) => ({ name: n, shirt: Number(sh) })), rawName)];
      if (h) usedHand.add(h);
      // Nom : saisi à la main, sinon celui de l'effectif s'il ne diffère que par les accents
      name = h?.player?.name ?? (q && normName(q[2]) === normName(rawName) ? q[2] : rawName);
      pos = h?.player?.position ? POS_LETTER[h.player.position] : (q?.[1] ?? '');
      shirt = String(h?.player?.jerseyNumber ?? (q ? q[0] : ''));
      club = h?.player?.club ?? '';
      key = playerKeyFor(id, section, name, h?.player?.playerKey, placed);
    }
    out.push([num, code, section, kind, name, pos, shirt === '0' ? '' : shirt, club, key].map((v) => clean(String(v))).join('|'));
    built.push({ number, team: section, badge: kindRaw[0] === 'B', name });
  }

  // Ancien numéro → nouveau : même page, même joueur (ou écusson de la même équipe)
  const free = [...built];
  const map: Record<string, StickerNumber> = {};
  for (const o of hand) {
    const isBadge = o.category === 'badge';
    const candidates = free.filter((n) => n.team === teamOf(o) && n.badge === isBadge);
    const i = isBadge ? 0 : findSamePlayer(candidates.map((n) => ({ name: n.name })), o.player?.name ?? '', o.player?.jerseyNumber);
    const match = candidates[i];
    if (!match) continue;
    free.splice(free.indexOf(match), 1);
    map[String(o.number)] = match.number;
  }
  legacy[id] = map;
  sizes[id] = out.length;

  fs.writeFileSync(path.join(OUT, `${id}.ts`), [
    '// Généré par scripts/build-checklists.ts à partir de la checklist officielle Panini (PR 1).',
    '// Postes et maillots : Joshua C. Fjelstul, The Fjelstul World Cup Database (https://github.com/jfjelstul/worldcup), licence CC-BY-NC-SA 4.0.',
    '// Une ligne par sticker, dans l\'ordre de l\'album :',
    '// numéro|code Panini|page|type (P joueur, B écusson, S spécial ; * = brillant)|nom|poste (G/D/M/A)|maillot|club|clé joueur',
    '// Corrections à la main bienvenues : garder 9 champs par ligne.',
    '',
    `export default ${JSON.stringify(out.join('\n'))};`,
    '',
  ].join('\n'));
  console.log(`${id}: ${out.length} stickers, ${Object.keys(map).length}/${hand.length} saisis à la main retrouvés`);
}

fs.writeFileSync(path.join(ROOT, 'src', 'data', 'legacyNumbers.ts'), [
  '// Généré par scripts/build-checklists.ts — ne pas modifier à la main.',
  '// Albums passés aux checklists officielles Panini : ancien numéro (saisi à la main) → numéro officiel.',
  '// Sert à convertir une seule fois les collections cochées avant le changement (voir lib/legacyNumbers.ts).',
  '// Un ancien numéro absent de la table n\'a pas d\'équivalent : il est retiré de la collection.',
  '',
  "import type { StickerNumber } from '../types';",
  '',
  `export const LEGACY_NUMBERS: Record<string, Record<string, StickerNumber>> = ${`{\n${Object.entries(legacy).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`).join("\n")}\n}`};`,
  '',
].join('\n'));
console.log('tailles', sizes);
