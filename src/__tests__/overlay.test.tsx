import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, cleanup } from '@testing-library/react';

afterEach(cleanup);
import { Overlay } from '../ui';

describe('Overlay', () => {
  it('se ferme avec Échap et sur clic du fond, pas sur clic du contenu', () => {
    const onClose = vi.fn();
    const { getByRole, getByText } = render(
      <Overlay onClose={onClose} label="Test"><button>Contenu</button></Overlay>,
    );
    const dialog = getByRole('dialog', { name: 'Test' });
    fireEvent.click(getByText('Contenu'));
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    fireEvent.click(dialog);
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('place le focus dans la fenêtre et bloque le scroll', () => {
    const { getByText, unmount } = render(<Overlay onClose={() => {}} label="T"><button>Premier</button></Overlay>);
    expect(document.activeElement).toBe(getByText('Premier'));
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('');
  });
});
