import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ChallengeTabs } from '../components/ChallengeTabs';
import { paths } from '../hooks/useNav';
import { useT } from '../i18n';
import {
  fillTeam, FORMATIONS, LINE_POSITION, LINES, lineupPath, myTeam, ownedPlayers, parseLineup, positionOf,
  stickerYear, teamStickers, type Formation, type Slot, type Team,
} from '../lib/lineup';
import { renderLineupImage } from '../lib/lineupImage';
import { markImageBroken, useStickerImage } from '../lib/photos';
import { fold } from '../lib/text';
import { useAuthStore, useCollectionStore } from '../store';
import { useLineupStore } from '../store/lineup';
import type { Sticker } from '../types';
import { Button, Overlay } from '../ui';

const Face: React.FC<{ sticker: Sticker; size: number | string }> = ({ sticker, size }) => {
  const image = useStickerImage(sticker);
  return (
    <span aria-hidden="true" style={{ width: size, aspectRatio: '1', flexShrink: 0, borderRadius: '50%', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-elevated)', border: '2px solid var(--gold)', fontSize: '24px' }}>
      {image
        ? <img src={image} alt="" onError={() => markImageBroken(image)} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} />
        : sticker.player?.flag}
    </span>
  );
};

/** Terrain : l'attaque en haut, le gardien en bas. Sans onSlot, il est en lecture seule. */
const Pitch: React.FC<{ team: Team; onSlot?: (slot: Slot) => void }> = ({ team, onSlot }) => {
  const t = useT();
  return (
    <div style={{ position: 'relative', borderRadius: '18px', overflow: 'hidden', padding: '18px 6px', display: 'flex', flexDirection: 'column', gap: '16px', background: 'repeating-linear-gradient(180deg, #166534 0 64px, #14532d 64px 128px)', border: '1px solid var(--border-default)' }}>
      <div aria-hidden="true" style={{ position: 'absolute', inset: '8px', border: '2px solid rgba(255,255,255,0.22)', borderRadius: '10px', pointerEvents: 'none' }} />
      <div aria-hidden="true" style={{ position: 'absolute', left: '28%', right: '28%', bottom: '8px', height: '20%', border: '2px solid rgba(255,255,255,0.22)', borderBottom: 'none', pointerEvents: 'none' }} />
      {[...LINES].reverse().map((line) => (
        <div key={line} style={{ position: 'relative', display: 'flex', justifyContent: 'space-around' }}>
          {team[line].map((slot) => {
            const s = slot.sticker;
            const position = t(LINE_POSITION[line]);
            const content = (
              <>
                {s ? <Face sticker={s} size="clamp(46px, 14vw, 64px)" /> : (
                  <span aria-hidden="true" style={{ width: 'clamp(46px, 14vw, 64px)', aspectRatio: '1', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px', color: '#fff', background: 'rgba(7,12,24,0.35)', border: '2px dashed rgba(255,255,255,0.5)' }}>{onSlot ? '+' : ''}</span>
                )}
                <span style={{ width: '100%', fontSize: '11px', fontWeight: 700, color: '#fff', textAlign: 'center', lineHeight: 1.2, textShadow: '0 1px 3px rgba(0,0,0,0.8)', overflowWrap: 'anywhere' }}>{s ? s.player!.name : position}</span>
                {s && <span style={{ fontSize: '11px', fontWeight: 700, color: '#FFE08A', textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}>{stickerYear(s)}</span>}
              </>
            );
            const style: React.CSSProperties = { flex: '1 1 0', minWidth: 0, maxWidth: '110px', padding: '2px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', fontFamily: 'inherit' };
            return onSlot ? (
              <button
                key={slot.index}
                onClick={() => onSlot(slot)}
                aria-label={s ? t('{position} : {name}, {year}. Changer', { position, name: s.player!.name, year: stickerYear(s) }) : t('Choisir : {position}', { position })}
                style={{ ...style, background: 'none', border: 'none', cursor: 'pointer' }}
              >{content}</button>
            ) : <div key={slot.index} style={style}>{content}</div>;
          })}
        </div>
      ))}
    </div>
  );
};

const PICKER_LIMIT = 60;

const Picker: React.FC<{ slot: Slot; team: Team; players: Sticker[]; onPick: (id: string | null) => void; onClose: () => void }> = ({ slot, team, players, onPick, onClose }) => {
  const t = useT();
  const [query, setQuery] = useState('');
  const [anyPosition, setAnyPosition] = useState(false);
  const wanted = LINE_POSITION[slot.line];
  const position = t(wanted);
  // Un joueur ne peut être aligné qu'une fois, même avec deux stickers d'années différentes
  const used = new Set(teamStickers(team).filter((s) => s.id !== slot.sticker?.id).map((s) => s.player!.playerKey));
  const q = fold(query.trim());
  const list = players.filter((s) => {
    const p = positionOf(s);
    return !used.has(s.player!.playerKey)
      && (anyPosition || !p || p === wanted)
      && (!q || fold(`${s.player!.name} ${t(s.player!.nationality)} ${stickerYear(s)}`).includes(q));
  });
  // Poste inconnu : en bas de liste
  const sorted = [...list].sort((a, b) => Number(!positionOf(a)) - Number(!positionOf(b)));
  return (
    <Overlay onClose={onClose} label={t('Choisir : {position}', { position })} placement="bottom">
      <div style={{ width: '100%', maxWidth: '560px', margin: '0 auto', height: '80vh', display: 'flex', flexDirection: 'column', background: 'var(--bg-card)', borderRadius: '20px 20px 0 0', border: '1px solid var(--border-default)', borderBottom: 'none' }}>
        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px', borderBottom: '1px solid var(--border-subtle)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '16px', fontWeight: 800, margin: 0 }}>{position}</h2>
            <Button variant="ghost" onClick={onClose} style={{ padding: '7px 12px', fontSize: '12px' }}>{t('Fermer')}</Button>
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('Joueur, pays ou année')}
            aria-label={t('Joueur, pays ou année')}
            style={{ padding: '11px 14px', borderRadius: '12px', border: '1px solid var(--border-default)', background: 'var(--bg-base)', color: 'var(--text-primary)', fontSize: '16px', fontFamily: 'inherit' }}
          />
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)', cursor: 'pointer' }}>
            <input type="checkbox" checked={anyPosition} onChange={(e) => setAnyPosition(e.target.checked)} style={{ width: '18px', height: '18px', accentColor: '#C9A227' }} />
            {t('Montrer tous les postes')}
          </label>
          {slot.sticker && <Button variant="danger" onClick={() => onPick(null)}>{t('Retirer {name}', { name: slot.sticker.player!.name })}</Button>}
        </div>
        <ul style={{ flex: 1, overflowY: 'auto', listStyle: 'none', margin: 0, padding: '8px' }}>
          {sorted.length === 0 && <li style={{ padding: '28px 16px', textAlign: 'center', fontSize: '13px', lineHeight: 1.6, color: 'var(--text-secondary)' }}>{t('Aucun de tes stickers ne correspond. Coche-en dans tes albums, ou montre tous les postes.')}</li>}
          {sorted.slice(0, PICKER_LIMIT).map((s) => {
            const p = positionOf(s);
            return (
              <li key={s.id}>
                <button onClick={() => onPick(s.id)} aria-pressed={s.id === slot.sticker?.id} className="stats-line" style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '8px', borderRadius: '12px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', color: 'var(--text-primary)' }}>
                  <Face sticker={s} size="44px" />
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: '14px', fontWeight: 700 }}>{s.player!.name}</span>
                    <span style={{ display: 'block', fontSize: '12px', color: 'var(--text-secondary)' }}>{s.player!.flag} {t(s.player!.nationality)} · {p ? t(p) : t('Poste inconnu')}</span>
                  </span>
                  <span style={{ fontSize: '14px', fontWeight: 800, color: 'var(--gold)' }}>{stickerYear(s)}</span>
                </button>
              </li>
            );
          })}
          {sorted.length > PICKER_LIMIT && <li style={{ padding: '14px', textAlign: 'center', fontSize: '12px', color: 'var(--text-secondary)' }}>{t('Encore {n} joueur : précise ta recherche.|Encore {n} joueurs : précise ta recherche.', { n: sorted.length - PICKER_LIMIT })}</li>}
        </ul>
      </div>
    </Overlay>
  );
};

