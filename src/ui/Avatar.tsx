import React from 'react';

/** Pastille ronde avec l'initiale du pseudo (topbar, menu, bottom sheet). */
export const Avatar: React.FC<{ name: string | null; size?: number; active?: boolean }> = ({ name, size = 22, active = true }) => (
  <div
    aria-hidden="true"
    style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      background: active ? 'rgba(201,162,39,0.15)' : 'rgba(255,255,255,0.05)',
      border: `${size >= 36 ? 2 : 1}px solid ${active ? 'rgba(201,162,39,0.4)' : 'rgba(255,255,255,0.1)'}`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: Math.round(size * 0.45), fontWeight: 800,
      color: active ? 'var(--gold)' : 'var(--text-tertiary)',
    }}
  >
    {name ? name.charAt(0).toUpperCase() : '?'}
  </div>
);
