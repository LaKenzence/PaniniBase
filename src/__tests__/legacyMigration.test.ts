import { describe, it, expect, vi, beforeEach } from 'vitest';

// Supabase simulé : une collection et une annonce d'échange aux anciens numéros.
let rows: Array<{ edition_id: string; sticker_number: string; owned: boolean; duplicates: number }> = [];
const calls: string[] = [];
const ranges: Array<[number, number]> = [];
const upsert = vi.fn(async (r: typeof rows) => {
  calls.push('upsert');
  for (const x of r) {
    rows = rows.filter((y) => !(y.edition_id === x.edition_id && y.sticker_number === x.sticker_number));
    rows.push(x);
  }
  return { error: null };
});
const tradeUpdate = vi.fn(() => ({ eq: vi.fn().mockResolvedValue({ error: null }) }));
const updateUser = vi.fn().mockResolvedValue({ error: null });

const query = (table: string) => {
  const filters: Record<string, unknown> = {};
  const chain = {
    select: () => chain,
    eq: (col: string, v: unknown) => { filters[col] = v; return chain; },
    in: async (_col: string, values: string[]) => {
      calls.push('delete');
      rows = rows.filter((r) => !(r.edition_id === filters.edition_id && values.includes(r.sticker_number)));
      return { error: null };
    },
    maybeSingle: async () => ({ data: table === 'trades' ? { have_stickers: [{ editionId: '18', number: 10 }], want_stickers: [] } : null }),
    order: () => chain,
    range: async (from: number, to: number) => {
      ranges.push([from, to]);
      return { data: rows.slice(from, to + 1), error: null };
    },
    then: (resolve: (v: unknown) => void) => resolve({ data: [...rows], error: null }),
    upsert,
    delete: () => chain,
    update: tradeUpdate,
  };
  return chain;
};

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: (t: string) => query(t),
    auth: { updateUser, onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })), getSession: vi.fn() },
  },
}));

const { useAuthStore, useCollectionStore, migrateRemoteIfNeeded } = await import('../store');

beforeEach(() => {
  rows = [
    { edition_id: '18', sticker_number: '10', owned: true, duplicates: 1 },
    { edition_id: '18', sticker_number: '999', owned: true, duplicates: 0 },
    { edition_id: '26', sticker_number: 'FRA10', owned: true, duplicates: 0 },
  ];
  calls.length = 0;
  ranges.length = 0;
  useCollectionStore.setState({ collection: {}, pendingSync: {}, syncError: null });
  vi.clearAllMocks();
});

describe('conversion de la collection distante', () => {
  it('écrit les nouveaux numéros avant de supprimer les anciens, puis le note dans le compte', async () => {
    useAuthStore.setState({ user: { id: 'u1', user_metadata: {} } as never });
    expect(await migrateRemoteIfNeeded('u1')).toBe(true);
    expect(calls).toEqual(['upsert', 'delete']);
    expect(rows.map((r) => `${r.edition_id}-${r.sticker_number}`).sort()).toEqual(['18-209', '26-FRA10']);
    expect(tradeUpdate).toHaveBeenCalledWith({ have_stickers: [{ editionId: '18', number: 209 }], want_stickers: [] });
    expect(updateUser).toHaveBeenCalledWith({ data: { collection_version: 1 } });
  });

  it('ne refait rien sur un compte déjà converti', async () => {
    useAuthStore.setState({ user: { id: 'u1', user_metadata: { collection_version: 1 } } as never });
    expect(await migrateRemoteIfNeeded('u1')).toBe(true);
    expect(calls).toEqual([]);
    expect(updateUser).not.toHaveBeenCalled();
  });
});

describe('chargement de la collection distante', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: { id: 'u1', user_metadata: { collection_version: 1 } } as never });
  });

  it('lit toutes les pages au-delà de 1000 lignes', async () => {
    rows = Array.from({ length: 2300 }, (_, i) => ({ edition_id: '70', sticker_number: String(i + 1), owned: true, duplicates: 0 }));
    await useCollectionStore.getState().loadFromSupabase('u1');
    expect(Object.keys(useCollectionStore.getState().collection)).toHaveLength(2300);
    expect(ranges).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
  });

  it('garde les modifications locales que le serveur a refusées', async () => {
    upsert.mockResolvedValueOnce({ error: { message: 'invalid input syntax for type integer' } } as never);
    const entry = { stickerEditionId: '22', stickerNumber: 'FRA19', owned: true, duplicates: 1 };
    useCollectionStore.setState({ collection: { '22-FRA19': entry }, pendingSync: { '22-FRA19': true } });
    await useCollectionStore.getState().loadFromSupabase('u1');
    const s = useCollectionStore.getState();
    expect(s.collection['22-FRA19']).toEqual(entry);
    expect(s.collection['26-FRA10']?.owned).toBe(true);
    expect(s.pendingSync).toEqual({ '22-FRA19': true });
  });
});
