import { describe, it, expect } from 'vitest';
import React from 'react';
import { render } from '@testing-library/react';
import { QrCode } from '../components/QrCode';

describe('QrCode', () => {
  it('dessine le lien en image, avec un texte alternatif', () => {
    const { getByAltText } = render(<QrCode value="https://paninibase.app/echanges?code=ABC123" size={180} label="QR code de mon annonce" />);
    const img = getByAltText('QR code de mon annonce') as HTMLImageElement;
    expect(img.src.startsWith('data:image/gif;base64,')).toBe(true);
    expect(img.width).toBe(180);
  });
});
