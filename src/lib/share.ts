import { EDITIONS, STICKERS_BY_EDITION } from '../data/stickers';
import type { CollectionMap, Sticker } from '../types';
import { collectionKey } from './collection';
import { t, albumName } from '../i18n';

/** Un double à partager : le sticker et son nombre d'exemplaires en trop. */
export interface DupeItem {
  sticker: Sticker;
  count: number;
}

export interface ShareList {
  editionId: string;
  missing: Sticker[];
  dupes: DupeItem[];
}

/** Liste des manquants et des doubles d'un album, dans l'ordre de l'album. */
export function buildShareList(editionId: string, collection: CollectionMap): ShareList {
  const missing: Sticker[] = [];
  const dupes: DupeItem[] = [];
  for (const s of STICKERS_BY_EDITION[editionId] ?? []) {
    const entry = collection[collectionKey(editionId, s.number)];
    if (!entry?.owned) missing.push(s);
    else if (entry.duplicates > 0) dupes.push({ sticker: s, count: entry.duplicates });
  }
  return { editionId, missing, dupes };
}

// ─── Compression des codes ───────────────────────────────────────────────────
// Les codes se suivent souvent (1, 2, 3… ou MEX1, MEX2…) : on les regroupe en
// plages « 1-3 » ou « MEX1-20 ». Le préfixe garde les zéros de tête ('00' → '0' + 0).

const SPLIT = /^(.*?)(0|[1-9]\d*)$/;

const splitCode = (code: string): { prefix: string; n: number } | null => {
  const m = SPLIT.exec(code);
  return m ? { prefix: m[1], n: Number(m[2]) } : null;
};

/** Regroupe des codes consécutifs en jetons lisibles : ['1','2','3','7'] → ['1-3','7']. */
export function compactCodes(codes: Array<string | number>): string[] {
  const out: string[] = [];
  let i = 0;
  const list = codes.map(String);
  while (i < list.length) {
    const start = splitCode(list[i]);
    let j = i;
    if (start) {
      while (j + 1 < list.length) {
        const next = splitCode(list[j + 1]);
        if (!next || next.prefix !== start.prefix || next.n !== start.n + (j + 1 - i)) break;
        j++;
      }
    }
    if (j - i >= 2) out.push(`${list[i]}-${start!.n + (j - i)}`);
    else for (let k = i; k <= j; k++) out.push(list[k]);
    i = j + 1;
  }
  return out;
}

/** Inverse de compactCodes pour un jeton : '1-3' → ['1','2','3'], 'MEX4-6' → ['MEX4','MEX5','MEX6']. */
export function expandToken(token: string, max = 2000): string[] {
  const dash = token.lastIndexOf('-');
  if (dash <= 0) return token ? [token] : [];
  const start = splitCode(token.slice(0, dash));
  const end = Number(token.slice(dash + 1));
  if (!start || !Number.isInteger(end) || end < start.n || end - start.n > max) return [];
  const out: string[] = [];
  for (let n = start.n; n <= end; n++) out.push(`${start.prefix}${n}`);
  return out;
}

// ─── Lien de partage ─────────────────────────────────────────────────────────
// Format : /partage/:editionId?m=1-5,9,FRA3&d=12*2,40&p=Pseudo
// Tout est dans l'URL : le lien marche sans compte et sans serveur.

const MAX_CODES = 3000;

/** Encode les doubles : '12*2' pour 2 exemplaires en trop, '12' pour un seul. */
function encodeDupes(dupes: DupeItem[]): string {
  // Les plages ne servent qu'aux doubles à 1 exemplaire, sinon on perd le nombre.
  const out: string[] = [];
  let run: string[] = [];
  const flush = () => { out.push(...compactCodes(run)); run = []; };
  for (const { sticker, count } of dupes) {
    if (count === 1) { run.push(String(sticker.number)); continue; }
    flush();
    out.push(`${sticker.number}*${count}`);
  }
  flush();
  return out.join(',');
}

