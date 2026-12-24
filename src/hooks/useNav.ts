import { useCallback } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import type { StickerNumber } from '../types';

/** Chemins de l'application (une seule source de vérité pour les URLs). */
export const paths = {
  home: () => '/',
  album: (editionId: string, sticker?: StickerNumber | null) =>
    `/album/${encodeURIComponent(editionId)}${sticker != null ? `?s=${encodeURIComponent(String(sticker))}` : ''}`,
  player: (playerKey: string) => `/joueur/${encodeURIComponent(playerKey)}`,
  collection: () => '/collection',
  profile: (username: string) => `/u/${encodeURIComponent(username)}`,
  about: () => '/a-propos',
  quests: () => '/quetes',
  quest: (id: string) => `/quetes/${encodeURIComponent(id)}`,
  lineup: () => '/onze',
  share: (editionId: string) => `/partage/${encodeURIComponent(editionId)}`,
  albumStats: (editionId: string) => `/collection/${encodeURIComponent(editionId)}`,
  trade: (code?: string | null) => `/echanges${code ? `?code=${encodeURIComponent(code)}` : ''}`,
};

/** Navigation de l'app : remplace l'ancien état de vue du store par l'URL. */
export function useNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const [search, setSearch] = useSearchParams();

  const selectSticker = useCallback(
    (n: StickerNumber | null) => {
      const next = new URLSearchParams(search);
      if (n == null) next.delete('s');
      else next.set('s', String(n));
      setSearch(next, { replace: true });
    },
    [search, setSearch],
  );

  const goBack = useCallback(() => {
    // location.key === 'default' : première page de la session (lien direct)
    if (location.key !== 'default') navigate(-1);
    else navigate(paths.home());
  }, [location.key, navigate]);

  return {
    editionId: params.editionId ?? null,
    playerKey: params.playerKey ?? null,
    username: params.username ?? null,
    selectedSticker: search.get('s'),
    goHome: () => navigate(paths.home()),
    goAlbum: (editionId: string, sticker?: StickerNumber | null) => navigate(paths.album(editionId, sticker)),
    goPlayer: (playerKey: string) => navigate(paths.player(playerKey)),
    goAlbumStats: (editionId: string) => navigate(paths.albumStats(editionId)),
    goTrade: (code?: string | null) => navigate(paths.trade(code)),
    goShare: (editionId: string) => navigate(paths.share(editionId)),
    goBack,
    selectSticker,
  };
}
