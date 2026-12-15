import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EDITIONS } from '../data/stickers';
import { useCollectionStore } from '../store';
import { useNav, paths } from '../hooks/useNav';
import { fetchPublicProfile, type PublicProfile } from '../lib/profile';
import { compareAll, type EditionComparison } from '../lib/compare';
import { Avatar, Button } from '../ui';
import type { Sticker } from '../types';

type State =
  | { status: 'loading' }
  | { status: 'error'; message: string }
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
  if (stickers.length === 0) return null;
  return (
    <details open={open} style={{ marginTop: '10px' }}>
      <summary style={{ cursor: 'pointer', fontSize: '12px', fontWeight: 700, color }}>{title} ({stickers.length})</summary>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '8px' }}>
        {stickers.map((s) => (
          <Link
            key={s.id}
            to={paths.album(editionId, s.number)}
            title={s.player?.name ?? s.teamName}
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
  const edition = EDITIONS.find((e) => e.id === c.editionId);
  return (
    <section style={card} aria-label={edition?.label}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
        <span style={{ fontSize: '18px' }}>{edition?.hostFlag}</span>
        <h3 style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>{edition?.label}</h3>
        {compare && c.fairTrades > 0 && (
          <span style={{ marginLeft: 'auto', fontSize: '11px', fontWeight: 700, color: 'var(--gold)', background: 'rgba(201,162,39,0.1)', padding: '2px 8px', borderRadius: '999px' }}>
            {c.fairTrades} échange{c.fairTrades > 1 ? 's' : ''} possible{c.fairTrades > 1 ? 's' : ''}
          </span>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <Bar label={name.length > 6 ? name.slice(0, 6) + '…' : name} value={c.theirOwned} total={c.catalogued} color="var(--gold)" />
        {compare && <Bar label="Toi" value={c.myOwned} total={c.catalogued} color="var(--green)" />}
      </div>
      {compare && (
        <>
          <Chips title={`${name} peut te donner`} color="var(--green)" stickers={c.theyCanGive} editionId={c.editionId} />
          <Chips title={`Tu peux lui donner`} color="var(--gold)" stickers={c.iCanGive} editionId={c.editionId} />
          <Chips title={`${name} l'a, pas toi`} color="var(--text-secondary)" stickers={c.onlyThem} editionId={c.editionId} open={false} />
          <Chips title={`Tu l'as, pas ${name}`} color="var(--text-secondary)" stickers={c.onlyMe} editionId={c.editionId} open={false} />
          <Chips title="Manquants des deux côtés" color="var(--text-tertiary)" stickers={c.bothMissing} editionId={c.editionId} open={false} />
        </>
      )}
    </section>
  );
};

export const PublicProfileView: React.FC = () => {
  const { username } = useNav();
  const myCollection = useCollectionStore((s) => s.collection);
  const [state, setState] = useState<State>({ status: 'loading' });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!username) return;
    let cancelled = false;
    setState({ status: 'loading' });
    fetchPublicProfile(username)
      .then((profile) => { if (!cancelled) setState(profile ? { status: 'ok', profile } : { status: 'missing' }); })
      .catch((e: Error) => { if (!cancelled) setState({ status: 'error', message: e.message }); });
    return () => { cancelled = true; };
  }, [username]);

  const profile = state.status === 'ok' ? state.profile : null;
  const iHaveSomething = Object.values(myCollection).some((e) => e.owned);
  const comparisons = useMemo(() => (profile ? compareAll(myCollection, profile.collection) : []), [profile, myCollection]);
  const theirTotal = profile ? Object.keys(profile.collection).length : 0;
  const totalTrades = comparisons.reduce((n, c) => n + c.fairTrades, 0);

  const copyLink = async () => {
    if (!profile) return;
    const url = `${window.location.origin}${paths.profile(profile.username)}`;
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { window.prompt('Copie ce lien :', url); }
  };

  const center: React.CSSProperties = { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '12px', padding: '32px', textAlign: 'center', color: 'var(--text-secondary)' };
  if (state.status === 'loading') return <div style={center} role="status">Chargement du profil…</div>;
  if (state.status === 'error') return <div style={center} role="alert">Impossible de charger ce profil ({state.message}).</div>;
  if (state.status === 'missing') {
    return (
      <div style={center}>
        <div style={{ fontSize: '40px', opacity: 0.4 }}>🔒</div>
        <p style={{ margin: 0 }}>Ce profil n'existe pas ou n'est pas public.</p>
        <Link to="/" style={{ color: 'var(--gold)', fontWeight: 700 }}>← Retour aux albums</Link>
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
              {theirTotal} sticker{theirTotal > 1 ? 's' : ''} · {comparisons.filter((c) => c.theirOwned > 0).length} album{comparisons.filter((c) => c.theirOwned > 0).length > 1 ? 's' : ''}
              {p.memberSince && ` · membre depuis ${new Date(p.memberSince).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}`}
            </p>
          </div>
          <Button variant="ghost" onClick={copyLink} style={{ padding: '8px 12px', fontSize: '12px' }}>{copied ? '✓ Copié' : '🔗 Partager'}</Button>
        </header>

        {iHaveSomething ? (
          <div role="status" style={{ ...card, borderColor: 'var(--border-gold)', fontSize: '13px', color: 'var(--text-primary)' }}>
            {totalTrades > 0
              ? <>🔄 <strong>{totalTrades}</strong> échange{totalTrades > 1 ? 's' : ''} un contre un possible{totalTrades > 1 ? 's' : ''} avec {p.username}, détaillés album par album ci-dessous.</>
              : <>Aucun échange possible pour l'instant : vous n'avez pas de doublons qui manquent à l'autre.</>}
          </div>
        ) : (
          <div style={{ ...card, fontSize: '13px', color: 'var(--text-secondary)' }}>
            Coche tes stickers dans un album pour voir ce que tu peux échanger avec {p.username}.
          </div>
        )}

        {comparisons.length === 0 && <p style={{ color: 'var(--text-tertiary)', fontSize: '13px' }}>{p.username} n'a encore aucun sticker.</p>}
        {comparisons.map((c) => <EditionBlock key={c.editionId} c={c} name={p.username} compare={iHaveSomething} />)}
      </div>
    </div>
  );
};
