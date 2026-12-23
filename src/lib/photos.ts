import { useEffect } from 'react';
import { create } from 'zustand';
import type { Sticker } from '../types';

/**
 * Photos libres de Wikimedia Commons (src/data/photos, reprises de la PR 1).
 * Chargées à la demande, un fichier par album + un fichier pour les joueurs connus :
 * le démarrage de l'appli n'en télécharge aucune.
 */

/** Photo telle que stockée : [chemin raccourci, auteur, licence]. */
export type PhotoTuple = [string, string, string];

export interface Photo {
  url: string;
  author: string;
  license: string;
  /** Lien vers le texte de la licence ('' si aucun : domaine public…) */
  licenseUrl: string;
  /** Page du fichier sur Commons */
  source: string;
}

const COMMONS = 'https://upload.wikimedia.org/wikipedia/commons/';

/** « t:a/ab/X.jpg/500px-X.jpg » (miniature) ou « u:a/ab/X.jpg » (original) → URL et page Commons. */
export function expandPhoto([path, author, license]: PhotoTuple): Photo {
  const thumb = path.startsWith('t:');
  const rest = path.slice(2);
  const parts = rest.split('/');
  const file = thumb ? parts[parts.length - 2] : parts[parts.length - 1];
  return {
    url: `${COMMONS}${thumb ? 'thumb/' : ''}${rest}`,
    author,
    license,
    licenseUrl: licenseUrl(license),
    source: `https://commons.wikimedia.org/wiki/File:${file}`,
  };
}

/** « CC BY-SA 3.0 de » → https://creativecommons.org/licenses/by-sa/3.0/de/ */
export function licenseUrl(license: string): string {
  const cc = license.match(/^CC (BY(?:-SA)?) (\d\.\d)(?: ([a-z]{2}))?$/);
  if (cc) return `https://creativecommons.org/licenses/${cc[1].toLowerCase()}/${cc[2]}/${cc[3] ? `${cc[3]}/` : ''}`;
  if (license === 'CC0') return 'https://creativecommons.org/publicdomain/zero/1.0/';
  if (/^GFDL/.test(license)) return 'https://www.gnu.org/licenses/fdl.html';
  return '';
}

type PhotoMap = Record<string, PhotoTuple>;
const FILES = import.meta.glob<PhotoMap>('../data/photos/*.ts', { import: 'default' });

interface PhotoState {
  /** Fichier chargé ('players' ou id d'album) → photos */
  maps: Record<string, PhotoMap>;
}

export const usePhotoStore = create<PhotoState>(() => ({ maps: {} }));

const requested = new Set<string>();

/** Charge (une fois) les photos d'un album et celles des joueurs connus. */
export function loadPhotos(editionId: string): void {
  for (const name of ['players', editionId]) {
    const file = FILES[`../data/photos/${name}.ts`];
    if (!file || requested.has(name)) continue;
    requested.add(name);
    file().then(
      (map) => usePhotoStore.setState((s) => ({ maps: { ...s.maps, [name]: map } })),
      () => requested.delete(name), // hors ligne : on réessaiera
    );
  }
}

/** Photo du sticker : clé joueur d'abord (même photo d'un album à l'autre), sinon photo de l'album. */
export function findPhotoTuple(maps: Record<string, PhotoMap>, sticker: Sticker): PhotoTuple | undefined {
  if (sticker.category === 'badge' || !sticker.player) return undefined;
  const key = sticker.player.playerKey;
  return (key ? maps.players?.[key] : undefined) ?? maps[sticker.editionId]?.[String(sticker.number)];
}

const cache = new Map<PhotoTuple, Photo>();
const expandCached = (t: PhotoTuple) => {
  let p = cache.get(t);
  if (!p) cache.set(t, (p = expandPhoto(t)));
  return p;
};

/** Photo d'un sticker (chargée à la demande), ou undefined. */
export function usePhoto(sticker: Sticker | null | undefined): Photo | undefined {
  const editionId = sticker?.editionId;
  useEffect(() => { if (editionId) loadPhotos(editionId); }, [editionId]);
  const tuple = usePhotoStore((s) => (sticker ? findPhotoTuple(s.maps, sticker) : undefined));
  return tuple ? expandCached(tuple) : undefined;
}

/** Adresses d'images qui n'ont pas pu être chargées (hors ligne, fichier supprimé…). */
export const useBrokenImages = create<{ urls: Record<string, true> }>(() => ({ urls: {} }));

/** À appeler dans onError d'une image : l'app passe à l'image suivante, sinon au drapeau. */
export const markImageBroken = (url: string) =>
  useBrokenImages.setState((s) => ({ urls: { ...s.urls, [url]: true } }));

// Au retour du réseau, on redonne une chance aux images
if (typeof window !== 'undefined') window.addEventListener('online', () => useBrokenImages.setState({ urls: {} }));

/** Première image qui n'a pas échoué : image propre au sticker (Supabase Storage), sinon photo libre. */
export const pickImage = (broken: Record<string, true>, ...urls: Array<string | undefined>): string | undefined =>
  urls.find((url) => url && !broken[url]);

/** Image à afficher pour un sticker, ou undefined (on montre alors son drapeau). */
export function useStickerImage(sticker: Sticker | null | undefined): string | undefined {
  const photo = usePhoto(sticker);
  const own = sticker?.imageUrl;
  return useBrokenImages((s) => pickImage(s.urls, own, photo?.url));
}
