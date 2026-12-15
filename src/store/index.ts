import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase } from '../lib/supabase';
import { collectionKey, parseCollectionJson, toRow } from '../lib/collection';
import type { CollectionMap, CollectionEntry, AlbumFilter, StickerNumber } from '../types';
import type { User } from '@supabase/supabase-js';

// ─── helpers ─────────────────────────────────────────────────────────────────
const key = collectionKey;

const reportSyncError = (context: string, error: { message: string } | null) => {
  if (!error) return;
  console.error(`[sync] ${context}:`, error.message);
  useCollectionStore.setState({ syncError: `${context} : ${error.message}` });
};

// ─── Auth Store ───────────────────────────────────────────────────────────────
interface AuthState {
  user: User | null;
  loading: boolean;
  init: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<string | null>;
  signUpEmail: (email: string, password: string, username: string) => Promise<string | null>;
  signInGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  /** Envoie l'email de réinitialisation du mot de passe */
  resetPassword: (email: string) => Promise<string | null>;
  /** true quand l'utilisateur arrive via le lien de réinitialisation */
  recovery: boolean;
  updatePassword: (password: string) => Promise<string | null>;
}

// Abonnement unique à onAuthStateChange (évite les doublons en StrictMode / HMR)
let authSubscription: { unsubscribe: () => void } | null = null;

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: true,
  recovery: false,

  init: async () => {
    if (authSubscription) return;
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      const prevId = useAuthStore.getState().user?.id;
      set({ user: session?.user ?? null, loading: false });
      if (event === 'PASSWORD_RECOVERY') set({ recovery: true });
      // Ne recharge la collection qu'au changement d'utilisateur (pas sur TOKEN_REFRESHED)
      if (session?.user && session.user.id !== prevId && event !== 'TOKEN_REFRESHED') {
        useCollectionStore.getState().loadFromSupabase(session.user.id);
      }
    });
    authSubscription = sub.subscription;
    const { data: { session } } = await supabase.auth.getSession();
    set({ user: session?.user ?? null, loading: false });
  },

  signInEmail: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error?.message ?? null;
  },

  signUpEmail: async (email, password, username) => {
    // Le pseudo est stocké dans les metadata : le trigger SQL handle_new_user
    // crée la ligne `profiles` côté serveur (pas de session avant confirmation email).
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { username } },
    });
    if (error) return error.message;
    if (data.session && data.user) {
      const { error: pErr } = await supabase.from('profiles').upsert({ id: data.user.id, username });
      if (pErr) console.error('[profiles]', pErr.message);
    }
    return null;
  },

  signInGoogle: async () => {
    await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } });
  },

  resetPassword: async (email) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
    return error?.message ?? null;
  },

  updatePassword: async (password) => {
    const { error } = await supabase.auth.updateUser({ password });
    if (!error) set({ recovery: false });
    return error?.message ?? null;
  },

  signOut: async () => {
    await supabase.auth.signOut();
    // La collection locale appartient au compte déconnecté : on la vide
    // pour qu'elle ne soit pas fusionnée dans le compte suivant.
    useCollectionStore.setState({ collection: {}, syncError: null, pendingSync: {} });
    useTradesStore.setState({ myTrade: null, shareToken: null });
    set({ user: null, loading: false });
  },
}));

// ─── Collection Store ─────────────────────────────────────────────────────────
interface CollectionState {
  collection: CollectionMap;
  syncing: boolean;
  syncError: string | null;
  /** Clés modifiées localement mais pas encore envoyées à Supabase */
  pendingSync: Record<string, true>;
  /** Renvoie les modifications en attente (au retour du réseau, au login) */
  flushPending: () => Promise<void>;
  loadFromSupabase: (userId: string) => Promise<void>;
  setOwned: (editionId: string, number: StickerNumber, owned: boolean) => void;
  setManyOwned: (editionId: string, numbers: StickerNumber[], owned: boolean) => void;
  setDuplicates: (editionId: string, number: StickerNumber, delta: number) => void;
  isOwned: (editionId: string, number: StickerNumber) => boolean;
  getDuplicates: (editionId: string, number: StickerNumber) => number;
  exportCollection: () => string;
  importCollection: (json: string) => boolean;
  clearCollection: () => Promise<void>;
  dismissSyncError: () => void;
}

