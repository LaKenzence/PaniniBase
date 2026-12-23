import React, { useMemo, useState } from 'react';
import { EDITIONS, STICKERS_BY_EDITION } from '../data/stickers';
import { useCollectionStore, useUIStore } from '../store';
import { useMyProgressHistory } from '../store/progressHistory';
import { useNav } from '../hooks/useNav';
import { closestTeams, computeEditionBreakdown, gainSince, historySeries, type ProgressCount } from '../lib/stats';
import { Button } from '../ui';
import { NotFound } from '../components/NotFound';
import { ProgressChart } from './ProgressChart';
import { playerLabel, useT, albumName, currentLocale } from '../i18n';

const fmt = (n: number) => n.toLocaleString(currentLocale());

export const pctColor = (pct: number) =>
  pct === 100 ? 'var(--gold)' : pct > 75 ? 'var(--green)' : pct > 40 ? 'var(--blue)' : pct > 10 ? '#E67E22' : 'var(--red)';

const card: React.CSSProperties = {
  background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '16px', padding: '16px',
};
const sectionTitle: React.CSSProperties = {
  fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1px', margin: '0 0 12px',
};

export const Bar: React.FC<{ pct: number; height?: number }> = ({ pct, height = 4 }) => (
  <div role="presentation" style={{ height, background: 'rgba(255,255,255,0.06)', borderRadius: height, overflow: 'hidden' }}>
    <div style={{ height: '100%', width: `${pct}%`, background: pctColor(pct), transition: 'width 0.5s ease' }} />
  </div>
);

const ProgressLine: React.FC<{ label: React.ReactNode; c: ProgressCount; onClick?: () => void }> = ({ label, c, onClick }) => {
  const content = (
    <>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginBottom: '4px' }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
        {c.dupes > 0 && <span style={{ fontSize: '10px', color: 'var(--gold)' }}>×{c.dupes}</span>}
        <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{c.owned}/{c.total}</span>
        <span style={{ fontSize: '11px', fontWeight: 700, color: pctColor(c.pct), minWidth: '34px', textAlign: 'right' }}>{c.pct}%</span>
      </div>
      <Bar pct={c.pct} />
    </>
  );
  const style: React.CSSProperties = { display: 'block', width: '100%', padding: '6px 4px', background: 'none', border: 'none', textAlign: 'left', fontFamily: 'inherit', borderRadius: '8px' };
  return onClick
    ? <button type="button" onClick={onClick} className="stats-line" style={{ ...style, cursor: 'pointer' }}>{content}</button>
    : <div style={style}>{content}</div>;
};

type TeamSort = 'album' | 'pct' | 'missing';

