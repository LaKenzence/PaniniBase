import { describe, it, expect, vi, afterEach } from 'vitest';
import React from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { ErrorBoundary, isChunkLoadError } from '../components/ErrorBoundary';

afterEach(cleanup);

const Boom: React.FC<{ error?: Error }> = ({ error }) => { if (error) throw error; return <p>ok</p>; };

describe('ErrorBoundary', () => {
  it('affiche un écran de secours au lieu d’une page blanche', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ErrorBoundary><Boom error={new Error('bug')} /></ErrorBoundary>);
    expect(screen.getByRole('alert').textContent).toContain('cette page a planté');
  });

  it('réessaie quand l’URL change', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(<ErrorBoundary resetKey="/a"><Boom error={new Error('bug')} /></ErrorBoundary>);
    rerender(<ErrorBoundary resetKey="/b"><Boom /></ErrorBoundary>);
    expect(screen.getByText('ok')).toBeTruthy();
  });

  it('reconnaît un fichier de l’appli introuvable après un déploiement', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://x/assets/AlbumView-abc.js'))).toBe(true);
    expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBe(false);
  });
});
