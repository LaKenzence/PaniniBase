import React, { useEffect, useState } from 'react';
import { useAuthStore } from '../store/index';
import { useMatchingStore } from '../store/matching';
import { getSticker } from '../lib/stickerIndex';
import { CONTACT_MAX, contactHref, type MatchEntry, type TradeMatch } from '../lib/tradeMatching';
import { EDITIONS } from '../data/stickers';
import { Button } from '../ui';
import { playerLabel, useT, albumName } from '../i18n';

const card: React.CSSProperties = {
  background: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '16px',
};
const inputStyle: React.CSSProperties = {
  flex: 1, minWidth: 0, padding: '11px 14px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.1)',
  background: 'rgba(255,255,255,0.04)', color: 'var(--text-primary)', fontSize: '13px', outline: 'none', fontFamily: 'inherit',
};

const editionYear = (id: string) => EDITIONS.find((e) => e.id === id)?.year ?? id;

/** Pastille compacte : drapeau, joueur (ou équipe) et code. */
const Pill: React.FC<{ entry: MatchEntry; color: string }> = ({ entry, color }) => {
  const t = useT();
  const s = getSticker(entry.editionId, entry.number);
  const label = (s && playerLabel(s, t)) ?? (s?.teamName ? t(s.teamName) : `#${entry.number}`);
  return (
    <span
      title={`${editionYear(entry.editionId)} · #${entry.number}`}
      style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '4px 9px', borderRadius: '8px', fontSize: '11px', background: `${color}12`, border: `1px solid ${color}33`, color: 'var(--text-secondary)', maxWidth: '100%' }}
    >
      {s?.player?.flag && <span aria-hidden>{s.player.flag}</span>}
      <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
      <span style={{ color: 'var(--text-tertiary)', flexShrink: 0 }}>{editionYear(entry.editionId)} #{entry.number}</span>
    </span>
  );
};

const PillList: React.FC<{ title: string; entries: MatchEntry[]; color: string }> = ({ title, entries, color }) => (
  <div>
    <p style={{ fontSize: '11px', fontWeight: 700, color, margin: '0 0 6px' }}>{title} ({entries.length})</p>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
      {entries.map((e) => <Pill key={`${e.editionId}-${e.number}`} entry={e} color={color} />)}
    </div>
  </div>
);

