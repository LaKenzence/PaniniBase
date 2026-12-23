import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EDITIONS } from '../data/stickers';
import { useCollectionStore } from '../store';
import { useNav, paths } from '../hooks/useNav';
import { fetchPublicProfile, type PublicProfile } from '../lib/profile';
import { compareAll, type EditionComparison } from '../lib/compare';
import { Avatar, Button } from '../ui';
import type { Sticker } from '../types';
import { playerLabel, useT, useLocale, albumName } from '../i18n';

type State =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'missing' }
  | { status: 'ok'; profile: PublicProfile };

const card: React.CSSProperties = { background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', borderRadius: '16px', padding: '16px' };

const Bar: React.FC<{ value: number; total: number; color: string; label: string }> = ({ value, total, color, label }) => {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: 'var(--text-secondary)' }}>
      <span style={{ width: '44px', flexShrink: 0 }}>{label}</span>
      <div style={{ flex: 1, height: '6px', borderRadius: '3px', background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }} aria-hidden="true">
        <div style={{ width: `${pct}%`, height: '100%', background: color }} />
      </div>
      <span style={{ width: '70px', textAlign: 'right', flexShrink: 0 }}>{value}/{total} · {pct}%</span>
    </div>
  );
};

const Chips: React.FC<{ title: string; color: string; stickers: Sticker[]; editionId: string; open?: boolean }> = ({ title, color, stickers, editionId, open = true }) => {
  const t = useT();
  if (stickers.length === 0) return null;
  return (
    <details open={open} style={{ marginTop: '10px' }}>
      <summary style={{ cursor: 'pointer', fontSize: '12px', fontWeight: 700, color }}>{title} ({stickers.length})</summary>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '8px' }}>
        {stickers.map((s) => (
          <Link
            key={s.id}
            to={paths.album(editionId, s.number)}
            title={playerLabel(s, t) ?? (s.teamName ? t(s.teamName) : undefined)}
            style={{ fontSize: '11px', padding: '3px 7px', borderRadius: '6px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)', textDecoration: 'none' }}
          >
            {s.number}
          </Link>
        ))}
      </div>
    </details>
  );
};

