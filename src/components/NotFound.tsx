import React from 'react';
import { Link } from 'react-router-dom';
import { useT } from '../i18n';

export const NotFound: React.FC<{ message?: string }> = ({ message }) => {
  const t = useT();
  return (
  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '32px', textAlign: 'center', background: 'var(--bg-base)' }}>
    <div style={{ fontSize: '40px', opacity: 0.4 }}>🧐</div>
    <p style={{ fontSize: '14px', color: 'var(--text-secondary)', margin: 0 }}>{message ?? t("Cette page n'existe pas.")}</p>
    <Link to="/" style={{ fontSize: '13px', color: 'var(--gold)', fontWeight: 700 }}>{t('← Retour aux albums')}</Link>
  </div>
  );
};
