import { describe, it, expect, beforeEach, vi } from 'vitest';

const upsert = vi.fn();
vi.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({ upsert }),
    auth: { onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })), getSession: vi.fn() },
  },
}));

const { useCollectionStore, useAuthStore } = await import('../store');
const setOnline = (v: boolean) => Object.defineProperty(navigator, 'onLine', { value: v, configurable: true });
const flush = () => new Promise((r) => setTimeout(r, 0));

beforeEach(() => {
  upsert.mockReset().mockResolvedValue({ error: null });
  useCollectionStore.setState({ collection: {}, pendingSync: {}, syncError: null });
  useAuthStore.setState({ user: { id: 'u1' } as never });
  setOnline(true);
});

describe('file d\'attente hors ligne', () => {
  it('hors ligne : rien n\'est envoyé, la modification est mise en attente', async () => {
    setOnline(false);
    useCollectionStore.getState().setOwned('26', 'FRA10', true);
    await flush();
    expect(upsert).not.toHaveBeenCalled();
    expect(useCollectionStore.getState().pendingSync).toEqual({ '26-FRA10': true });
  });

  it('au retour du réseau, la file est renvoyée puis vidée', async () => {
    setOnline(false);
    useCollectionStore.getState().setOwned('26', 'FRA10', true);
    useCollectionStore.getState().setOwned('26', 'FRA11', true);
    await flush();
    setOnline(true);
    window.dispatchEvent(new Event('online'));
    await flush();
    expect(upsert).toHaveBeenCalledTimes(1);
    expect(upsert.mock.calls[0][0].map((r: { sticker_number: string }) => r.sticker_number).sort()).toEqual(['FRA10', 'FRA11']);
    expect(useCollectionStore.getState().pendingSync).toEqual({});
  });

  it('un échec serveur garde la modification en attente', async () => {
    upsert.mockResolvedValue({ error: { message: 'boom' } });
    useCollectionStore.getState().setOwned('26', 'FRA10', true);
    await flush();
    expect(useCollectionStore.getState().pendingSync).toEqual({ '26-FRA10': true });
    expect(useCollectionStore.getState().syncError).toMatch(/boom/);
  });
});
