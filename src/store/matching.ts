import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { normalizeContact, parseMatches, type TradeMatch } from '../lib/tradeMatching';

/**
 * Mise en relation pour les échanges (migration 002).
 * L'utilisateur s'inscrit avec un contact facultatif ; la RPC `find_trade_matches`
 * croise ensuite les collections des inscrits côté serveur.
 */
interface MatchingState {
  /** Utilisateur pour lequel l'état a été chargé (évite d'afficher celui d'un autre compte) */
  userId: string | null;
  /** null tant que le statut n'est pas chargé */
  optedIn: boolean | null;
  contact: string;
  matches: TradeMatch[];
  loading: boolean;
  error: string | null;
  loadStatus: (userId: string) => Promise<void>;
  /** Inscription ou mise à jour du contact */
  saveOptIn: (contact: string) => Promise<boolean>;
  optOut: () => Promise<boolean>;
  findMatches: (editionId?: string | null) => Promise<void>;
}

const fail = (message: string) => {
  console.error('[matching]', message);
  return message;
};

export const useMatchingStore = create<MatchingState>((set, get) => ({
  userId: null,
  optedIn: null,
  contact: '',
  matches: [],
  loading: false,
  error: null,

  loadStatus: async (userId) => {
    if (get().userId !== userId) set({ userId, optedIn: null, contact: '', matches: [], error: null });
    const { data, error } = await supabase.from('trade_matching').select('contact').eq('user_id', userId).maybeSingle();
    if (get().userId !== userId) return;
    if (error) return set({ optedIn: false, error: fail(error.message) });
    set({ optedIn: !!data, contact: data?.contact ?? '' });
  },

  saveOptIn: async (contact) => {
    const userId = get().userId;
    if (!userId) return false;
    set({ loading: true, error: null });
    const value = normalizeContact(contact);
    const { error } = await supabase.from('trade_matching').upsert({ user_id: userId, contact: value }, { onConflict: 'user_id' });
    if (error) {
      set({ loading: false, error: fail(error.message) });
      return false;
    }
    set({ loading: false, optedIn: true, contact: value ?? '' });
    return true;
  },

  optOut: async () => {
    const userId = get().userId;
    if (!userId) return false;
    set({ loading: true, error: null });
    const { error } = await supabase.from('trade_matching').delete().eq('user_id', userId);
    if (error) {
      set({ loading: false, error: fail(error.message) });
      return false;
    }
    set({ loading: false, optedIn: false, matches: [] });
    return true;
  },

  findMatches: async (editionId) => {
    const userId = get().userId;
    set({ loading: true, error: null });
    const { data, error } = await supabase.rpc('find_trade_matches', { edition: editionId ?? null, max_results: 20 });
    if (get().userId !== userId) return;
    if (error) return set({ loading: false, matches: [], error: fail(error.message) });
    set({ loading: false, matches: parseMatches(data) });
  },
}));
