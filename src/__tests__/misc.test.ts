import { describe, it, expect } from 'vitest';
import { translateAuthError } from '../lib/authErrors';
import { paths } from '../hooks/useNav';
import { getSticker } from '../lib/stickerIndex';

describe('translateAuthError', () => {
  it('traduit les erreurs connues', () => {
    expect(translateAuthError('Invalid login credentials')).toBe('Email ou mot de passe incorrect');
    expect(translateAuthError('User already registered')).toMatch(/existe déjà/);
  });
  it('laisse passer les autres', () => {
    expect(translateAuthError('Something else')).toBe('Something else');
  });
});

describe('paths', () => {
  it('encode les codes dans les URLs', () => {
    expect(paths.album('26', 'FRA10')).toBe('/album/26?s=FRA10');
    expect(paths.album('70')).toBe('/album/70');
    expect(paths.trade('a b')).toBe('/echanges?code=a%20b');
    expect(paths.trade()).toBe('/echanges');
  });
});

describe('getSticker', () => {
  it('retrouve un sticker par code texte ou numéro', () => {
    expect(getSticker('26', 'FRA10')?.player?.nationality).toBe('France');
    expect(getSticker('70', 1)).not.toBeNull();
    expect(getSticker('70', '1')).toBe(getSticker('70', 1));
    expect(getSticker('26', 'XXX99')).toBeNull();
  });
});
