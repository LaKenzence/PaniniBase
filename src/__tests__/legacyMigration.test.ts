import { describe, it, expect, vi, beforeEach } from 'vitest';

// Supabase simulé : une collection et une annonce d'échange aux anciens numéros.
let rows: Array<{ edition_id: string; sticker_number: string; owned: boolean; duplicates: number }> = [];
const calls: string[] = [];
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

const { useAuthStore, migrateRemoteIfNeeded } = await import('../store');

beforeEach(() => {
  rows = [
    { edition_id: '18', sticker_number: '10', owned: true, duplicates: 1 },
    { edition_id: '18', sticker_number: '999', owned: true, duplicates: 0 },
    { edition_id: '26', sticker_number: 'FRA10', owned: true, duplicates: 0 },
  ];
  calls.length = 0;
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
