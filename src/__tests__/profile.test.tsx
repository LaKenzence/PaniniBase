import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { collectionKey } from '../lib/collection';
import type { CollectionMap } from '../types';

const rpc = vi.fn();
vi.mock('../lib/supabase', () => ({
  supabase: {
    rpc: (...a: unknown[]) => rpc(...a),
    from: () => ({ upsert: vi.fn().mockResolvedValue({ error: null }) }),
    auth: { onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })), getSession: vi.fn() },
  },
}));

const { compareEdition, compareAll } = await import('../lib/compare');
const { parsePublicStickers } = await import('../lib/profile');
const { PublicProfileView } = await import('../views/PublicProfileView');
const { useCollectionStore } = await import('../store');

const col = (entries: Array<[string, string | number, number?]>): CollectionMap =>
  Object.fromEntries(entries.map(([e, n, d = 0]) => [collectionKey(e, n), { stickerEditionId: e, stickerNumber: n, owned: true, duplicates: d }]));

describe('compareEdition', () => {
  const mine = col([['26', 'FRA10', 1], ['26', 'FRA11'], ['26', 'MEX2', 2]]);
  const theirs = col([['26', 'FRA11', 3], ['26', 'FRA12', 1], ['26', 'FRA13']]);
  const c = compareEdition(mine, theirs, '26');

  it('ses doublons qui me manquent / mes doublons qui lui manquent', () => {
    expect(c.theyCanGive.map((s) => s.number)).toEqual(['FRA12']); // FRA11 : je l'ai déjà
    expect(c.iCanGive.map((s) => s.number)).toEqual(['MEX2', 'FRA10']); // ordre de l'album
    expect(c.fairTrades).toBe(1);
  });
  it('ce que l\'un a et pas l\'autre, et les manquants communs', () => {
    expect(c.onlyThem.map((s) => s.number)).toEqual(['FRA12', 'FRA13']);
    expect(c.onlyMe.map((s) => s.number).sort()).toEqual(['FRA10', 'MEX2']);
    expect(c.myOwned).toBe(3);
    expect(c.theirOwned).toBe(3);
    expect(c.bothMissing.length).toBe(c.catalogued - 5);
  });
  it('compareAll ignore les albums vides des deux côtés et trie par échanges', () => {
    const all = compareAll(mine, { ...theirs, ...col([['70', 1, 1]]) });
    expect(all.map((x) => x.editionId)).toEqual(['26', '70']);
  });
});

describe('parsePublicStickers', () => {
  it('lit les lignes [édition, code, doublons] et ignore le reste', () => {
    const m = parsePublicStickers([['26', 'FRA10', 2], ['70', '12', 0], ['bad'], 'x', [1, 2, 3]]);
    expect(Object.keys(m).sort()).toEqual(['26-FRA10', '70-12']);
    expect(m['26-FRA10'].duplicates).toBe(2);
  });
});

describe('PublicProfileView', () => {
  beforeEach(() => { rpc.mockReset(); useCollectionStore.setState({ collection: {} }); });
  afterEach(cleanup);
  const renderAt = (path: string) => render(
    <MemoryRouter initialEntries={[path]}><Routes><Route path="/u/:username" element={<PublicProfileView />} /></Routes></MemoryRouter>,
  );

  it('affiche le profil et les échanges possibles avec ma collection', async () => {
    rpc.mockResolvedValue({ data: [{ username: 'alice', member_since: '2026-01-05T00:00:00Z', stickers: [['26', 'FRA12', 1]] }], error: null });
    useCollectionStore.setState({ collection: col([['26', 'MEX2', 1]]) });
    renderAt('/u/alice');
    expect(await screen.findByRole('heading', { name: 'alice' })).toBeTruthy();
    expect(rpc).toHaveBeenCalledWith('get_public_collection', { uname: 'alice' });
    expect(screen.getByText(/échange un contre un possible/)).toBeTruthy();
    expect(screen.getByText('alice peut te donner (1)')).toBeTruthy();
    expect(screen.getByText('Tu peux lui donner (1)')).toBeTruthy();
  });

  it('profil privé ou inconnu', async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    renderAt('/u/bob');
    expect(await screen.findByText(/n'existe pas ou n'est pas public/)).toBeTruthy();
  });
});
