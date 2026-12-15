import React, { useMemo } from 'react';
import qrcode from 'qrcode-generator';

/** QR code en image (data URL), net à toutes les tailles. */
export const QrCode: React.FC<{ value: string; size: number; label: string }> = ({ value, size, label }) => {
  const src = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(value);
    qr.make();
    return qr.createDataURL(8, 2);
  }, [value]);

  return (
    <img
      src={src}
      alt={label}
      width={size}
      height={size}
      style={{ imageRendering: 'pixelated', background: '#fff', borderRadius: '10px', display: 'block' }}
    />
  );
};
