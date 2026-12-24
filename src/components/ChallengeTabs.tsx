import React from 'react';
import { NavLink } from 'react-router-dom';
import { paths } from '../hooks/useNav';
import { useT } from '../i18n';

/** En-tête commun aux quêtes et au onze de légende. */
export const ChallengeTabs: React.FC = () => {
  const t = useT();
  const tabs = [
    { to: paths.quests(), label: t('🎯 Quêtes') },
    { to: paths.lineup(), label: t('⭐ Mon onze') },
  ];
  return (
    <div style={{ flexShrink: 0, padding: '14px 20px 0', background: 'var(--bg-card)', borderBottom: '1px solid var(--border-subtle)' }}>
      <h1 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px' }}>{t('Défis')}</h1>
      <nav aria-label={t('Défis')} style={{ display: 'flex', gap: '2px' }}>
        {tabs.map(({ to, label }) => (
          <NavLink
            key={to}
            to={to}
            style={({ isActive }) => ({
              padding: '10px 14px', fontSize: '12.5px', textDecoration: 'none', fontWeight: isActive ? 700 : 500,
              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              borderBottom: `2px solid ${isActive ? 'var(--gold)' : 'transparent'}`,
            })}
          >
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
};
