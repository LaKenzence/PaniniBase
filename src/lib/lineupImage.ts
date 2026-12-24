import type { Sticker } from '../types';
import { t } from '../i18n';
import { LINES, stickerYear, teamStickers, type Formation, type Slot, type Team } from './lineup';
import { expandPhoto, findPhotoTuple, usePhotoStore } from './photos';

const W = 1080;
const H = 1350;
const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
const R = 62;

/** Charge une photo utilisable dans un canvas, ou null (hors ligne, trop lent, refusée). */
const loadImage = (url: string) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    const timer = setTimeout(() => resolve(null), 8000);
    const done = (v: HTMLImageElement | null) => { clearTimeout(timer); resolve(v); };
    img.crossOrigin = 'anonymous';
    img.onload = () => done(img);
    img.onerror = () => done(null);
    img.src = url;
  });

/** Raccourcit un texte qui dépasse la largeur donnée. */
export function fitText(measure: (s: string) => number, text: string, max: number): string {
  if (measure(text) <= max) return text;
  let s = text;
  while (s.length > 1 && measure(`${s}…`) > max) s = s.slice(0, -1);
  return `${s.trimEnd()}…`;
}

/** Nom complet s'il tient, sinon prénom en initiale : « R. Hattenberger ». */
export function fitName(measure: (s: string) => number, name: string, max: number): string {
  if (measure(name) <= max) return name;
  return fitText(measure, name.replace(/^(\p{L})[^\s.]*\s+/u, '$1. '), max);
}

/** Position verticale (0 en haut) des lignes : l'attaque en haut, le gardien en bas. */
const LINE_Y = { A: 330, M: 560, D: 800, G: 1035 } as const;

function drawPitch(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#070C18';
  ctx.fillRect(0, 0, W, H);
  const top = 200, bottom = 1200, left = 40, right = W - 40;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#14532d' : '#166534';
    ctx.fillRect(left, top + ((bottom - top) / 8) * i, right - left, (bottom - top) / 8 + 1);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(left + 16, top + 16, right - left - 32, bottom - top - 32);
  ctx.strokeRect(W / 2 - 220, bottom - 196, 440, 180);
  ctx.beginPath();
  ctx.arc(W / 2, top + 16, 130, 0, Math.PI);
  ctx.stroke();
}

/** Dessine le onze en image PNG au format portrait. Les auteurs des photos sont crédités en bas. */
export async function renderLineupImage(formation: Formation, team: Team, pseudo?: string | null): Promise<Blob> {
  const maps = usePhotoStore.getState().maps;
  const photos = new Map<string, HTMLImageElement>();
  const credits: string[] = [];
  await Promise.all(teamStickers(team).map(async (s: Sticker) => {
    const tuple = findPhotoTuple(maps, s);
    const photo = tuple && expandPhoto(tuple);
    const url = s.imageUrl ?? photo?.url;
    const img = url ? await loadImage(url) : null;
    if (!img) return;
    photos.set(s.id, img);
    if (!s.imageUrl && photo) credits.push(`${s.player!.name} : ${photo.author} (${photo.license})`);
  }));
  await document.fonts?.ready;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponible');
  const measure = (s: string) => ctx.measureText(s).width;
  drawPitch(ctx);

  ctx.fillStyle = '#C9A227';
  ctx.font = `700 28px ${FONT}`;
  ctx.fillText(`PaniniBase · ${formation}`, 56, 78);
  ctx.fillStyle = '#F0F4FF';
  ctx.font = `800 58px ${FONT}`;
  ctx.fillText(fitText(measure, pseudo?.trim() ? t('Le onze de {pseudo}', { pseudo: pseudo.trim() }) : t('Mon onze de légende'), W - 112), 56, 150);

  const drawSlot = (slot: Slot, x: number, y: number, maxW: number) => {
    const s = slot.sticker;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.fillStyle = s ? '#0D1526' : 'rgba(7,12,24,0.35)';
    ctx.fill();
    const img = s && photos.get(s.id);
    if (img) {
      ctx.clip();
      // Cadrage « cover », calé en haut pour garder le visage
      const scale = Math.max((R * 2) / img.naturalWidth, (R * 2) / img.naturalHeight);
      const w = img.naturalWidth * scale;
      ctx.drawImage(img, x - w / 2, y - R, w, img.naturalHeight * scale);
    }
    ctx.restore();
    ctx.textAlign = 'center';
    if (s && !img) {
      ctx.font = `64px ${FONT}`;
      ctx.fillStyle = '#F0F4FF';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.player!.flag, x, y + 4);
      ctx.textBaseline = 'alphabetic';
    }
    ctx.beginPath();
    ctx.arc(x, y, R, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.strokeStyle = s ? '#C9A227' : 'rgba(255,255,255,0.4)';
    ctx.stroke();
    if (s) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `800 27px ${FONT}`;
      ctx.fillText(fitName(measure, s.player!.name, maxW), x, y + R + 36);
      ctx.fillStyle = '#E8C84A';
      ctx.font = `700 24px ${FONT}`;
      ctx.fillText(String(stickerYear(s)), x, y + R + 66);
    }
    ctx.textAlign = 'left';
  };
  for (const line of LINES) {
    const slots = team[line];
    const step = (W - 100) / slots.length;
    slots.forEach((slot, i) => drawSlot(slot, 50 + step * (i + 0.5), LINE_Y[line], step - 14));
  }

  ctx.fillStyle = '#8A9BBF';
  ctx.font = `600 24px ${FONT}`;
  ctx.fillText(t('Partagé depuis PaniniBase · {host}', { host: window.location.host }), 56, 1240);
  if (credits.length) {
    // Attribution exigée par les licences Creative Commons
    ctx.font = `400 14px ${FONT}`;
    const words = t('Photos (Wikimedia Commons, recadrées) : {credits}', { credits: credits.join(' · ') }).split(' ');
    let row = '';
    let y = 1268;
    for (const word of words) {
      if (row && measure(`${row} ${word}`) > W - 112) { ctx.fillText(row, 56, y); y += 18; row = word; }
      else row = row ? `${row} ${word}` : word;
    }
    ctx.fillText(row, 56, y);
  }

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Image impossible'))), 'image/png'),
  );
}
