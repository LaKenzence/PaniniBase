import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: () => ({ upsert: vi.fn().mockResolvedValue({ error: null }) }),
    auth: { onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })), getSession: vi.fn() },
  },
}));

const { ScanMode } = await import('../components/ScanMode');
const { useCollectionStore } = await import('../store');
const { STICKERS_BY_EDITION } = await import('../data/stickers');

const first = STICKERS_BY_EDITION['26'].slice(0, 3).map((s) => s.number);

beforeEach(() => {
  useCollectionStore.setState({ collection: {}, pendingSync: {} });
  vi.useFakeTimers();
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

const iHaveIt = () => {
  fireEvent.click(screen.getByLabelText('Marquer comme possédé'));
  act(() => { vi.advanceTimersByTime(300); });
};

describe('ScanMode (repris de la PR 1)', () => {
  it('coche les stickers dans l\'ordre sans en sauter', () => {
    render(<ScanMode editionId="26" onClose={() => {}} />);
    iHaveIt();
    iHaveIt();
    const { isOwned } = useCollectionStore.getState();
    expect(isOwned('26', first[0])).toBe(true);
    expect(isOwned('26', first[1])).toBe(true);
    expect(isOwned('26', first[2])).toBe(false);
  });

  it('« Annuler » revient au sticker précédent et le décoche', () => {
    render(<ScanMode editionId="26" onClose={() => {}} />);
    iHaveIt();
    fireEvent.click(screen.getByLabelText('Revenir au sticker précédent'));
    expect(useCollectionStore.getState().isOwned('26', first[0])).toBe(false);
    expect(screen.getByText(`#${first[0]}`)).toBeTruthy();
  });
});

describe('ScanMode : saisie par code', () => {
  const type = (code: string) => {
    const input = screen.getByLabelText('Code du sticker');
    fireEvent.change(input, { target: { value: code } });
    fireEvent.submit(input.closest('form')!);
  };

  it('ajoute un sticker manquant, puis compte un doublon à la 2e saisie (casse ignorée)', () => {
    render(<ScanMode editionId="26" onClose={() => {}} />);
    type('fra10');
    expect(useCollectionStore.getState().isOwned('26', 'FRA10')).toBe(true);
    expect(screen.getByRole('status').textContent).toMatch(/ajouté/);
    type('FRA10');
    expect(useCollectionStore.getState().getDuplicates('26', 'FRA10')).toBe(1);
    expect(screen.getByRole('status').textContent).toMatch(/\+1 doublon/);
  });

  it('signale un code inconnu sans rien modifier', () => {
    render(<ScanMode editionId="26" onClose={() => {}} />);
    type('ZZZ99');
    expect(screen.getByRole('status').textContent).toMatch(/n'existe pas/);
    expect(useCollectionStore.getState().collection).toEqual({});
  });

  it('les touches tapées dans le champ ne déclenchent pas les raccourcis', () => {
    render(<ScanMode editionId="26" onClose={() => {}} />);
    const input = screen.getByLabelText('Code du sticker');
    fireEvent.keyDown(input, { key: ' ' });
    fireEvent.keyDown(input, { key: 'ArrowLeft' });
    act(() => { vi.advanceTimersByTime(300); });
    expect(useCollectionStore.getState().isOwned('26', first[0])).toBe(false);
  });
});
