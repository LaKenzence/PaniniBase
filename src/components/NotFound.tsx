import React from 'react';
import { Link } from 'react-router-dom';

export const NotFound: React.FC<{ message?: string }> = ({ message = 'Cette page n\'existe pas.' }) => (
  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '32px', textAlign: 'center', background: 'var(--bg-base)' }}>
    <div style={{ fontSize: '40px', opacity: 0.4 }}>🧐</div>
    <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>{message}</p>
    <Link to="/" style={{ fontSize: '13px', color: 'var(--gold)', fontWeight: 700 }}>← Retour aux albums</Link>
  </div>
);
