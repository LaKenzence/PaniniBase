import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { parseMatches, normalizeContact, contactHref } from '../lib/tradeMatching';

// Supabase simulé
const upsert = vi.fn().mockResolvedValue({ error: null });
const maybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
const delEq = vi.fn().mockResolvedValue({ error: null });
const rpc = vi.fn();
vi.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle }) }),
      upsert,
      delete: () => ({ eq: delEq }),
    }),
    rpc: (...args: unknown[]) => rpc(...args),
    auth: { onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })), getSession: vi.fn() },
  },
}));

const { useAuthStore } = await import('../store');
const { useMatchingStore } = await import('../store/matching');
const { TradeMatches } = await import('../components/TradeMatches');

const ROW = {
  username: 'bob',
  contact: 'bob@exemple.fr',
  they_give: [{ editionId: '26', number: 'BRA5' }, { editionId: '26', number: 'BRA6' }],
  i_give: [{ editionId: '26', number: 'FRA10' }],
  give_count: 1,
  get_count: 2,
};

describe('parseMatches', () => {
  it('convertit les lignes de la RPC et calcule les échanges équilibrés', () => {
    const [m] = parseMatches([ROW]);
    expect(m.username).toBe('bob');
    expect(m.theyGive).toHaveLength(2);
    expect(m.iGive[0]).toEqual({ editionId: '26', number: 'FRA10' });
    expect(m.fairTrades).toBe(1);
  });

  it('ignore les données invalides ou à sens unique', () => {
    expect(parseMatches(null)).toEqual([]);
    expect(parseMatches([{ ...ROW, i_give: [] }])).toEqual([]);
    expect(parseMatches([{ ...ROW, they_give: [{ editionId: 26, number: 'X' }] }])).toEqual([]);
    expect(parseMatches([{ ...ROW, username: '  ', contact: null }])[0]).toMatchObject({ username: null, contact: null });
  });
});

describe('contact', () => {
  it('normalise et borne la saisie', () => {
    expect(normalizeContact('  @alice ')).toBe('@alice');
    expect(normalizeContact('   ')).toBeNull();
    expect(normalizeContact('x'.repeat(200))).toHaveLength(120);
  });

  it('rend cliquables seulement les emails et les URLs http(s)', () => {
    expect(contactHref('bob@exemple.fr')).toBe('mailto:bob@exemple.fr');
    expect(contactHref('https://instagram.com/bob')).toBe('https://instagram.com/bob');
    expect(contactHref('javascript:alert(1)')).toBeNull();
    expect(contactHref('@bob')).toBeNull();
  });
});

describe('TradeMatches', () => {
  afterEach(cleanup);
  beforeEach(() => {
    vi.clearAllMocks();
    useMatchingStore.setState({ userId: null, optedIn: null, contact: '', matches: [], loading: false, error: null });
    useAuthStore.setState({ user: { id: 'u1' } as never });
  });

  it("propose l'inscription puis affiche les suggestions", async () => {
    maybeSingle.mockResolvedValueOnce({ data: null, error: null });
    rpc.mockResolvedValue({ data: [ROW], error: null });
    render(<TradeMatches />);

    const input = await screen.findByLabelText(/Contact visible/);
    fireEvent.change(input, { target: { value: ' @alice ' } });
    fireEvent.click(screen.getByText('Activer la mise en relation'));

    await waitFor(() => expect(upsert).toHaveBeenCalledWith({ user_id: 'u1', contact: '@alice' }, { onConflict: 'user_id' }));
    expect(await screen.findByText('bob')).toBeTruthy();
    expect(rpc).toHaveBeenCalledWith('find_trade_matches', { edition: null, max_results: 20 });
    expect(screen.getByText('1 échange')).toBeTruthy();

    fireEvent.click(screen.getByText('bob'));
    expect(screen.getByText('bob@exemple.fr').getAttribute('href')).toBe('mailto:bob@exemple.fr');
  });

  it('se désinscrit', async () => {
    maybeSingle.mockResolvedValueOnce({ data: { contact: null }, error: null });
    rpc.mockResolvedValue({ data: [], error: null });
    render(<TradeMatches />);
    expect(await screen.findByText(/Aucun échange possible/)).toBeTruthy();
    fireEvent.click(screen.getByText('Me retirer'));
    await waitFor(() => expect(delEq).toHaveBeenCalledWith('user_id', 'u1'));
    expect(await screen.findByText('Activer la mise en relation')).toBeTruthy();
  });
});
