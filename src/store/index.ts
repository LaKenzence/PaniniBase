import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase } from '../lib/supabase';
import { collectionKey, parseCollectionExport, toRow } from '../lib/collection';
import { COLLECTION_VERSION, migrateLegacyCollection, migrateLegacyKeys, migrateLegacyTradeEntries } from '../lib/legacyNumbers';
import type { CollectionMap, CollectionEntry, AlbumFilter, StickerNumber } from '../types';
import type { User } from '@supabase/supabase-js';
import { t, N_ } from '../i18n';

// ─── helpers ─────────────────────────────────────────────────────────────────
const key = collectionKey;

const reportSyncError = (context: string, error: { message: string } | null) => {
  if (!error) return;
  console.error(`[sync] ${context}:`, error.message);
  useCollectionStore.setState({ syncError: `${t(context)} : ${error.message}` });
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
  /** Supprime définitivement le compte et toutes ses données (RPC delete_my_account, migration 004) */
  deleteAccount: () => Promise<string | null>;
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
      // Compte neuf : déjà aux numéros officiels, rien à convertir
      options: { data: { username, collection_version: COLLECTION_VERSION } },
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

  deleteAccount: async () => {
    const { error } = await supabase.rpc('delete_my_account');
    if (error) return error.message;
    // Plus rien à envoyer pour ce compte (sinon signOut mettrait ses modifications de côté)
    useCollectionStore.setState({ pendingSync: {} });
    // Le compte n'existe plus : la déconnexion côté serveur peut échouer, on nettoie quand même
    await useAuthStore.getState().signOut().catch(() => undefined);
    return null;
  },

  signOut: async () => {
    // Dernier essai d'envoi (sans bloquer la déconnexion si le réseau traîne),
    // puis ce qui reste est mis de côté pour la prochaine connexion de ce compte.
    await Promise.race([
      useCollectionStore.getState().flushPending().catch(() => undefined),
      new Promise((resolve) => setTimeout(resolve, SIGN_OUT_FLUSH_MS)),
    ]);
    parkPending(currentUserId());
    await supabase.auth.signOut();
    // La collection locale appartient au compte déconnecté : on la vide
    // pour qu'elle ne soit pas fusionnée dans le compte suivant.
    useCollectionStore.setState({ collection: {}, syncError: null, pendingSync: {}, ownerId: null });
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
  /** Compte auquel appartient la collection locale ; null = saisie sans compte */
  ownerId: string | null;
  /** Modifications non envoyées d'un compte déconnecté, rendues à sa prochaine connexion */
  parked: Record<string, CollectionMap>;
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

const SIGN_OUT_FLUSH_MS = 3000;

const upsertEntries = async (entries: CollectionEntry[]) => {
  if (entries.length === 0) return;
  const userId = currentUserId();
  const keys = entries.map((e) => key(e.stickerEditionId, e.stickerNumber));
  if (!userId) {
    // Session expirée : la collection affichée est toujours celle d'un compte, on garde
    // la modification pour sa reconnexion. Sans compte, la fusion a lieu à la connexion.
    if (useCollectionStore.getState().ownerId) markPending(keys);
    return;
  }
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
    reportSyncError(N_('Sauvegarde'), error);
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

/** Met de côté les modifications non envoyées de `userId` et vide la file d'attente. */
const parkPending = (userId: string | null) =>
  useCollectionStore.setState((s) => {
    const waiting = Object.keys(s.pendingSync).filter((k) => s.collection[k]);
    if (!userId || waiting.length === 0) return { pendingSync: {} };
    const mine = { ...s.parked[userId] };
    for (const k of waiting) mine[k] = s.collection[k];
    return { pendingSync: {}, parked: { ...s.parked, [userId]: mine } };
  });

type CollectionRow = { edition_id: string; sticker_number: string; owned: boolean; duplicates: number };

// Supabase renvoie 1000 lignes au plus par requête : avec les albums complets,
// une collection peut dépasser cette limite, on la lit donc page par page.
const PAGE_SIZE = 1000;

const fetchAllRows = async (userId: string) => {
  const rows: CollectionRow[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from('collection')
      .select('edition_id, sticker_number, owned, duplicates')
      .eq('user_id', userId)
      .order('edition_id')
      .order('sticker_number')
      .range(rows.length, rows.length + PAGE_SIZE - 1);
    if (error || !data) return { data: null, error };
    rows.push(...data);
    if (data.length < PAGE_SIZE) return { data: rows, error: null };
  }
};

const rowsToMap = (rows: CollectionRow[]): CollectionMap => {
  const map: CollectionMap = {};
  for (const row of rows) {
    map[key(row.edition_id, row.sticker_number)] = {
      stickerEditionId: row.edition_id,
      stickerNumber: row.sticker_number,
      owned: row.owned,
      duplicates: row.duplicates,
    };
  }
  return map;
};

const remoteVersion = () => {
  const v = useAuthStore.getState().user?.user_metadata?.collection_version;
  return typeof v === 'number' ? v : 0;
};

/**
 * Passage aux checklists officielles (1970–2022) : convertit une seule fois la collection
 * et l'annonce d'échange enregistrées avec les anciens numéros, puis le note dans
 * user_metadata.collection_version. Les nouvelles lignes sont écrites avant de
 * supprimer les anciennes, pour ne rien perdre si la connexion coupe.
 */
export const migrateRemoteIfNeeded = async (userId: string): Promise<boolean> => {
  if (remoteVersion() >= COLLECTION_VERSION) return true;
  const { data, error } = await fetchAllRows(userId);
  if (error || !data) {
    reportSyncError(N_('Conversion des numéros'), error);
    return false;
  }
  const old = rowsToMap(data);
  const { map, changed } = migrateLegacyCollection(old);
  if (changed) {
    const { error: upErr } = await supabase
      .from('collection')
      .upsert(Object.values(map).map((e) => toRow(userId, e)), { onConflict: 'user_id,edition_id,sticker_number' });
    if (upErr) {
      reportSyncError(N_('Conversion des numéros'), upErr);
      return false;
    }
    const staleByEdition: Record<string, string[]> = {};
    for (const e of Object.values(old)) {
      if (map[key(e.stickerEditionId, e.stickerNumber)]) continue;
      (staleByEdition[e.stickerEditionId] ??= []).push(String(e.stickerNumber));
    }
    for (const [editionId, numbers] of Object.entries(staleByEdition)) {
      const { error: delErr } = await supabase
        .from('collection')
        .delete()
        .eq('user_id', userId)
        .eq('edition_id', editionId)
        .in('sticker_number', numbers);
      if (delErr) {
        reportSyncError(N_('Conversion des numéros'), delErr);
        return false;
      }
    }
  }
  const { data: trade } = await supabase.from('trades').select('have_stickers, want_stickers').eq('user_id', userId).maybeSingle();
  if (trade) {
    const { error: tErr } = await supabase
      .from('trades')
      .update({
        have_stickers: migrateLegacyTradeEntries(trade.have_stickers ?? []),
        want_stickers: migrateLegacyTradeEntries(trade.want_stickers ?? []),
      })
      .eq('user_id', userId);
    if (tErr) {
      reportSyncError(N_('Conversion des échanges'), tErr);
      return false;
    }
  }
  const { error: metaErr } = await supabase.auth.updateUser({ data: { collection_version: COLLECTION_VERSION } });
  if (metaErr) console.error('[sync] version', metaErr.message);
  return true;
};

/** Remplace toute la collection distante par `map`. */
const replaceRemote = async (map: CollectionMap) => {
  const userId = currentUserId();
  if (!userId) return;
  const { error } = await supabase.from('collection').delete().eq('user_id', userId);
  if (error) return reportSyncError(N_('Suppression'), error);
  await upsertEntries(Object.values(map));
};

export const useCollectionStore = create<CollectionState>()(
  persist(
    (set, get) => ({
      collection: {},
      syncing: false,
      syncError: null,
      pendingSync: {},
      ownerId: null,
      parked: {},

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
        // La collection locale est celle d'un autre compte (session expirée) : on ne la mélange pas
        const { ownerId } = get();
        if (ownerId && ownerId !== userId) {
          parkPending(ownerId);
          set({ collection: {}, ownerId: null });
        }
        // Convertit d'abord les anciens numéros, puis envoie ce qui a été modifié hors ligne
        if (!(await migrateRemoteIfNeeded(userId))) {
          set({ syncing: false });
          return;
        }
        await get().flushPending();
        const { data, error } = await fetchAllRows(userId);
        if (error || !data) {
          set({ syncing: false });
          return reportSyncError(N_('Chargement'), error);
        }
        // Déconnexion ou changement de compte pendant le chargement
        if (currentUserId() !== userId) {
          set({ syncing: false });
          return;
        }
        const collection = rowsToMap(data);
        const local = get();
        const toSend: Record<string, true> = {};
        // Modifications laissées en attente à la dernière déconnexion
        for (const [k, entry] of Object.entries(local.parked[userId] ?? {})) {
          collection[k] = entry;
          toSend[k] = true;
        }
        // Stickers cochés sans compte : ajoutés à la collection du compte, sans rien lui retirer
        if (local.ownerId !== userId) {
          for (const [k, entry] of Object.entries(local.collection)) {
            const known = collection[k];
            if (!entry.owned || (known?.owned && known.duplicates >= entry.duplicates)) continue;
            collection[k] = entry;
            toSend[k] = true;
          }
        }
        // Ce qui n'a pas encore pu être envoyé reste prioritaire sur la version distante :
        // sinon une sauvegarde refusée (migration SQL absente, réseau coupé) serait perdue.
        for (const k of Object.keys(local.pendingSync)) if (local.collection[k]) collection[k] = local.collection[k];
        const parked = { ...local.parked };
        delete parked[userId];
        // Tout passe par la file d'attente : si l'envoi échoue, il sera retenté
        set({ collection, parked, ownerId: userId, pendingSync: { ...local.pendingSync, ...toSend }, syncing: false });
        await upsertEntries(Object.keys(toSend).map((k) => collection[k]));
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

      exportCollection: () => JSON.stringify({ version: COLLECTION_VERSION, collection: get().collection }, null, 2),

      importCollection: (json) => {
        const result = parseCollectionExport(json);
        if (!result) return false;
        // Export fait avant les checklists officielles : anciens numéros à convertir
        const parsed = result.version < 1 ? migrateLegacyCollection(result.map).map : result.map;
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
      partialize: (s) => ({ collection: s.collection, pendingSync: s.pendingSync, ownerId: s.ownerId, parked: s.parked }),
      // v0 → v1 : numéros officiels Panini pour 1970–2022 (voir lib/legacyNumbers)
      version: COLLECTION_VERSION,
      migrate: (persisted, version) => {
        const state = (persisted ?? {}) as { collection?: CollectionMap; pendingSync?: Record<string, true> };
        if (version < 1 && state.collection) state.collection = migrateLegacyCollection(state.collection).map;
        if (version < 1 && state.pendingSync) state.pendingSync = migrateLegacyKeys(state.pendingSync);
        return state as CollectionState;
      },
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
