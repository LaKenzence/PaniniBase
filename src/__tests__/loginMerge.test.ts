import { describe, it, expect, beforeEach, vi } from 'vitest';

type Row = { user_id: string; edition_id: string; sticker_number: string; owned: boolean; duplicates: number };
let remote: Row[] = [];
let down = false;
const upsert = vi.fn(async (rows: Row[]) => {
  if (down) return { error: { message: 'réseau coupé' } };
  for (const r of rows) {
    remote = remote.filter((x) => !(x.user_id === r.user_id && x.edition_id === r.edition_id && x.sticker_number === r.sticker_number));
    remote.push(r);
  }
  return { error: null };
});
vi.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({
      upsert,
      select: () => ({
        eq: (_c: string, id: string) => {
          const q = { order: () => q, range: async () => ({ data: remote.filter((r) => r.user_id === id), error: null }) };
          return q;
        },
      }),
    }),
    auth: { signOut: vi.fn().mockResolvedValue({ error: null }), onAuthStateChange: vi.fn(), getSession: vi.fn() },
  },
}));

const { useCollectionStore, useAuthStore } = await import('../store');
const store = () => useCollectionStore.getState();
const row = (user_id: string, sticker_number: string, duplicates = 0): Row => ({ user_id, edition_id: '26', sticker_number, owned: true, duplicates });
const setUser = (id: string | null) =>
  useAuthStore.setState({ user: id ? ({ id, user_metadata: { collection_version: 1 } } as never) : null });
const login = async (id: string) => { setUser(id); await store().loadFromSupabase(id); };
const remoteOwned = (id: string) => remote.filter((r) => r.user_id === id && r.owned).map((r) => r.sticker_number).sort();

beforeEach(() => {
  remote = [];
  down = false;
  setUser(null);
  useCollectionStore.setState({ collection: {}, pendingSync: {}, parked: {}, ownerId: null, syncError: null });
});

describe('aucune coche perdue à la connexion ou à la déconnexion', () => {
  it('ajoute les coches faites sans compte à un compte déjà rempli, en gardant le plus de doublons', async () => {
    remote = [row('a', 'FRA1', 3), row('a', 'FRA2')];
    store().setOwned('26', 'FRA1', true);
    store().setOwned('26', 'FRA10', true);
    store().setOwned('26', 'FRA2', true);
    store().setOwned('26', 'FRA2', false); // décoché sans compte : ne retire rien au compte
    await login('a');
    expect(remoteOwned('a')).toEqual(['FRA1', 'FRA10', 'FRA2']);
    expect(store().getDuplicates('26', 'FRA1')).toBe(3);
    expect(store().isOwned('26', 'FRA2')).toBe(true);
    expect(store().pendingSync).toEqual({});
  });

  it('au rechargement, un sticker retiré depuis un autre appareil ne revient pas', async () => {
    remote = [row('a', 'FRA1'), row('a', 'FRA2')];
    await login('a');
    remote = [row('a', 'FRA1')];
    await store().loadFromSupabase('a');
    expect(store().isOwned('26', 'FRA2')).toBe(false);
    expect(remoteOwned('a')).toEqual(['FRA1']);
  });

  it('garde les modifications non envoyées après une déconnexion, pour ce compte seulement', async () => {
    remote = [row('a', 'FRA1')];
    await login('a');
    down = true;
    store().setOwned('26', 'FRA10', true);
    store().setOwned('26', 'FRA1', false);
    await useAuthStore.getState().signOut();
    expect(store().collection).toEqual({});
    down = false;
    await login('b');
    expect(remoteOwned('b')).toEqual([]);
    await useAuthStore.getState().signOut();
    await login('a');
    expect(remoteOwned('a')).toEqual(['FRA10']);
    expect(store().parked).toEqual({});
  });

  it('session expirée : les coches attendent la reconnexion et ne passent pas à un autre compte', async () => {
    await login('a');
    setUser(null);
    store().setOwned('26', 'FRA10', true);
    await login('b');
    expect(store().collection).toEqual({});
    expect(remoteOwned('b')).toEqual([]);
    await login('a');
    expect(remoteOwned('a')).toEqual(['FRA10']);
  });

  it('un envoi raté à la connexion reste en attente', async () => {
    store().setOwned('26', 'FRA10', true);
    down = true;
    await login('a');
    expect(store().isOwned('26', 'FRA10')).toBe(true);
    expect(store().pendingSync).toEqual({ '26-FRA10': true });
  });
});