export function shareSearch(list: ShareList, pseudo?: string | null): string {
  const params = new URLSearchParams();
  if (list.missing.length) params.set('m', compactCodes(list.missing.map((s) => s.number)).join(','));
  if (list.dupes.length) params.set('d', encodeDupes(list.dupes));
  const p = pseudo?.trim();
  if (p) params.set('p', p.slice(0, 40));
  // URLSearchParams encode les virgules ; elles restent lisibles sans risque dans un lien.
  return params.toString().replace(/%2C/g, ',');
}

export const sharePath = (list: ShareList, pseudo?: string | null) =>
  `/partage/${encodeURIComponent(list.editionId)}?${shareSearch(list, pseudo)}`;

export interface ReceivedList extends ShareList {
  pseudo: string | null;
}

/** Relit une liste reçue par lien. Les codes inconnus de l'album sont ignorés. */
export function parseShareSearch(editionId: string, search: URLSearchParams): ReceivedList | null {
  if (!EDITIONS.some((e) => e.id === editionId)) return null;
  const byCode = new Map((STICKERS_BY_EDITION[editionId] ?? []).map((s) => [String(s.number), s]));
  const tokens = (v: string | null) => (v ? v.split(',').map((t) => t.trim()).filter(Boolean) : []);

  let budget = MAX_CODES;
  const seen = new Set<string>();
  const missing: Sticker[] = [];
  for (const t of tokens(search.get('m'))) {
    for (const code of expandToken(t)) {
      if (--budget < 0) break;
      const s = byCode.get(code);
      if (s && !seen.has(code)) { seen.add(code); missing.push(s); }
    }
  }

  const dupes: DupeItem[] = [];
  const seenDupes = new Set<string>();
  for (const t of tokens(search.get('d'))) {
    const [codePart, countPart] = t.split('*');
    const count = countPart ? Math.min(99, Math.max(1, Math.floor(Number(countPart)) || 1)) : 1;
    for (const code of countPart ? [codePart] : expandToken(codePart)) {
      if (--budget < 0) break;
      const s = byCode.get(code);
      if (s && !seenDupes.has(code)) { seenDupes.add(code); dupes.push({ sticker: s, count }); }
    }
  }

  const pseudo = search.get('p')?.trim().slice(0, 40) || null;
  return { editionId, missing, dupes, pseudo };
}

// ─── Texte à copier ──────────────────────────────────────────────────────────

export function dupeTokens(dupes: DupeItem[]): string[] {
  return encodeDupes(dupes).split(',').filter(Boolean).map((t) => t.replace(/\*(\d+)/, ' (×$1)'));
}

/** Texte prêt à coller dans une messagerie. */
export function shareText(list: ShareList, url?: string): string {
  const edition = EDITIONS.find((e) => e.id === list.editionId);
  const lines = [`⚽ Panini ${edition ? albumName(edition.label, t) : list.editionId}`];
  lines.push('');
  lines.push(t('❌ Il me manque ({n}) :', { n: list.missing.length }));
  lines.push(list.missing.length ? compactCodes(list.missing.map((s) => s.number)).join(', ') : t('rien, album complet !'));
  lines.push('');
  const totalDupes = list.dupes.reduce((n, d) => n + d.count, 0);
  lines.push(t('🔁 Mes doubles ({n} sticker) :|🔁 Mes doubles ({n} stickers) :', { n: totalDupes }));
  lines.push(list.dupes.length ? dupeTokens(list.dupes).join(', ') : t("aucun pour l'instant"));
  if (url) {
    lines.push('');
    lines.push(`👉 ${url}`);
  }
  return lines.join('\n');
}

/** Ce que deux collectionneurs peuvent s'échanger sur un album. */
export function matchLists(mine: ShareList, theirs: ShareList) {
  const theirMissing = new Set(theirs.missing.map((s) => String(s.number)));
  const myMissing = new Set(mine.missing.map((s) => String(s.number)));
  return {
    /** Mes doubles qui lui manquent */
    iCanGive: mine.dupes.filter((d) => theirMissing.has(String(d.sticker.number))).map((d) => d.sticker),
    /** Ses doubles qui me manquent */
    theyCanGive: theirs.dupes.filter((d) => myMissing.has(String(d.sticker.number))).map((d) => d.sticker),
  };
}
