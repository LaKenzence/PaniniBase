import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const rpc = vi.fn();
const signOut = vi.fn().mockResolvedValue({ error: null });
vi.mock('../lib/supabase', () => ({
  supabase: {
    rpc: (...a: unknown[]) => rpc(...a),
    from: () => ({ delete: () => ({ eq: vi.fn().mockResolvedValue({ error: null }) }), upsert: vi.fn().mockResolvedValue({ error: null }) }),
    auth: { signOut, onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })), getSession: vi.fn() },
  },
}));

const { useAuthStore, useCollectionStore } = await import('../store');
const { AboutView } = await import('../views/AboutView');

const renderAbout = () => render(<MemoryRouter><AboutView /></MemoryRouter>);

afterEach(cleanup);
beforeEach(() => {
  vi.clearAllMocks();
  useAuthStore.setState({ user: { id: 'u1', email: 'a@x.fr', user_metadata: {} } as never });
  useCollectionStore.setState({ collection: { '26-FRA10': { stickerEditionId: '26', stickerNumber: 'FRA10', owned: true, duplicates: 0 } } });
});

describe('page Compte et confidentialité', () => {
  it('cite les sources et licences', () => {
    renderAbout();
    expect(screen.getByText('The Fjelstul World Cup Database')).toBeTruthy();
    expect(screen.getByText('CC BY-NC-SA 4.0')).toBeTruthy();
  });

  it('demande de taper SUPPRIMER avant de supprimer le compte, puis vide la collection locale', async () => {
    rpc.mockResolvedValue({ error: null });
    renderAbout();
    fireEvent.click(screen.getByText('Supprimer mon compte…'));
    const confirm = screen.getByText('Supprimer définitivement').closest('button')!;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText(/pour confirmer/), { target: { value: 'supprimer' } });
    expect(confirm.disabled).toBe(false);
    fireEvent.click(confirm);
    await waitFor(() => expect(rpc).toHaveBeenCalledWith('delete_my_account'));
    await waitFor(() => expect(useAuthStore.getState().user).toBeNull());
    expect(useCollectionStore.getState().collection).toEqual({});
  });

  it('affiche l’erreur et garde le compte si la suppression échoue', async () => {
    rpc.mockResolvedValue({ error: { message: 'réseau' } });
    renderAbout();
    fireEvent.click(screen.getByText('Supprimer mon compte…'));
    fireEvent.change(screen.getByLabelText(/pour confirmer/), { target: { value: 'SUPPRIMER' } });
    fireEvent.click(screen.getByText('Supprimer définitivement'));
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(useAuthStore.getState().user).not.toBeNull();
  });

  it('sans compte : pas de bouton de suppression', () => {
    useAuthStore.setState({ user: null });
    renderAbout();
    expect(screen.queryByText('Supprimer mon compte…')).toBeNull();
  });
});
