import { describe, it, expect, beforeEach, vi } from 'vitest';

// Supabase simulé : on vérifie ce que le store envoie sans réseau.
const upsert = vi.fn().mockResolvedValue({ error: null });
const del = vi.fn(() => ({ eq: vi.fn().mockResolvedValue({ error: null }) }));
vi.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({ upsert, delete: del }),
    auth: { onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })), getSession: vi.fn() },
  },
}));

const { useCollectionStore, useAuthStore } = await import('../store');

beforeEach(() => {
  upsert.mockClear();
  del.mockClear();
  useCollectionStore.setState({ collection: {}, syncError: null });
  useAuthStore.setState({ user: null });
});

describe('collection store', () => {
  it('coche et décoche un sticker', () => {
    const s = useCollectionStore.getState();
    s.setOwned('26', 'FRA10', true);
    expect(useCollectionStore.getState().isOwned('26', 'FRA10')).toBe(true);
    useCollectionStore.getState().setOwned('26', 'FRA10', false);
    expect(useCollectionStore.getState().isOwned('26', 'FRA10')).toBe(false);
  });

  it('gère les doublons sans descendre sous 0, et les remet à 0 si on retire le sticker', () => {
    const s = useCollectionStore.getState();
    s.setDuplicates('70', 5, 1); // non possédé : ignoré
    expect(s.getDuplicates('70', 5)).toBe(0);
    s.setOwned('70', 5, true);
    s.setDuplicates('70', 5, 2);
    s.setDuplicates('70', 5, -5);
    expect(useCollectionStore.getState().getDuplicates('70', 5)).toBe(0);
    s.setDuplicates('70', 5, 3);
    s.setOwned('70', 5, false);
    expect(useCollectionStore.getState().getDuplicates('70', 5)).toBe(0);
  });

  it('n\'appelle pas Supabase hors connexion', () => {
    useCollectionStore.getState().setOwned('26', 'FRA10', true);
    expect(upsert).not.toHaveBeenCalled();
  });

  it('envoie un seul upsert groupé pour un ajout multiple, avec les codes en texte', () => {
    useAuthStore.setState({ user: { id: 'u1' } as never });
    useCollectionStore.getState().setManyOwned('26', ['FRA1', 'FRA2', 'FRA3'], true);
    expect(upsert).toHaveBeenCalledTimes(1);
    const rows = upsert.mock.calls[0][0];
    expect(rows.map((r: { sticker_number: string }) => r.sticker_number)).toEqual(['FRA1', 'FRA2', 'FRA3']);
  });

  it('refuse un import invalide sans toucher à la collection', () => {
    useCollectionStore.getState().setOwned('26', 'FRA10', true);
    expect(useCollectionStore.getState().importCollection('pas du json')).toBe(false);
    expect(useCollectionStore.getState().isOwned('26', 'FRA10')).toBe(true);
  });

  it('répercute l\'effacement sur Supabase quand on est connecté', async () => {
    useAuthStore.setState({ user: { id: 'u1' } as never });
    await useCollectionStore.getState().clearCollection();
    expect(del).toHaveBeenCalled();
    expect(useCollectionStore.getState().collection).toEqual({});
  });
});

describe('import d’un export fait avant les checklists officielles', () => {
  it('convertit les anciens numéros, mais pas un export récent', () => {
    const s = useCollectionStore.getState();
    const old = { '18-10': { stickerEditionId: '18', stickerNumber: 10, owned: true, duplicates: 1 } };
    expect(s.importCollection(JSON.stringify(old))).toBe(true);
    expect(Object.keys(useCollectionStore.getState().collection)).toEqual(['18-209']);
    expect(s.importCollection(JSON.stringify({ version: 1, collection: old }))).toBe(true);
    expect(Object.keys(useCollectionStore.getState().collection)).toEqual(['18-10']);
    expect(JSON.parse(useCollectionStore.getState().exportCollection()).version).toBe(1);
  });
});
