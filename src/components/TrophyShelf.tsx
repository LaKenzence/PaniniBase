import React, { useMemo } from 'react';
import { useCollectionStore, useTradesStore } from '../store';
import { computeBadges } from '../lib/badges';
import { useT } from '../i18n';

/** Vitrine de trophées : les trophées gagnés brillent, les autres montrent leur avancement. */
export const TrophyShelf: React.FC = () => {
  const t = useT();
  const collection = useCollectionStore((s) => s.collection);
  const myTrade = useTradesStore((s) => s.myTrade);
  const hasTradeAd = !!myTrade && (myTrade.have.length > 0 || myTrade.want.length > 0);
  const badges = useMemo(() => computeBadges(collection, hasTradeAd), [collection, hasTradeAd]);
  const earned = badges.filter((b) => b.earned).length;

  return (
    <section aria-label={t('Trophées')} style={{ background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '16px', padding: '16px 16px 0', overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: '14px' }}>
        <h3 style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', margin: 0 }}>{t('🏆 Vitrine')}</h3>
        <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}><b style={{ color: 'var(--gold)' }}>{earned}</b> / {t('{n} trophées', { n: badges.length })}</span>
      </div>
      <ul style={{ listStyle: 'none', margin: 0, padding: '0 0 14px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))', gap: '12px' }}>
        {badges.map((b) => (
          <li key={b.id} title={t(b.description)} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '6px' }}>
            <div
              aria-hidden="true"
              style={{
                width: '56px', height: '56px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px',
                background: b.earned ? 'radial-gradient(circle at 35% 30%, var(--gold-light), var(--gold) 55%, var(--gold-dim))' : 'rgba(255,255,255,0.04)',
                border: b.earned ? '2px solid rgba(255,230,150,0.6)' : '1.5px dashed var(--border-default)',
                boxShadow: b.earned ? '0 0 20px rgba(201,162,39,0.4)' : 'none',
                filter: b.earned ? 'none' : 'grayscale(1) opacity(0.45)',
              }}
            >
              {b.icon}
            </div>
            <span style={{ fontSize: '11px', fontWeight: 700, color: b.earned ? 'var(--text-primary)' : 'var(--text-tertiary)', lineHeight: 1.2 }}>
              {t(b.title)}
              <span className="sr-only">{b.earned ? t(' (gagné)') : t(' (à gagner)')}</span>
            </span>
            <span style={{ fontSize: '10px', color: 'var(--text-tertiary)', lineHeight: 1.35 }}>{t(b.description)}</span>
            {b.progress && (
              <div
                role="progressbar"
                aria-label={t('{title} : {value} sur {goal}', { title: t(b.title), value: b.progress.value, goal: b.progress.goal })}
                aria-valuenow={b.progress.value}
                aria-valuemin={0}
                aria-valuemax={b.progress.goal}
                style={{ width: '70%', height: '4px', borderRadius: '2px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}
              >
                <div style={{ height: '100%', width: `${Math.min(100, (b.progress.value / b.progress.goal) * 100)}%`, background: 'var(--gold)' }} />
              </div>
            )}
          </li>
        ))}
      </ul>
      <div aria-hidden="true" style={{ height: '8px', margin: '0 -16px', background: 'linear-gradient(180deg, #3a2a10, #1e1608)' }} />
    </section>
  );
};
