import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { StickerCard } from '../components/StickerCard';
import { TradeView } from '../views/TradeView';
import { useFilteredStickers } from '../hooks';
import { STICKERS_BY_EDITION } from '../data/stickers';
import { loadLang, playerLabel, translate } from '../i18n';
import { pickImage, useBrokenImages } from '../lib/photos';

const find26 = (code: string) => STICKERS_BY_EDITION['26'].find((s) => s.number === code)!;

afterEach(() => { cleanup(); useBrokenImages.setState({ urls: {} }); });

describe('images qui ne chargent pas', () => {
  it('passe à l’image suivante, puis à aucune', () => {
    expect(pickImage({}, 'a', 'b')).toBe('a');
    expect(pickImage({ a: true }, 'a', 'b')).toBe('b');
    expect(pickImage({ a: true, b: true }, 'a', 'b')).toBeUndefined();
  });

  it('la carte montre le drapeau à la place d’une image cassée', () => {
    const sticker = { ...find26('FRA20'), imageUrl: 'https://exemple.test/absente.png' };
    render(<StickerCard sticker={sticker} onClick={() => {}} />);
    while (screen.queryByRole('img')) fireEvent.error(screen.getByRole('img'));
    expect(screen.getByText('🇫🇷')).toBeTruthy();
  });
});

it('Échanges sans compte : le bouton Connexion ouvre la connexion', () => {
  const onSignIn = vi.fn();
  render(<MemoryRouter><TradeView onSignIn={onSignIn} /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Connexion' }));
  expect(onSignIn).toHaveBeenCalledOnce();
});

it('la photo d’équipe est traduite', async () => {
  await Promise.all([loadLang('en'), loadLang('es')]);
  const s = find26('MEX13');
  expect(playerLabel(s, (fr, v) => translate('fr', fr, v))).toBe('Photo Mexique');
  expect(playerLabel(s, (fr, v) => translate('en', fr, v))).toBe('Mexico team photo');
  expect(playerLabel(s, (fr, v) => translate('es', fr, v))).toBe('Foto de México');
});

it('la recherche ignore les accents', () => {
  for (const q of ['mbappe', 'Mbappé']) {
    const { result } = renderHook(() => useFilteredStickers('26', 'all', q, null));
    expect(result.current.map((s) => s.number)).toEqual(['FRA20']);
  }
});
