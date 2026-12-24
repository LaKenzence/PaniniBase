import { EDITIONS } from '../data/stickers';
import { compactCodes, dupeTokens, type ShareList } from './share';
import { t, albumName } from '../i18n';

// Couleurs de la charte (index.css) : le canvas ne lit pas les variables CSS.
const C = {
  bg: '#070C18',
  card: '#0D1526',
  gold: '#C9A227',
  red: '#E74C3C',
  text: '#F0F4FF',
  muted: '#8A9BBF',
};

const W = 1080;
const PAD = 64;
const CHIP_H = 52;
const GAP = 12;
const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';

interface Section { title: string; color: string; tokens: string[]; empty: string }

/** Place les jetons en lignes et renvoie leur position (x, y relatifs à la section). */
function layout(ctx: CanvasRenderingContext2D, tokens: string[]) {
  ctx.font = `700 26px ${FONT}`;
  const maxX = W - PAD;
  let x = PAD;
  let y = 0;
  const placed = tokens.map((t) => {
    const w = Math.ceil(ctx.measureText(t).width) + 32;
    if (x + w > maxX && x > PAD) { x = PAD; y += CHIP_H + GAP; }
    const p = { t, x, y, w };
    x += w + GAP;
    return p;
  });
  return { placed, height: tokens.length ? y + CHIP_H : CHIP_H };
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Dessine la liste en image PNG (format portrait, lisible sur téléphone). */
export async function renderShareImage(list: ShareList, pseudo?: string | null): Promise<Blob> {
  const edition = EDITIONS.find((e) => e.id === list.editionId);
  const totalDupes = list.dupes.reduce((n, d) => n + d.count, 0);
  const sections: Section[] = [
    { title: t('Il me manque · {n}', { n: list.missing.length }), color: C.red, tokens: compactCodes(list.missing.map((s) => s.number)), empty: t('Album complet !') },
    { title: t('Mes doubles · {n}', { n: totalDupes }), color: C.gold, tokens: dupeTokens(list.dupes), empty: t('Aucun double.') },
  ];

  if (document.fonts?.ready) await document.fonts.ready;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponible');

  const layouts = sections.map((s) => layout(ctx, s.tokens.length ? s.tokens : [s.empty]));
  const HEADER = 250;
  const SECTION_TITLE = 70;
  const FOOTER = 110;
  const height = HEADER + layouts.reduce((h, l) => h + SECTION_TITLE + l.height + 56, 0) + FOOTER;
  canvas.width = W;
  canvas.height = height;

  // Fond
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, height);
  const grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, 'rgba(201,162,39,0)');
  grad.addColorStop(0.5, C.gold);
  grad.addColorStop(1, 'rgba(201,162,39,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, 6);

  // En-tête
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = C.text;
  ctx.font = `800 40px ${FONT}`;
  ctx.fillText('Panini', PAD, 100);
  const pw = ctx.measureText('Panini').width;
  ctx.fillStyle = C.gold;
  ctx.fillText('Base', PAD + pw, 100);

  ctx.fillStyle = C.text;
  ctx.font = `800 56px ${FONT}`;
  ctx.fillText(edition ? albumName(edition.label, t) : `Album ${list.editionId}`, PAD, 176);
  if (pseudo) {
    ctx.fillStyle = C.muted;
    ctx.font = `500 28px ${FONT}`;
    ctx.fillText(t('La liste de {pseudo}', { pseudo }), PAD, 222);
  }

  // Sections
  let y = HEADER;
  sections.forEach((s, i) => {
    ctx.fillStyle = s.color;
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText(s.title.toUpperCase(), PAD, y + 40);
    y += SECTION_TITLE;
    const empty = s.tokens.length === 0;
    ctx.font = `700 26px ${FONT}`;
    ctx.textBaseline = 'middle';
    for (const p of layouts[i].placed) {
      roundRect(ctx, p.x, y + p.y, p.w, CHIP_H, 14);
      ctx.fillStyle = empty ? C.card : `${s.color}22`;
      ctx.fill();
      ctx.strokeStyle = empty ? 'rgba(255,255,255,0.1)' : `${s.color}66`;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = empty ? C.muted : C.text;
      ctx.fillText(p.t, p.x + 16, y + p.y + CHIP_H / 2 + 1);
    }
    ctx.textBaseline = 'alphabetic';
    y += layouts[i].height + 56;
  });

  // Pied
  ctx.fillStyle = C.muted;
  ctx.font = `500 24px ${FONT}`;
  ctx.fillText(t('Partagé depuis PaniniBase · {host}', { host: window.location.host }), PAD, height - 52);

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Image impossible'))), 'image/png'),
  );
}
