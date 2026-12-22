import React from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { t, currentLocale, useLangStore } from '../i18n';

interface Point { date: string; owned: number }

const shortDate = (iso: string) => {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
};
const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString(currentLocale(), { day: 'numeric', month: 'long', year: 'numeric' });

const ChartTooltip: React.FC<{ active?: boolean; payload?: Array<{ value: number }>; label?: string }> = ({ active, payload, label }) => {
  if (!active || !payload?.length || !label) return null;
  return (
    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: '10px', padding: '8px 12px', fontSize: '12px' }}>
      <p style={{ color: 'var(--text-secondary)', margin: '0 0 2px', fontSize: '11px' }}>{longDate(label)}</p>
      <p style={{ color: 'var(--green)', fontWeight: 700, margin: 0 }}>{t('{n} possédés', { n: payload[0].value.toLocaleString(currentLocale()) })}</p>
    </div>
  );
};

/** Courbe du nombre de stickers possédés au fil des jours. */
export const ProgressChart: React.FC<{ series: Point[]; height?: number }> = ({ series, height = 180 }) => {
  useLangStore((s) => `${s.lang}-${s.loaded}`); // re-rend au changement de langue
  if (series.length < 2) {
    return (
      <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', margin: 0, lineHeight: 1.6 }}>
        {t("La courbe apparaîtra dès qu'il y aura deux jours de progression. PaniniBase garde une photo par jour de ta collection sur cet appareil")}
        {series.length === 1 ? t(' (première le {date})', { date: longDate(series[0].date) }) : ''}.
      </p>
    );
  }
  return (
    <div role="img" aria-label={t('Évolution : de {from} à {to} stickers possédés entre le {start} et le {end}', { from: series[0].owned, to: series[series.length - 1].owned, start: longDate(series[0].date), end: longDate(series[series.length - 1].date) })}>
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={series} margin={{ top: 6, right: 6, bottom: 0, left: -18 }}>
          <defs>
            <linearGradient id="progressFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2ECC71" stopOpacity={0.35} />
              <stop offset="100%" stopColor="#2ECC71" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fontSize: 9, fill: '#4A5A7A' }} axisLine={false} tickLine={false} minTickGap={24} />
          <YAxis allowDecimals={false} domain={['auto', 'auto']} tick={{ fontSize: 9, fill: '#4A5A7A' }} axisLine={false} tickLine={false} />
          <Tooltip content={<ChartTooltip />} />
          <Area type="stepAfter" dataKey="owned" stroke="#2ECC71" strokeWidth={2} fill="url(#progressFill)" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