const Page: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0, overflow: 'hidden' }}>
    <ChallengeTabs />
    <div style={{ flex: 1, overflowY: 'auto' }}>
      <div style={{ maxWidth: '560px', margin: '0 auto', padding: '18px 16px 40px', display: 'flex', flexDirection: 'column', gap: '14px' }}>{children}</div>
    </div>
  </div>
);

const text: React.CSSProperties = { margin: 0, fontSize: '13px', lineHeight: 1.6, color: 'var(--text-secondary)' };

export const LineupView: React.FC = () => {
  const t = useT();
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const received = useMemo(() => parseLineup(search), [search]);
  const collection = useCollectionStore((s) => s.collection);
  const username: string = useAuthStore((s) => s.user?.user_metadata?.username) ?? '';
  const { formation, picks, setFormation, pick, setPicks, clear } = useLineupStore();

  const players = useMemo(() => ownedPlayers(collection), [collection]);
  const team = useMemo(() => myTeam(formation, picks, collection), [formation, picks, collection]);
  const count = teamStickers(team).length;

  const [editing, setEditing] = useState<Slot | null>(null);
  const [typedPseudo, setPseudo] = useState<string | null>(null);
  const pseudo = typedPseudo ?? username; // le compte peut arriver après l'affichage
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(null), 2500);
    return () => clearTimeout(timer);
  }, [status]);

  if (received) {
    return (
      <Page>
        <h2 style={{ fontSize: '20px', fontWeight: 800, margin: 0 }}>{received.pseudo ? t('Le onze de {pseudo}', { pseudo: received.pseudo }) : t('Un onze de légende')} · {received.formation}</h2>
        <Pitch team={received.team} />
        <p style={text}>{t('Tu ferais mieux ? Compose ton onze avec les stickers que tu possèdes, toutes Coupes du Monde confondues.')}</p>
        <Button onClick={() => navigate(paths.lineup())}>{t('⭐ Composer mon onze')}</Button>
      </Page>
    );
  }

  if (players.length === 0) {
    return (
      <Page>
        <div style={{ textAlign: 'center', padding: '40px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '14px' }}>
          <span aria-hidden="true" style={{ fontSize: '48px' }}>⭐</span>
          <h2 style={{ fontSize: '18px', fontWeight: 800, margin: 0 }}>{t('Ton onze de légende')}</h2>
          <p style={text}>{t('Ici, tu alignes seulement les joueurs que tu possèdes, de 1970 à 2026. Coche tes premiers stickers dans un album, puis reviens composer ton équipe.')}</p>
          <Button onClick={() => navigate(paths.home())}>{t('Choisir un album')}</Button>
        </div>
      </Page>
    );
  }

  const copyLink = async () => {
    const link = `${window.location.origin}${lineupPath(formation, team, pseudo)}`;
    try {
      await navigator.clipboard.writeText(link);
      setStatus(t('Lien copié'));
    } catch {
      window.prompt(t('Copie ce texte :'), link);
    }
  };

  const shareImage = async () => {
    setBusy(true);
    try {
      const blob = await renderLineupImage(formation, team, pseudo);
      const file = new File([blob], 'mon-onze.png', { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], title: t('Mon onze de légende') }); } catch { /* annulé */ }
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setStatus(t('Image téléchargée'));
      }
    } catch {
      setStatus(t("Impossible de créer l'image"));
    } finally {
      setBusy(false);
    }
  };

  const fill = () => {
    const next = fillTeam(formation, picks, collection);
    setPicks(next);
    if (teamStickers(myTeam(formation, next, collection)).length < 11) setStatus(t('Il te manque des joueurs à certains postes.'));
  };

  return (
    <Page>
      <p style={text}>{t('Compose ton équipe de rêve, toutes époques confondues, avec les stickers que tu possèdes. Touche une place pour choisir un joueur.')}</p>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--text-secondary)' }}>
          {t('Formation')}
          <select value={formation} onChange={(e) => setFormation(e.target.value as Formation)} style={{ padding: '9px 10px', borderRadius: '10px', background: 'var(--bg-elevated)', color: 'var(--text-primary)', border: '1px solid var(--border-default)', fontSize: '16px', fontWeight: 700, fontFamily: 'inherit' }}>
            {Object.keys(FORMATIONS).map((f) => <option key={f}>{f}</option>)}
          </select>
        </label>
        <span style={{ marginLeft: 'auto', fontSize: '14px', fontWeight: 800, color: count === 11 ? 'var(--gold)' : 'var(--text-primary)' }}>{count}/11</span>
      </div>
      <Pitch team={team} onSlot={setEditing} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        <Button variant="ghost" onClick={fill} disabled={count === 11}>{t('🎲 Compléter au hasard')}</Button>
        <Button variant="ghost" onClick={clear} disabled={count === 0}>{t('Tout retirer')}</Button>
      </div>
      <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
        {t("Ton prénom ou pseudo (affiché sur le lien et l'image)")}
        <input value={pseudo} maxLength={40} onChange={(e) => setPseudo(e.target.value)} placeholder={t('Facultatif')} style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-default)', background: 'var(--bg-card)', color: 'var(--text-primary)', fontSize: '16px', fontFamily: 'inherit' }} />
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
        <Button onClick={shareImage} disabled={busy || count === 0}>{busy ? t('Création…') : t('🖼️ Partager en image')}</Button>
        <Button variant="ghost" onClick={copyLink} disabled={count === 0}>{t('🔗 Copier le lien')}</Button>
      </div>
      <div role="status" style={{ minHeight: '18px', fontSize: '13px', color: 'var(--green)', textAlign: 'center' }}>{status}</div>
      {editing && (
        <Picker
          slot={editing}
          team={team}
          players={players}
          onClose={() => setEditing(null)}
          onPick={(id) => { pick(editing.line, editing.index, id); setEditing(null); }}
        />
      )}
    </Page>
  );
};