const currentUserId = () => useAuthStore.getState().user?.id ?? null;

const upsertEntries = async (entries: CollectionEntry[]) => {
  const userId = currentUserId();
  if (!userId || entries.length === 0) return;
  const keys = entries.map((e) => key(e.stickerEditionId, e.stickerNumber));
  // Hors ligne : on met en file d'attente sans tenter la requête
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    markPending(keys);
    return;
  }
  const { error } = await supabase
    .from('collection')
    .upsert(entries.map((e) => toRow(userId, e)), { onConflict: 'user_id,edition_id,sticker_number' });
  if (error) {
    markPending(keys);
    reportSyncError('Sauvegarde', error);
  } else {
    clearPending(keys);
  }
};

// File d'attente des modifications non envoyées (persistée avec la collection)
const markPending = (keys: string[]) =>
  useCollectionStore.setState((s) => {
    const pending = { ...s.pendingSync };
    for (const k of keys) pending[k] = true;
    return { pendingSync: pending };
  });
const clearPending = (keys: string[]) =>
  useCollectionStore.setState((s) => {
    if (keys.every((k) => !s.pendingSync[k])) return s;
    const pending = { ...s.pendingSync };
    for (const k of keys) delete pending[k];
    return { pendingSync: pending };
  });

/** Remplace toute la collection distante par `map`. */
const replaceRemote = async (map: CollectionMap) => {
  const userId = currentUserId();
  if (!userId) return;
  const { error } = await supabase.from('collection').delete().eq('user_id', userId);
  if (error) return reportSyncError('Suppression', error);
  await upsertEntries(Object.values(map));
};

export const useCollectionStore = create<CollectionState>()(
  persist(
    (set, get) => ({
      collection: {},
      syncing: false,
      syncError: null,
      pendingSync: {},

      flushPending: async () => {
        const { pendingSync, collection } = get();
        const keys = Object.keys(pendingSync);
        if (keys.length === 0 || !currentUserId()) return;
        const entries = keys.map((k) => collection[k]).filter((e): e is CollectionEntry => !!e);
        // Une clé sans entrée locale (collection effacée entre-temps) n'a plus rien à envoyer
        clearPending(keys.filter((k) => !collection[k]));
        await upsertEntries(entries);
        if (Object.keys(get().pendingSync).length === 0) set({ syncError: null });
      },

      loadFromSupabase: async (userId: string) => {
        set({ syncing: true });
        // Envoie d'abord ce qui a été modifié hors ligne, pour ne pas l'écraser
        await get().flushPending();
        const { data, error } = await supabase
          .from('collection')
          .select('edition_id, sticker_number, owned, duplicates')
          .eq('user_id', userId);
        if (error || !data) {
          set({ syncing: false });
          return reportSyncError('Chargement', error);
        }
        // Premier login sur un compte vide : on envoie la collection locale
        // (saisie hors connexion) au lieu de l'écraser.
        const local = get().collection;
        if (data.length === 0 && Object.keys(local).length > 0) {
          await upsertEntries(Object.values(local));
          set({ syncing: false });
          return;
        }
        const map: CollectionMap = {};
        for (const row of data) {
          map[key(row.edition_id, row.sticker_number)] = {
            stickerEditionId: row.edition_id,
            stickerNumber: row.sticker_number,
            owned: row.owned,
            duplicates: row.duplicates,
          };
        }
        set({ collection: map, syncing: false });
      },

      setOwned: (editionId, number, owned) => get().setManyOwned(editionId, [number], owned),

      setManyOwned: (editionId, numbers, owned) => {
        const prev = get().collection;
        const next = { ...prev };
        const changed: CollectionEntry[] = [];
        for (const number of numbers) {
          const k = key(editionId, number);
          const entry: CollectionEntry = {
            stickerEditionId: editionId,
            stickerNumber: number,
            owned,
            duplicates: owned ? (prev[k]?.duplicates ?? 0) : 0,
          };
          next[k] = entry;
          changed.push(entry);
        }
        set({ collection: next });
        void upsertEntries(changed);
      },

      setDuplicates: (editionId, number, delta) => {
        const k = key(editionId, number);
        const current = get().collection[k];
        if (!current?.owned) return;
        const entry = { ...current, duplicates: Math.max(0, current.duplicates + delta) };
        set((s) => ({ collection: { ...s.collection, [k]: entry } }));
        void upsertEntries([entry]);
      },

      isOwned: (editionId, number) => get().collection[key(editionId, number)]?.owned ?? false,
      getDuplicates: (editionId, number) => get().collection[key(editionId, number)]?.duplicates ?? 0,

      exportCollection: () => JSON.stringify(get().collection, null, 2),

      importCollection: (json) => {
        const parsed = parseCollectionJson(json);
        if (!parsed) return false;
        set({ collection: parsed });
        void replaceRemote(parsed);
        return true;
      },

      clearCollection: async () => {
        set({ collection: {} });
        await replaceRemote({});
      },

      dismissSyncError: () => set({ syncError: null }),
    }),
    {
      name: 'paninibase-collection-v2',
      partialize: (s) => ({ collection: s.collection, pendingSync: s.pendingSync }),
    }
  )
);