export const AlbumStatsView: React.FC = () => {
  const t = useT();
  const { editionId, goAlbum, goBack } = useNav();
  const collection = useCollectionStore((s) => s.collection);
  const setAlbumTeamFilter = useUIStore((s) => s.setAlbumTeamFilter);
  const resetAlbumFilters = useUIStore((s) => s.resetAlbumFilters);
  const history = useMyProgressHistory();
  const [teamSort, setTeamSort] = useState<TeamSort>('album');

  const edition = EDITIONS.find((e) => e.id === editionId);
  const stickers = useMemo(() => (editionId ? STICKERS_BY_EDITION[editionId] ?? [] : []), [editionId]);

  const stats = useMemo(
    () => computeEditionBreakdown(editionId ?? '', stickers, collection, edition?.totalStickers),
    [editionId, stickers, collection, edition],
  );
  const series = useMemo(() => historySeries(history, editionId), [history, editionId]);

  const teams = useMemo(() => {
    const list = [...stats.teams];
    if (teamSort === 'pct') list.sort((a, b) => b.pct - a.pct || a.missing - b.missing);
    if (teamSort === 'missing') list.sort((a, b) => a.missing - b.missing || b.pct - a.pct);
    return list;
  }, [stats.teams, teamSort]);
  const closest = useMemo(() => closestTeams(stats.teams), [stats.teams]);

  if (!edition || !editionId) return <NotFound />;

  const openTeam = (team: string) => {
    resetAlbumFilters();
    setAlbumTeamFilter(team);
    goAlbum(editionId);
  };
  const week = gainSince(series, 7);
  const month = gainSince(series, 30);

  const tiles = [
    { val: `${stats.pct}%`, lbl: t('Complétion'), color: pctColor(stats.pct) },
    { val: `${fmt(stats.owned)}/${fmt(stats.total)}`, lbl: t('Possédés'), color: 'var(--green)' },
    { val: fmt(stats.missing), lbl: t('Manquants'), color: 'var(--red)', hint: stickers.length < stats.total ? t('sur {n} catalogués', { n: fmt(stickers.length) }) : undefined },
    { val: fmt(stats.dupes), lbl: t('Doublons'), color: 'var(--gold)' },
  ];

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: 'var(--bg-base)' }}>
      <div style={{ maxWidth: '880px', margin: '0 auto', padding: '16px 20px 32px', display: 'flex', flexDirection: 'column', gap: '14px' }}>

        {/* En-tête */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <Button variant="ghost" onClick={goBack} style={{ padding: '6px 10px', fontSize: '12px' }}>{t('← Retour')}</Button>
          <h1 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)', margin: 0, flex: 1, minWidth: '160px' }}>
            <span aria-hidden="true">{edition.hostFlag}</span> {t('Statistiques · {album}', { album: albumName(edition.label, t) })}
          </h1>
          <Button onClick={() => { resetAlbumFilters(); goAlbum(editionId); }} style={{ padding: '7px 14px', fontSize: '12px' }}>{t("Ouvrir l'album")}</Button>
        </div>

        {/* Chiffres clés */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px' }}>
          {tiles.map(({ val, lbl, color, hint }) => (
            <div key={lbl} style={{ ...card, padding: '14px', textAlign: 'center' }}>
              <div style={{ fontSize: '21px', fontWeight: 800, color, lineHeight: 1.1 }}>{val}</div>
              <div style={{ fontSize: '9.5px', color: 'var(--text-tertiary)', marginTop: '5px', textTransform: 'uppercase', letterSpacing: '0.6px' }}>{lbl}</div>
              {hint && <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginTop: '2px' }}>{hint}</div>}
            </div>
          ))}
        </div>

        {/* Évolution */}
        <section style={card} aria-labelledby="evo-title">
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '12px', flexWrap: 'wrap' }}>
            <h2 id="evo-title" style={{ ...sectionTitle, flex: 1 }}>{t('Évolution')}</h2>
            {series.length > 1 && (
              <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                <b style={{ color: week > 0 ? 'var(--green)' : 'var(--text-secondary)' }}>{week >= 0 ? '+' : ''}{week}</b> {t('sur 7 jours')} ·{' '}
                <b style={{ color: month > 0 ? 'var(--green)' : 'var(--text-secondary)' }}>{month >= 0 ? '+' : ''}{month}</b> {t('sur 30 jours')}
              </span>
            )}
          </div>
          <ProgressChart series={series} />
        </section>

        {/* Presque complètes */}
        {closest.length > 0 && (
          <section style={card} aria-labelledby="closest-title">
            <h2 id="closest-title" style={sectionTitle}>{t('Presque complètes')}</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {closest.map((tm) => (
                <button key={tm.name} type="button" onClick={() => openTeam(tm.name)} className="stats-chip"
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '7px 12px', borderRadius: '999px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-primary)', fontSize: '12px', cursor: 'pointer', fontFamily: 'inherit' }}>
                  <span aria-hidden="true">{tm.flag}</span>{t(tm.name)}
                  <span style={{ color: 'var(--red)', fontWeight: 700 }}>
                    {t('il en manque {n}', { n: tm.missing })}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '14px', alignItems: 'start' }}>
          {/* Par équipe */}
          <section style={card} aria-labelledby="teams-title">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 id="teams-title" style={{ ...sectionTitle, flex: 1 }}>{t('Par équipe ({n})', { n: stats.teams.length })}</h2>
              <label style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '12px' }}>
                <span className="sr-only">{t('Trier les équipes')}</span>
                <select value={teamSort} onChange={(e) => setTeamSort(e.target.value as TeamSort)}
                  style={{ background: 'var(--bg-elevated)', color: 'var(--text-secondary)', border: '1px solid var(--border-default)', borderRadius: '8px', padding: '4px 6px', fontSize: '11px', fontFamily: 'inherit' }}>
                  <option value="album">{t("Ordre de l'album")}</option>
                  <option value="pct">{t('Plus avancées')}</option>
                  <option value="missing">{t('Moins de manquants')}</option>
                </select>
              </label>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
              {teams.map((tm) => (
                <ProgressLine key={tm.name} c={tm} onClick={() => openTeam(tm.name)}
                  label={<><span aria-hidden="true">{tm.flag}</span> {t(tm.name)}</>} />
              ))}
            </div>
          </section>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {/* Par type */}
            <section style={card} aria-labelledby="cat-title">
              <h2 id="cat-title" style={sectionTitle}>{t('Par type')}</h2>
              {stats.categories.map((c) => <ProgressLine key={c.category} c={c} label={t(c.label)} />)}
            </section>

            {/* Par poste */}
            {stats.positions.length > 0 && (
              <section style={card} aria-labelledby="pos-title">
                <h2 id="pos-title" style={sectionTitle}>{t('Joueurs par poste')}</h2>
                {stats.positions.map((p) => <ProgressLine key={p.position} c={p} label={t(p.position)} />)}
              </section>
            )}

            {/* Doublons */}
            <section style={card} aria-labelledby="dupes-title">
              <h2 id="dupes-title" style={sectionTitle}>{t('Doublons ({n})', { n: fmt(stats.dupes) })}</h2>
              {stats.duplicates.length === 0 ? (
                <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', margin: 0 }}>{t('Aucun doublon dans cet album.')}</p>
              ) : (
                <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '2px', maxHeight: '320px', overflowY: 'auto' }}>
                  {stats.duplicates.map(({ sticker, count }) => (
                    <li key={String(sticker.number)}>
                      <button type="button" onClick={() => goAlbum(editionId, sticker.number)} className="stats-line"
                        style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%', padding: '6px 4px', background: 'none', border: 'none', borderRadius: '8px', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left' }}>
                        <span style={{ fontSize: '10.5px', fontWeight: 700, color: 'var(--text-tertiary)', minWidth: '48px' }}>{t('n° {n}', { n: sticker.number })}</span>
                        <span style={{ fontSize: '12px', color: 'var(--text-primary)', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <span aria-hidden="true">{sticker.player?.flag}</span> {playerLabel(sticker, t) ?? t(sticker.teamName ?? '')}
                        </span>
                        <span style={{ fontSize: '12px', fontWeight: 800, color: 'var(--gold)' }}>×{count}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