const MatchCard: React.FC<{ match: TradeMatch }> = ({ match }) => {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const href = match.contact ? contactHref(match.contact) : null;

  const copyContact = async () => {
    if (!match.contact) return;
    try {
      await navigator.clipboard.writeText(match.contact);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(t('Copie ce contact :'), match.contact);
    }
  };

  return (
    <div style={{ ...card, padding: 0, overflow: 'hidden' }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 16px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit' }}
      >
        <span aria-hidden style={{ fontSize: '22px' }}>👤</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)' }}>{match.username ?? t('Collectionneur')}</span>
          <span style={{ display: 'block', fontSize: '11px', color: 'var(--text-tertiary)', marginTop: '2px' }}>
            <span style={{ color: 'var(--green)' }}>{t('te donne {n}', { n: match.theyGive.length })}</span>
            {' · '}
            <span style={{ color: 'var(--gold)' }}>{t('tu lui donnes {n}', { n: match.iGive.length })}</span>
          </span>
        </span>
        <span style={{ fontSize: '11px', fontWeight: 800, color: '#000', background: 'var(--gold)', borderRadius: '8px', padding: '4px 8px', whiteSpace: 'nowrap' }}>
          {t('{n} échange|{n} échanges', { n: match.fairTrades })}
        </span>
        <span aria-hidden style={{ color: 'var(--text-tertiary)', fontSize: '12px' }}>{open ? '▴' : '▾'}</span>
      </button>

      {open && (
        <div style={{ padding: '0 16px 16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <PillList title={t('Ses doublons qui te manquent')} entries={match.theyGive} color="#2ECC71" />
          <PillList title={t('Tes doublons qui lui manquent')} entries={match.iGive} color="#C9A227" />
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px', borderRadius: '10px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
            {match.contact ? (
              <>
                <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{t('Contact')}</span>
                {href
                  ? <a href={href} target="_blank" rel="noopener noreferrer" style={{ flex: 1, minWidth: 0, fontSize: '13px', fontWeight: 600, color: 'var(--gold)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{match.contact}</a>
                  : <span style={{ flex: 1, minWidth: 0, fontSize: '13px', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{match.contact}</span>}
                <Button variant="ghost" onClick={copyContact} style={{ padding: '6px 10px', fontSize: '11px' }}>{copied ? t('✓ Copié') : t('Copier')}</Button>
              </>
            ) : (
              <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{t("Ce collectionneur n'a pas laissé de contact.")}</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

/** Onglet « Suggestions » de la page Échanges : inscription et collectionneurs compatibles. */
export const TradeMatches: React.FC = () => {
  const t = useT();
  const userId = useAuthStore((s) => s.user?.id ?? null);
  const { optedIn, contact, matches, loading, error, loadStatus, saveOptIn, optOut, findMatches } = useMatchingStore();
  const [contactInput, setContactInput] = useState('');
  const [edition, setEdition] = useState<string>('');
  const [searched, setSearched] = useState(false);
  const [editingContact, setEditingContact] = useState(false);

  useEffect(() => {
    if (userId) void loadStatus(userId);
  }, [userId, loadStatus]);

  useEffect(() => { setContactInput(contact); }, [contact]);

  useEffect(() => {
    if (!optedIn) return;
    setSearched(false);
    void findMatches(edition || null).then(() => setSearched(true));
  }, [optedIn, edition, findMatches]);

  if (optedIn === null) {
    return <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', textAlign: 'center' }}>{t('Chargement…')}</p>;
  }

  const contactField = (
    <div style={{ display: 'flex', gap: '8px' }}>
      <input
        value={contactInput}
        onChange={(e) => setContactInput(e.target.value)}
        maxLength={CONTACT_MAX}
        aria-label={t('Contact visible par les collectionneurs compatibles')}
        placeholder={t('Instagram, Discord, email… (facultatif)')}
        style={inputStyle}
      />
    </div>
  );

  if (!optedIn) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={card}>
          <h2 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px' }}>{t('🤝 Trouve des collectionneurs compatibles')}</h2>
          <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', lineHeight: 1.6, margin: '0 0 14px' }}>
            {t("On compare tes doublons et tes manquants avec ceux des autres inscrits, et on te propose les personnes avec qui l'échange marche dans les deux sens. Ta collection reste privée : les autres ne voient que les stickers que vous pouvez échanger, ton pseudo et le contact que tu laisses ici.")}
          </p>
          {contactField}
          <Button block disabled={loading} onClick={() => void saveOptIn(contactInput)} style={{ marginTop: '10px' }}>
            {loading ? '…' : t('Activer la mise en relation')}
          </Button>
          {error && <p role="alert" style={{ fontSize: '12px', color: '#ff7675', textAlign: 'center', margin: '10px 0 0' }}>{t("Impossible d'activer pour l'instant, réessaie dans un instant.")}</p>}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ ...card, display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', color: 'var(--green)', fontWeight: 700 }}>{t('● Mise en relation active')}</span>
          <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {contact ? t('Contact : {contact}', { contact }) : t('Aucun contact')}
          </span>
          <Button variant="ghost" onClick={() => setEditingContact((v) => !v)} style={{ padding: '5px 10px', fontSize: '11px' }}>
            {editingContact ? t('Fermer') : t('Modifier')}
          </Button>
          <Button variant="danger" disabled={loading} onClick={() => void optOut()} style={{ padding: '5px 10px', fontSize: '11px' }}>
            {t('Me retirer')}
          </Button>
        </div>
        {editingContact && (
          <>
            {contactField}
            <Button disabled={loading} onClick={() => void saveOptIn(contactInput).then((ok) => ok && setEditingContact(false))}>{t('Enregistrer le contact')}</Button>
          </>
        )}
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--text-tertiary)' }}>
          {t('Album')}
          <select
            value={edition}
            onChange={(e) => setEdition(e.target.value)}
            style={{ ...inputStyle, flex: 1, padding: '8px 10px' }}
          >
            <option value="">{t('Tous mes albums')}</option>
            {EDITIONS.map((e) => <option key={e.id} value={e.id}>{albumName(e.label, t)}</option>)}
          </select>
          <Button variant="ghost" disabled={loading} onClick={() => void findMatches(edition || null)} style={{ padding: '8px 12px', fontSize: '12px' }} aria-label={t('Actualiser les suggestions')}>↻</Button>
        </label>
      </div>

      {error && <p role="alert" style={{ fontSize: '12px', color: '#ff7675', textAlign: 'center', margin: 0 }}>{t('Impossible de charger les suggestions, réessaie dans un instant.')}</p>}

      {loading && matches.length === 0 && <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', textAlign: 'center' }}>{t('Recherche des échanges…')}</p>}

      {searched && !loading && !error && matches.length === 0 && (
        <div style={{ ...card, textAlign: 'center' }}>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 6px' }}>{t("Aucun échange possible pour l'instant.")}</p>
          <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', lineHeight: 1.6, margin: 0 }}>
            {t("Indique tes doublons dans l'album (fiche du sticker, compteur de doublons) : ce sont eux qu'on propose aux autres. Les suggestions apparaissent dès qu'un autre inscrit a des doublons qui te manquent et qu'il lui manque les tiens.")}
          </p>
        </div>
      )}

      {matches.map((m, i) => <MatchCard key={`${m.username ?? 'anon'}-${i}`} match={m} />)}
    </div>
  );
};
