import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({ upsert: vi.fn().mockResolvedValue({ error: null }) }),
    auth: { onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })), getSession: vi.fn() },
  },
}));

const { useCollectionStore } = await import('../store');
const { useEditionStats, useFilteredStickers, useNeighborStickers } = await import('../hooks');

beforeEach(() => useCollectionStore.setState({ collection: {} }));

describe('hooks de stats', () => {
  it('useEditionStats se met à jour quand la collection change', () => {
    const { result } = renderHook(() => useEditionStats('26'));
    expect(result.current.owned).toBe(0);
    act(() => useCollectionStore.getState().setManyOwned('26', ['FRA10', 'FRA11'], true));
    expect(result.current.owned).toBe(2);
    act(() => useCollectionStore.getState().setDuplicates('26', 'FRA10', 3));
    expect(result.current.dupes).toBe(3);
  });

  it('useFilteredStickers filtre possédés / manquants / doublons / recherche', () => {
    act(() => useCollectionStore.getState().setOwned('26', 'FRA10', true));
    const owned = renderHook(() => useFilteredStickers('26', 'owned', '', null)).result.current;
    expect(owned.map((s) => s.number)).toEqual(['FRA10']);
    const missing = renderHook(() => useFilteredStickers('26', 'missing', '', null)).result.current;
    expect(missing.some((s) => s.number === 'FRA10')).toBe(false);
    const search = renderHook(() => useFilteredStickers('26', 'all', 'fra1', null)).result.current;
    expect(search.length).toBeGreaterThan(0);
    expect(search.every((s) => String(s.number).toLowerCase().includes('fra1') || s.player?.name.toLowerCase().includes('fra1') || s.teamName?.toLowerCase().includes('fra1'))).toBe(true);
  });

  it('useNeighborStickers suit l\'ordre de l\'album, y compris en bord de liste', () => {
    const mid = renderHook(() => useNeighborStickers('26', 'FRA10', 5)).result.current;
    expect(mid.map((s) => s.number)).toContain('FRA10');
    expect(mid).toHaveLength(5);
    const first = renderHook(() => useNeighborStickers('26', '00', 5)).result.current;
    expect(first[0].number).toBe('00');
    expect(first).toHaveLength(5);
    expect(renderHook(() => useNeighborStickers('26', null)).result.current).toEqual([]);
  });
});