// ─── Trades Store ─────────────────────────────────────────────────────────────
export interface TradeEntry { editionId: string; number: StickerNumber; }
interface TradesState {
  myTrade: { have: TradeEntry[]; want: TradeEntry[] } | null;
  shareToken: string | null;
  loading: boolean;
  loadMyTrade: () => Promise<void>;
  saveTrade: (have: TradeEntry[], want: TradeEntry[]) => Promise<boolean>;
  fetchTradeByToken: (token: string) => Promise<{ have: TradeEntry[]; want: TradeEntry[]; username?: string } | null>;
}

export const useTradesStore = create<TradesState>((set) => ({
  myTrade: null,
  shareToken: null,
  loading: false,

  loadMyTrade: async () => {
    const user = useAuthStore.getState().user;
    if (!user) return;
    const { data } = await supabase.from('trades').select('*').eq('user_id', user.id).maybeSingle();
    if (data) {
      set({ myTrade: { have: data.have_stickers, want: data.want_stickers }, shareToken: data.share_token });
    }
  },

  saveTrade: async (have, want) => {
    const user = useAuthStore.getState().user;
    if (!user) return false;
    set({ loading: true });
    const { data, error } = await supabase.from('trades').upsert(
      { user_id: user.id, have_stickers: have, want_stickers: want },
      { onConflict: 'user_id' }
    ).select().single();
    set({ loading: false });
    if (error) {
      console.error('[trades]', error.message);
      return false;
    }
    if (data) set({ myTrade: { have, want }, shareToken: data.share_token });
    return true;
  },

  fetchTradeByToken: async (token) => {
    // RPC security definer : ne renvoie que l'annonce du token demandé,
    // sans ouvrir la lecture de toute la table `trades` (voir migration 001).
    const { data, error } = await supabase.rpc('get_trade_by_token', { token: token.trim() });
    if (error) {
      console.error('[trades]', error.message);
      return null;
    }
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) return null;
    return {
      have: row.have_stickers ?? [],
      want: row.want_stickers ?? [],
      username: row.username ?? undefined,
    };
  },
}));

// ─── UI Store ─────────────────────────────────────────────────────────────────
// La navigation (album, joueur, sticker sélectionné) vit dans l'URL : voir hooks/useNav.
// Ce store ne garde que les filtres de l'album, conservés entre deux visites.

interface UIState {
  albumFilter: AlbumFilter;
  albumSearch: string;
  albumTeamFilter: string | null;
  setAlbumFilter: (f: AlbumFilter) => void;
  setAlbumSearch: (q: string) => void;
  setAlbumTeamFilter: (team: string | null) => void;
  resetAlbumFilters: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  albumFilter: 'all',
  albumSearch: '',
  albumTeamFilter: null,
  setAlbumFilter: (f) => set({ albumFilter: f }),
  setAlbumSearch: (q) => set({ albumSearch: q }),
  setAlbumTeamFilter: (team) => set({ albumTeamFilter: team }),
  resetAlbumFilters: () => set({ albumFilter: 'all', albumSearch: '', albumTeamFilter: null }),
}));

// Retour du réseau : on renvoie la file d'attente
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => { void useCollectionStore.getState().flushPending(); });
}
