import { EDITIONS, STICKERS_BY_EDITION } from '../data/stickers';
import type { CollectionMap } from '../types';
import { collectionKey } from './collection';
import { N_ } from '../i18n';

export interface Badge {
  id: string;
  icon: string;
  title: string;
  description: string;
  earned: boolean;
  /** Avancement vers le badge, s'il n'est pas encore gagné */
  progress?: { value: number; goal: number };
}

const step = (value: number, goal: number) => ({ earned: value >= goal, progress: value >= goal ? undefined : { value, goal } });

/**
 * Trophées gagnés, calculés à partir de la collection (rien n'est stocké en base).
 * Idée reprise de la PR 1, avec des trophées en plus maintenant que les albums sont complets.
 */
export function computeBadges(collection: CollectionMap, hasTradeAd: boolean): Badge[] {
  const owned = Object.values(collection).filter((e) => e.owned);
  const dupes = owned.reduce((sum, e) => sum + e.duplicates, 0);
  const albumsStarted = new Set(owned.map((e) => e.stickerEditionId));
  const decades = new Set([...albumsStarted].map((id) => Math.floor((EDITIONS.find((e) => e.id === id)?.year ?? 0) / 10)));

  let shiny = 0;
  let bestAlbumPct = 0;
  let teamsComplete = 0;
  for (const ed of EDITIONS) {
    if (!albumsStarted.has(ed.id)) continue;
    const stickers = STICKERS_BY_EDITION[ed.id] ?? [];
    const teams = new Map<string, { total: number; owned: number }>();
    let ownedHere = 0;
    for (const s of stickers) {
      const has = collection[collectionKey(ed.id, s.number)]?.owned ?? false;
      if (has) { ownedHere++; if (s.isShiny) shiny++; }
      if (s.category === 'badge' || s.category === 'player' || s.category === 'shiny') {
        const t = teams.get(s.teamName ?? '') ?? { total: 0, owned: 0 };
        t.total++;
        if (has) t.owned++;
        teams.set(s.teamName ?? '', t);
      }
    }
    // Un album n'est « complet » que si toute sa checklist est connue
    if (stickers.length >= ed.totalStickers) bestAlbumPct = Math.max(bestAlbumPct, Math.floor((ownedHere / ed.totalStickers) * 100));
    for (const t of teams.values()) if (t.total >= 5 && t.owned === t.total) teamsComplete++;
  }

  return [
    { id: 'first', icon: '✨', title: N_('Premier sticker'), description: N_('Ajoute ton premier sticker'), ...step(owned.length, 1) },
    { id: 'collector', icon: '📚', title: N_('Collectionneur'), description: N_('Possède 50 stickers'), ...step(owned.length, 50) },
    { id: 'team', icon: '🛡️', title: N_('Équipe au complet'), description: N_('Complète l’écusson et tous les joueurs d’une équipe'), ...step(teamsComplete, 1) },
    { id: 'shiny', icon: '🌟', title: N_('Chasseur de brillants'), description: N_('Possède 5 stickers brillants'), ...step(shiny, 5) },
    { id: 'trader', icon: '🔄', title: N_('Échangeur'), description: N_('Crée une annonce d’échange ou accumule 10 doublons'), earned: hasTradeAd || dupes >= 10, progress: hasTradeAd || dupes >= 10 ? undefined : { value: dupes, goal: 10 } },
    { id: 'explorer', icon: '🧭', title: N_('Explorateur'), description: N_('Commence 5 albums différents'), ...step(albumsStarted.size, 5) },
    { id: 'time', icon: '⏳', title: N_('Voyageur du temps'), description: N_('Un sticker dans chaque décennie, des années 70 aux années 2020'), ...step(decades.size, 6) },
    { id: 'master', icon: '👑', title: N_('Maître Panini'), description: N_('Possède 500 stickers'), ...step(owned.length, 500) },
    { id: 'album', icon: '🏆', title: N_('Album complet'), description: N_('Termine un album à 100 %'), ...step(bestAlbumPct, 100) },
    { id: 'legend', icon: '💎', title: N_('Légende'), description: N_('Possède 2 000 stickers'), ...step(owned.length, 2000) },
  ];
}
