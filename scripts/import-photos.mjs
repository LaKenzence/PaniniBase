/**
 * import-photos.mjs — conversion ponctuelle (déjà exécutée) des photos libres de la PR 1
 * (Wikimedia Commons, via Wikidata : src/data/photos.ts et src/data/squad-photos/*.ts de la
 * branche ameliorations-checklists-i18n) vers src/data/photos/.
 *
 * Usage : node scripts/import-photos.mjs <dossier avec photos.ts, checklists/ et squad-photos/>
 *
 * Sortie : src/data/photos/<édition>.ts (numéro du sticker → photo) et src/data/photos/players.ts
 * (clé joueur → photo). Une photo = [chemin, auteur, licence] ; le chemin est raccourci
 * (voir src/lib/photos.ts) et le lien de la licence se déduit de son nom.
 */
import fs from 'node:fs';
import path from 'node:path';

const SRC = process.argv[2];
const OUT = path.join(import.meta.dirname, '..', 'src', 'data', 'photos');

// « https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/X.jpg/500px-X.jpg?utm… » → « t:a/ab/X.jpg/500px-X.jpg »
const shorten = (url) => {
  const u = url.split('?')[0];
  const m = u.match(/^https:\/\/(thumb|upload)\.wikimedia\.org\/wikipedia\/commons\/(?:thumb\/)?(.*)$/);
  if (!m) throw new Error(`URL inattendue : ${url}`);
  return `${m[1][0]}:${m[2]}`;
};
const evalObject = (file, re) => Function(`return ${fs.readFileSync(file, 'utf8').match(re)[1]}`)();
const header = (what) => [
  '// Généré par scripts/import-photos.mjs — ne pas modifier à la main.',
  '// Photos libres de Wikimedia Commons (reprises de la PR 1). Auteur et licence sont affichés',
  '// sur la fiche du sticker (obligatoire). ' + what,
  '',
].join('\n');

let total = 0;
for (const file of fs.readdirSync(path.join(SRC, 'squad-photos'))) {
  const id = file.replace('.ts', '');
  const photos = evalObject(path.join(SRC, 'squad-photos', file), /= (\{.*\});/s);
  const checklist = JSON.parse(fs.readFileSync(path.join(SRC, 'checklists', file), 'utf8').match(/const checklist = (".*");/s)[1]);
  const out = {};
  for (const line of checklist.split('\n')) {
    const [num, code, section, kind, name] = line.split('|');
    const p = kind[0] === 'P' && photos[`${section}|${name}`];
    if (p) out[code || num] = [shorten(p[0]), p[1], p[2]];
  }
  total += Object.keys(out).length;
  fs.writeFileSync(path.join(OUT, `${id}.ts`), `${header('Numéro du sticker → [chemin, auteur, licence].')}\nexport default ${JSON.stringify(out)} as Record<string, [string, string, string]>;\n`);
}

const legends = evalObject(path.join(SRC, 'photos.ts'), /PHOTOS: Record<string, PlayerPhoto> = (\{.*\});/s);
const players = Object.fromEntries(Object.entries(legends).map(([k, p]) => [k, [shorten(p.url), p.author, p.license]]));
fs.writeFileSync(path.join(OUT, 'players.ts'), `${header('Clé joueur → [chemin, auteur, licence].')}\nexport default ${JSON.stringify(players, null, 0).replace(/\],"/g, '],\n"')} as Record<string, [string, string, string]>;\n`);
console.log(`${total} photos de stickers, ${Object.keys(players).length} photos de joueurs`);
