import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react';
import { ShortcutsHelp, openShortcutsHelp } from '../components/ShortcutsHelp';

afterEach(cleanup);

describe('ShortcutsHelp', () => {
  it('s’ouvre avec « ? » et se ferme avec Échap', () => {
    render(<ShortcutsHelp />);
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.keyDown(window, { key: '?' });
    expect(screen.getByRole('dialog', { name: 'Raccourcis clavier' })).toBeTruthy();
    expect(screen.getByText('Mode scan')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('ignore « ? » tapé dans un champ', () => {
    render(<><input aria-label="champ" /><ShortcutsHelp /></>);
    fireEvent.keyDown(screen.getByLabelText('champ'), { key: '?' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('s’ouvre depuis openShortcutsHelp()', () => {
    render(<ShortcutsHelp />);
    act(() => openShortcutsHelp());
    expect(screen.getByRole('dialog')).toBeTruthy();
  });
});
