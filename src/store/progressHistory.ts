import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { useAuthStore, useCollectionStore } from './index';
import { recordSnapshot, snapshotOf, type ProgressSnapshot } from '../lib/stats';
import type { CollectionMap } from '../types';

// Historique de progression, une photo par jour, gardé sur l'appareil.
// La table Supabase `collection` n'a pas de dates : l'évolution démarre
// au premier passage sur l'app après cette mise à jour.

interface ProgressHistoryState {
  /** Historique par compte ('local' hors connexion) */
  byAccount: Record<string, ProgressSnapshot[]>;
  record: (collection: CollectionMap) => void;
}

const accountKey = () => useAuthStore.getState().user?.id ?? 'local';

export const useProgressHistory = create<ProgressHistoryState>()(
  persist(
    (set, get) => ({
      byAccount: {},
      record: (collection) => {
        // Collection vide = déconnexion ou chargement en cours : rien à retenir.
        if (Object.keys(collection).length === 0) return;
        const account = accountKey();
        const history = get().byAccount[account] ?? [];
        const next = recordSnapshot(history, snapshotOf(collection));
        if (next !== history) set((s) => ({ byAccount: { ...s.byAccount, [account]: next } }));
      },
    }),
    { name: 'paninibase-progress-history-v1', partialize: (s) => ({ byAccount: s.byAccount }) },
  ),
);

/** Historique du compte courant. */
export const useMyProgressHistory = () => {
  const userId = useAuthStore((s) => s.user?.id ?? 'local');
  return useProgressHistory((s) => s.byAccount[userId]) ?? EMPTY;
};
const EMPTY: ProgressSnapshot[] = [];

let started = false;
/** Branche l'enregistrement automatique sur les changements de collection (une seule fois). */
export function startProgressTracking() {
  if (started) return;
  started = true;
  useProgressHistory.getState().record(useCollectionStore.getState().collection);
  useCollectionStore.subscribe((s, prev) => {
    if (s.collection !== prev.collection) useProgressHistory.getState().record(s.collection);
  });
}
