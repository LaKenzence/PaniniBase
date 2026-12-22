import { describe, it, expect, vi } from 'vitest';

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({ upsert: vi.fn().mockResolvedValue({ error: null }) }),
    auth: { onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })), getSession: vi.fn() },
  },
}));

const { useCollectionStore, useAuthStore } = await import('../store');
const { useProgressHistory, startProgressTracking } = await import('../store/progressHistory');

describe('suivi automatique de la progression', () => {
  it('enregistre une photo à chaque changement, par compte, et ignore une collection vide', () => {
    useProgressHistory.setState({ byAccount: {} });
    startProgressTracking();
    useCollectionStore.getState().setOwned('26', 'FRA10', true);
    useCollectionStore.getState().setOwned('26', 'FRA11', true);
    const local = useProgressHistory.getState().byAccount.local;
    expect(local).toHaveLength(1);
    expect(local[0].owned['26']).toBe(2);

    // Déconnexion : collection vidée, l'historique ne retombe pas à zéro
    useCollectionStore.setState({ collection: {} });
    expect(useProgressHistory.getState().byAccount.local[0].owned['26']).toBe(2);

    // Autre compte : historique séparé
    useAuthStore.setState({ user: { id: 'u1' } as never });
    useCollectionStore.getState().setOwned('70', 3, true);
    expect(useProgressHistory.getState().byAccount.u1[0].owned).toEqual({ '70': 1 });
    expect(useProgressHistory.getState().byAccount.local[0].owned['26']).toBe(2);
  });
});