const EditionBlock: React.FC<{ c: EditionComparison; name: string; compare: boolean }> = ({ c, name, compare }) => {
  const t = useT();
  const edition = EDITIONS.find((e) => e.id === c.editionId);
  return (
    <section style={card} aria-label={edition ? albumName(edition.label, t) : undefined}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
        <span style={{ fontSize: '18px' }}>{edition?.hostFlag}</span>
        <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>{edition ? albumName(edition.label, t) : ''}</h3>
        {compare && c.fairTrades > 0 && (
          <span style={{ marginLeft: 'auto', fontSize: '11px', fontWeight: 700, color: 'var(--gold)', background: 'rgba(201,162,39,0.1)', padding: '2px 8px', borderRadius: '999px' }}>
            {t('{n} échange possible|{n} échanges possibles', { n: c.fairTrades })}
          </span>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <Bar label={name.length > 6 ? name.slice(0, 6) + '…' : name} value={c.theirOwned} total={c.catalogued} color="var(--gold)" />
        {compare && <Bar label={t('Toi')} value={c.myOwned} total={c.catalogued} color="var(--green)" />}
      </div>
      {compare && (
        <>
          <Chips title={t('{name} peut te donner', { name })} color="var(--green)" stickers={c.theyCanGive} editionId={c.editionId} />
          <Chips title={t('Tu peux lui donner')} color="var(--gold)" stickers={c.iCanGive} editionId={c.editionId} />
          <Chips title={t("{name} l'a, pas toi", { name })} color="var(--text-secondary)" stickers={c.onlyThem} editionId={c.editionId} open={false} />
          <Chips title={t("Tu l'as, pas {name}", { name })} color="var(--text-secondary)" stickers={c.onlyMe} editionId={c.editionId} open={false} />
          <Chips title={t('Manquants des deux côtés')} color="var(--text-tertiary)" stickers={c.bothMissing} editionId={c.editionId} open={false} />
        </>
      )}
    </section>
  );
};

export const PublicProfileView: React.FC = () => {
  const t = useT();
  const locale = useLocale();
  const { username } = useNav();
  const myCollection = useCollectionStore((s) => s.collection);
  const [state, setState] = useState<State>({ status: 'loading' });
  const [copied, setCopied] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!username) return;
    let cancelled = false;
    setState({ status: 'loading' });
    fetchPublicProfile(username)
      .then((profile) => { if (!cancelled) setState(profile ? { status: 'ok', profile } : { status: 'missing' }); })
      .catch((e: Error) => { console.error('[profil]', e.message); if (!cancelled) setState({ status: 'error' }); });
    return () => { cancelled = true; };
  }, [username, attempt]);

  const profile = state.status === 'ok' ? state.profile : null;
  const iHaveSomething = Object.values(myCollection).some((e) => e.owned);
  const comparisons = useMemo(() => (profile ? compareAll(myCollection, profile.collection) : []), [profile, myCollection]);
  const theirTotal = profile ? Object.keys(profile.collection).length : 0;
  const totalTrades = comparisons.reduce((n, c) => n + c.fairTrades, 0);

  const copyLink = async () => {
    if (!profile) return;
    const url = `${window.location.origin}${paths.profile(profile.username)}`;
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { window.prompt(t('Copie ce lien :'), url); }
  };

  const center: React.CSSProperties = { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '32px', textAlign: 'center', color: 'var(--text-secondary)' };
  if (state.status === 'loading') return <div style={center} role="status">{t('Chargement du profil…')}</div>;
  if (state.status === 'error') return (
    <div style={center} role="alert">
      <p style={{ margin: 0 }}>{t('Impossible de charger ce profil, réessaie dans un instant.')}</p>
      <Button onClick={() => setAttempt((n) => n + 1)}>{t('Réessayer')}</Button>
    </div>
  );
  if (state.status === 'missing') {
    return (
      <div style={center}>
        <div style={{ fontSize: '40px', opacity: 0.4 }}>🔒</div>
        <p style={{ margin: 0 }}>{t("Ce profil n'existe pas ou n'est pas public.")}</p>
        <Link to="/" style={{ color: 'var(--gold)', fontWeight: 700 }}>{t('← Retour aux albums')}</Link>
      </div>
    );
  }

  const p = state.profile;
  return (
    <div style={{ flex: 1, overflowY: 'auto', background: 'var(--bg-base)' }}>
      <div style={{ maxWidth: '760px', margin: '0 auto', padding: '20px 16px 40px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <header style={{ ...card, display: 'flex', alignItems: 'center', gap: '14px' }}>
          <Avatar name={p.username} size={52} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)' }}>{p.username}</h1>
            <p style={{ margin: '3px 0 0', fontSize: '12px', color: 'var(--text-tertiary)' }}>
              {t('{n} sticker|{n} stickers', { n: theirTotal })} · {t('{n} album|{n} albums', { n: comparisons.filter((c) => c.theirOwned > 0).length })}
              {p.memberSince && ` · ${t('membre depuis {date}', { date: new Date(p.memberSince).toLocaleDateString(locale, { month: 'long', year: 'numeric' }) })}`}
            </p>
          </div>
          <Button variant="ghost" onClick={copyLink} style={{ padding: '8px 12px', fontSize: '12px' }}>{copied ? t('✓ Copié') : t('🔗 Partager')}</Button>
        </header>

        {iHaveSomething ? (
          <div role="status" style={{ ...card, borderColor: 'var(--border-gold)', fontSize: '13px', color: 'var(--text-primary)' }}>
            {totalTrades > 0
              ? <>🔄 {t('{n} échange un contre un possible avec {name}, détaillé album par album ci-dessous.|{n} échanges un contre un possibles avec {name}, détaillés album par album ci-dessous.', { n: totalTrades, name: p.username })}</>
              : <>{t("Aucun échange possible pour l'instant : vous n'avez pas de doublons qui manquent à l'autre.")}</>}
          </div>
        ) : (
          <div style={{ ...card, fontSize: '13px', color: 'var(--text-secondary)' }}>
            {t('Coche tes stickers dans un album pour voir ce que tu peux échanger avec {name}.', { name: p.username })}
          </div>
        )}

        {comparisons.length === 0 && <p style={{ color: 'var(--text-tertiary)', fontSize: '13px' }}>{t("{name} n'a encore aucun sticker.", { name: p.username })}</p>}
        {comparisons.map((c) => <EditionBlock key={c.editionId} c={c} name={p.username} compare={iHaveSomething} />)}
      </div>
    </div>
  );
};
