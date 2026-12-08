// Garde-fou des photos trouvées par recherche approximative (surnom, nom de famille seul, recherche par nom) :
// le nom du fichier Commons doit correspondre au joueur, sinon c'est souvent un homonyme
// (« Ray Richards » → photo du joueur de cricket Vivian Richards, « Leighton James » → Jim Leighton…).
// Volontairement strict : mieux vaut une case sans photo qu'un autre joueur.

const norm = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/ß/g, 'ss').replace(/[øö]/g, 'o').replace(/æ/g, 'ae').replace(/ł/g, 'l').replace(/[đð]/g, 'd').replace(/ı/g, 'i');
const tokens = (s) => norm(s).split(/[^a-z0-9]+/).filter(Boolean);

// Mots courants des noms de fichier qui ne disent rien de la personne
const FILLER = new Set(('cropped crop jpg jpeg png of the in at with and vs v fc cf sc ac press conference interview entrevista '
  + 'portrait headshot footballer football soccer player coach trainer training match game team squad national').split(' '));

function lev(a, b) {
  const d = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0];
    d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return d[b.length];
}
// Même mot, à une faute de transcription près (« Visoker » / « Vissoker », « Izchak » / « Itzhak »)
const same = (a, b) => a === b || (Math.min(a.length, b.length) >= 5 && lev(a, b) <= 2);

/** Le fichier de la photo (URL Commons) correspond-il au joueur `name` ? */
export function plausiblePhoto(name, url) {
  const file = decodeURIComponent(url.split('?')[0].split('/').pop()).replace(/^\d+px-/, '').replace(/\.[a-z]+$/i, '');
  const ft = tokens(file).filter((t) => !/^\d+$/.test(t) && !FILLER.has(t));
  // « A / B », « A & B », « A - B » : stickers à deux joueurs ; « Edgar Barreto (Diego Barreto) » : variantes du nom
  const alts = name.split(/\s+[/&-]\s+|\/|[()«»"]/).map((a) => tokens(a).filter((t) => t.length >= 2)).filter((w) => w.length);
  return alts.some((w) => {
    const last = w.at(-1);
    const idx = ft.findIndex((t) => same(t, last));
    if (idx < 0) return false;
    // Surnom seul (« Piazza ») : il doit être le dernier mot du fichier (« Wilson_Piazza », pas « Leandro_Ávila »)
    if (w.length === 1) return idx === ft.length - 1;
    // Les autres mots du fichier font tous partie du nom (« Hamid » pour « Hamidreza », « M » pour « Marat »),
    // et il y en a au moins un : le nom de famille seul ne suffit pas (« Gică Popescu » n'est pas « Gabriel Popescu »)
    const inName = (t) => w.some((x) => same(x, t) || (t.length >= 3 && (x.startsWith(t) || t.startsWith(x))) || (t.length === 1 && x[0] === t));
    const others = ft.filter((_, i) => i !== idx);
    return others.length > 0 && others.every(inName);
  });
}
