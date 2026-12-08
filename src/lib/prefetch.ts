// Préchargement pour des ouvertures instantanées : le code de l'écran d'album et les données d'un album
// sont téléchargés (et préparés) avant le clic, au survol d'une tuile ou quand le navigateur est inactif.
import { loadEdition } from '../data/stickers';

const swallow = () => { /* hors ligne : on réessaiera à l'ouverture */ };

export const prefetchAlbumView = () => { import('../views/AlbumView').catch(swallow); };

export const prefetchAlbum = (editionId: string) => {
  prefetchAlbumView();
  loadEdition(editionId).catch(swallow);
};

/** Lance `fn` quand le navigateur n'a plus rien à faire (après l'affichage de la page). */
export const whenIdle = (fn: () => void) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: 3000 });
  else window.setTimeout(fn, 1500);
};
