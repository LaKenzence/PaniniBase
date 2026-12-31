import React, { useEffect, useMemo, useState } from 'react';
import { useTradesStore, useCollectionStore, useAuthStore } from '../store/index';
import { useNav, paths } from '../hooks/useNav';
import { useSearchParams } from 'react-router-dom';
import type { TradeEntry } from '../store/index';
import { getSticker } from '../lib/stickerIndex';
import { collectionKey, missingByAlbum } from '../lib/collection';
import { EDITIONS, BG } from '../data/stickers';
import type { Sticker } from '../types';
import { markImageBroken, useStickerImage } from '../lib/photos';
import { TradeMatches } from '../components/TradeMatches';
import { QrCode } from '../components/QrCode';
import { playerLabel, useT } from '../i18n';
import { Button } from '../ui';

const StickerChip: React.FC<{ sticker: Sticker; tag?: string; tagColor?: string; onRemove?: () => void }> = ({ sticker, tag, tagColor, onRemove }) => {
  const t = useT();
  const bg = BG[sticker.player?.colKey ?? ''] ?? 'linear-gradient(135deg,#0d1a3a,#1a2f6b)';
  const edition = EDITIONS.find((e) => e.id === sticker.editionId);
  const image = useStickerImage(sticker);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', position: 'relative' }}>
      {/* Mini card */}
      <div style={{ width: '32px', height: '42px', borderRadius: '6px', background: bg, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,0,0,0.4)' }}>
        {image
          ? <img loading="lazy" src={image} onError={() => markImageBroken(image)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          : <span>{sticker.player?.flag}</span>
        }
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: '12px', fontWeight: 700, color: 'var(--text-primary)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {playerLabel(sticker, t) ?? t(sticker.teamName ?? '')}
        </p>
        <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', margin: '2px 0 0' }}>
          {edition?.year} · #{sticker.number}
        </p>
      </div>
      {tag && (
        <span style={{ fontSize: '10.5px', fontWeight: 700, color: tagColor ?? 'var(--gold)', background: `${tagColor ?? '#C9A227'}18`, padding: '2px 7px', borderRadius: '6px', flexShrink: 0, whiteSpace: 'nowrap' }}>
          {tag}
        </span>
      )}
      {onRemove && (
        <button onClick={onRemove} aria-label={t('Retirer')} style={{ width: '20px', height: '20px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-tertiary)', fontSize: '12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>×</button>
      )}
    </div>
  );
};

/** Un album presque vide a des centaines de manquants : on n'en affiche qu'une partie. */
const MAX_SHOWN = 100;
const MoreCount: React.FC<{ hidden: number }> = ({ hidden }) => {
  const t = useT();
  if (hidden <= 0) return null;
  return <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', textAlign: 'center', margin: '6px 0' }}>{t('… et {n} autre|… et {n} autres', { n: hidden })}</p>;
};

export const TradeView: React.FC<{ onSignIn: () => void }> = ({ onSignIn }) => {
  const t = useT();
  const { user } = useAuthStore();
  const { myTrade, shareToken, loading, loadMyTrade, saveTrade, fetchTradeByToken } = useTradesStore();
  const [searchParams] = useSearchParams();
  const urlCode = searchParams.get('code');
  const { collection } = useCollectionStore();
  const { goHome } = useNav();

  const [tokenInput, setTokenInput]   = useState('');
  const [fetchedTrade, setFetchedTrade] = useState<{ have: TradeEntry[]; want: TradeEntry[]; username?: string } | null>(null);
  const [fetching, setFetching]       = useState(false);
  const [copied, setCopied]           = useState(false);
  const [saved, setSaved]             = useState(false);
  const [saveError, setSaveError]     = useState(false);
  const [notFound, setNotFound]       = useState(false);
  const [activeTab, setActiveTab]     = useState<'my' | 'match' | 'find'>('my');

  const dupStickers = useMemo(() => Object.values(collection)
    .filter((e) => e.owned && e.duplicates > 0)
    .flatMap((e) => {
      const s = getSticker(e.stickerEditionId, e.stickerNumber);
      return s ? [s] : [];
    }), [collection]);

  // Seulement les albums commencés, le plus rempli d'abord : chercher les manquants
  // d'un album que l'on ne collectionne pas n'a pas de sens.
  const wantedAlbums = useMemo(() => missingByAlbum(collection), [collection]);
  const missingCount = wantedAlbums.reduce((sum, a) => sum + a.missing.length, 0);
  const missingKeys = useMemo(() => new Set(wantedAlbums.flatMap((a) => a.missing.map((s) => collectionKey(s.editionId, s.number)))), [wantedAlbums]);
  const [pickedAlbum, setPickedAlbum] = useState<string | null>(null);
  const wantAlbum = wantedAlbums.find((a) => a.editionId === pickedAlbum) ?? wantedAlbums[0];

  const [haveList, setHaveList] = useState<TradeEntry[]>([]);
  const [wantList, setWantList] = useState<TradeEntry[]>([]);

  useEffect(() => {
    if (user) loadMyTrade();
  }, [user, loadMyTrade]);

  useEffect(() => {
    if (myTrade) { setHaveList(myTrade.have); setWantList(myTrade.want); }
  }, [myTrade]);

  const getStickerFromEntry = (entry: TradeEntry) => getSticker(entry.editionId, entry.number);

  const handleSave = async () => {
    const ok = await saveTrade(haveList, wantList);
    setSaveError(!ok);
    if (!ok) return;
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const shareUrl = `${window.location.origin}${paths.trade(shareToken)}`;
  const [showQr, setShowQr] = useState(false);
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const handleShare = async () => {
    try {
      await navigator.share({ title: t('Mon annonce d’échange PaniniBase'), text: t('Mes doubles et ce que je cherche :'), url: shareUrl });
    } catch {
      // partage annulé par l'utilisateur : rien à faire
    }
  };

  const handleCopyLink = async () => {
    const url = shareUrl;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt(t('Copie ce lien :'), url);
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const fetchToken = async (token: string) => {
    if (!token.trim()) return;
    setFetching(true);
    setNotFound(false);
    const result = await fetchTradeByToken(token.trim());
    setFetchedTrade(result);
    setNotFound(!result);
    setFetching(false);
  };
  const handleFetch = () => fetchToken(tokenInput);

  // Code reçu via un lien partagé (/echanges?code=CODE)
  useEffect(() => {
    if (!user || !urlCode) return;
    setActiveTab('find');
    setTokenInput(urlCode);
    fetchToken(urlCode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, urlCode]);

  // Not logged in
  if (!user) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '32px', textAlign: 'center', background: 'var(--bg-base)' }}>
        <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: 'rgba(201,162,39,0.1)', border: '2px solid rgba(201,162,39,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px', margin: '0 auto 20px' }}>🔄</div>
        <h2 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '10px' }}>{t('Mode Échange')}</h2>
        <p style={{ fontSize: '13px', color: 'var(--text-tertiary)', lineHeight: 1.7, marginBottom: '24px', maxWidth: '280px' }}>
          {urlCode
            ? t("Connecte-toi pour voir l'annonce d'échange qu'on t'a partagée.")
            : t("Connecte-toi pour partager tes doublons et trouver les stickers qu'il te manque.")}
        </p>
        <Button onClick={onSignIn} style={{ marginBottom: '10px' }}>{t('Connexion')}</Button>
        <button onClick={goHome} style={{ padding: '10px 20px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)', fontSize: '13px', cursor: 'pointer' }}>
          {t('← Retour')}
        </button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', background: 'var(--bg-base)' }}>
      {/* Header */}
      <div style={{ flexShrink: 0, padding: '14px 20px 0', background: 'var(--bg-card)', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
          <h1 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)' }}>{t('🔄 Échanges')}</h1>
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px', fontSize: '11px', color: 'var(--text-tertiary)' }}>
            <span style={{ color: 'var(--green)', fontWeight: 600 }}>{t('{n} doublon|{n} doublons', { n: dupStickers.length })}</span>
            <span>·</span>
            <span style={{ color: 'var(--red)', fontWeight: 600 }}>{t('{n} manquant|{n} manquants', { n: missingCount })}</span>
          </div>
        </div>
        {/* Tabs */}
        <div style={{ display: 'flex', gap: '2px' }}>
          {([
            { key: 'my', label: t('📋 Mon annonce') },
            { key: 'match', label: t('🤝 Suggestions') },
            { key: 'find', label: t('🔍 Trouver un échange') },
          ] as const).map(({ key, label }) => (
            <button key={key} onClick={() => setActiveTab(key)} style={{ padding: '8px 14px', fontSize: '12px', fontWeight: activeTab === key ? 700 : 400, color: activeTab === key ? 'var(--text-primary)' : 'var(--text-tertiary)', background: 'none', border: 'none', cursor: 'pointer', borderBottom: `2px solid ${activeTab === key ? 'var(--gold)' : 'transparent'}`, transition: 'all 0.15s' }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>

        {/* ── MON ANNONCE ── */}
        {activeTab === 'my' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            {/* Have */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid rgba(46,204,113,0.15)', borderRadius: '16px', overflow: 'hidden' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--green)' }} />
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--green)' }}>{t("J'ai à échanger")}</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>({haveList.length})</span>
                </div>
                <button
                  onClick={() => setHaveList(dupStickers.map((s) => ({ editionId: s.editionId, number: s.number })))}
                  style={{ fontSize: '11px', color: 'var(--text-tertiary)', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '6px', padding: '3px 8px', cursor: 'pointer' }}
                >
                  {t('↺ Sync doublons')}
                </button>
              </div>
              <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '200px', overflowY: 'auto' }}>
                {haveList.length === 0 ? (
                  <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', fontStyle: 'italic', textAlign: 'center', padding: '12px 0' }}>{t('Aucun sticker — clique sur « Sync doublons »')}</p>
                ) : haveList.map((entry) => {
                  const s = getStickerFromEntry(entry);
                  if (!s) return null;
                  return <StickerChip key={`${entry.editionId}-${entry.number}`} sticker={s} onRemove={() => setHaveList((l) => l.filter((e) => !(e.editionId === entry.editionId && String(e.number) === String(entry.number))))} />;
                })}
              </div>
            </div>

            {/* Want */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid rgba(231,76,60,0.15)', borderRadius: '16px', overflow: 'hidden' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--red)' }} />
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--red)' }}>{t('Je recherche')}</span>
                  <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>({wantList.length})</span>
                </div>
{wantAlbum && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {wantedAlbums.length > 1 && (
                      <select
                        value={wantAlbum.editionId}
                        onChange={(e) => setPickedAlbum(e.target.value)}
                        aria-label={t('Album des manquants')}
                        style={{ fontSize: '12px', color: 'var(--text-secondary)', background: 'var(--bg-elevated)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '6px', padding: '5px 6px', fontFamily: 'inherit' }}
                      >
                        {wantedAlbums.map((a) => (
                          <option key={a.editionId} value={a.editionId}>{EDITIONS.find((e) => e.id === a.editionId)?.year} ({a.missing.length})</option>
                        ))}
                      </select>
                    )}
                    <button
                      onClick={() => setWantList((l) => [
                        ...l.filter((e) => e.editionId !== wantAlbum.editionId),
                        ...wantAlbum.missing.map((s) => ({ editionId: s.editionId, number: s.number })),
                      ])}
                      style={{ fontSize: '11px', color: 'var(--text-secondary)', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '6px', padding: '6px 8px', cursor: 'pointer' }}
                    >
                      {t('↺ Sync manquants')}
                    </button>
                  </div>
                )}
              </div>
              <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '200px', overflowY: 'auto' }}>
                {wantList.length === 0 ? (
                  <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', fontStyle: 'italic', textAlign: 'center', padding: '12px 0' }}>{wantAlbum ? t('Aucun sticker recherché') : t('Coche d’abord des stickers dans un album : ses manquants apparaîtront ici.')}</p>
                ) : wantList.slice(0, MAX_SHOWN).map((entry) => {
                  const s = getStickerFromEntry(entry);
                  if (!s) return null;
                  return <StickerChip key={`${entry.editionId}-${entry.number}`} sticker={s} onRemove={() => setWantList((l) => l.filter((e) => !(e.editionId === entry.editionId && String(e.number) === String(entry.number))))} />;
                })}
                <MoreCount hidden={wantList.length - MAX_SHOWN} />
              </div>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                onClick={handleSave}
                disabled={loading}
                style={{ padding: '13px', borderRadius: '12px', background: saved ? 'rgba(46,204,113,0.15)' : 'var(--gold)', color: saved ? 'var(--green)' : '#000', fontWeight: 800, fontSize: '14px', border: saved ? '1px solid #2ECC71' : 'none', cursor: 'pointer', transition: 'all 0.2s' }}
              >
                {loading ? '...' : saved ? t('✓ Sauvegardé !') : t('💾 Sauvegarder mon annonce')}
              </button>
              {saveError && (
                <p role="alert" style={{ fontSize: '12px', color: '#ff7675', textAlign: 'center', margin: 0 }}>{t('Échec de la sauvegarde, réessaie dans un instant.')}</p>
              )}

              {shareToken && (
                <div style={{ padding: '14px 16px', borderRadius: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', marginBottom: '8px' }}>{t("Ton code d'échange :")}</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <code style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', background: 'rgba(201,162,39,0.08)', border: '1px solid rgba(201,162,39,0.2)', color: 'var(--gold)', fontSize: '14px', fontWeight: 700, letterSpacing: '2px' }}>
                      {shareToken}
                    </code>
                    <button
                      onClick={handleCopyLink}
                      style={{ padding: '8px 12px', borderRadius: '8px', background: copied ? 'rgba(46,204,113,0.15)' : 'rgba(255,255,255,0.06)', border: `1px solid ${copied ? 'var(--green)' : 'rgba(255,255,255,0.1)'}`, color: copied ? 'var(--green)' : 'var(--text-secondary)', fontSize: '12px', fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all 0.15s' }}
                    >
                      {copied ? t('✓ Copié') : t('🔗 Copier lien')}
                    </button>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                    <button
                      onClick={() => setShowQr((v) => !v)}
                      aria-expanded={showQr}
                      style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                    >
                      {showQr ? t('Masquer le QR code') : t('📱 Afficher le QR code')}
                    </button>
                    {canShare && (
                      <button
                        onClick={handleShare}
                        style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}
                      >
                        {t('📤 Partager')}
                      </button>
                    )}
                  </div>
                  {showQr && (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', marginTop: '14px' }}>
                      <QrCode value={shareUrl} size={180} label={t("QR code de mon annonce d'échange")} />
                      <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', textAlign: 'center', margin: 0 }}>
                        {t('Fais scanner ce code à un ami : il verra tes doubles et ce que tu cherches.')}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── SUGGESTIONS (mise en relation automatique) ── */}
        {activeTab === 'match' && <TradeMatches />}

        {/* ── TROUVER ── */}
        {activeTab === 'find' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ background: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '16px', padding: '16px' }}>
              <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', lineHeight: 1.6, marginBottom: '12px' }}>
                {t("Entre le code d'échange d'un collectionneur pour voir ses doublons et ce qu'il recherche.")}
              </p>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder={t('Code (ex: a3f9bc)')}
                  aria-label={t('Code d’échange')}
                  onKeyDown={(e) => e.key === 'Enter' && handleFetch()}
                  style={{ flex: 1, padding: '11px 14px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'var(--text-primary)', fontSize: '13px', outline: 'none' }}
                  onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--gold)')}
                  onBlur={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)')}
                />
                <button
                  onClick={handleFetch}
                  disabled={fetching}
                  style={{ padding: '11px 16px', borderRadius: '10px', background: 'var(--gold)', color: '#000', fontWeight: 700, fontSize: '13px', border: 'none', cursor: 'pointer' }}
                >
                  {fetching ? '...' : t('Voir →')}
                </button>
              </div>
            </div>

            {notFound && !fetching && (
              <p role="alert" style={{ fontSize: '12px', color: '#ff7675', textAlign: 'center', margin: 0 }}>{t('Aucune annonce trouvée pour ce code.')}</p>
            )}

            {fetchedTrade && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 16px', borderRadius: '12px', background: 'rgba(201,162,39,0.08)', border: '1px solid rgba(201,162,39,0.2)' }}>
                  <span style={{ fontSize: '20px' }}>👤</span>
                  <div>
                    <p style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>{fetchedTrade.username ?? t('Anonyme')}</p>
                    <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', margin: '2px 0 0' }}>{t('{n} doublon|{n} doublons', { n: fetchedTrade.have.length })} · {t('{n} recherché|{n} recherchés', { n: fetchedTrade.want.length })}</p>
                  </div>
                </div>

                {/* Ce qu'il propose */}
                <div style={{ background: 'var(--bg-card)', border: '1px solid rgba(46,204,113,0.15)', borderRadius: '16px', overflow: 'hidden' }}>
                  <div style={{ padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--green)' }} />
                    <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--green)' }}>{t('Propose ({n})', { n: fetchedTrade.have.length })}</span>
                  </div>
                  <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '200px', overflowY: 'auto' }}>
                    {fetchedTrade.have.slice(0, MAX_SHOWN).map((entry) => {
                      const s = getStickerFromEntry(entry);
                      if (!s) return null;
                      const iWant = missingKeys.has(collectionKey(entry.editionId, entry.number)) || wantList.some((e) => e.editionId === entry.editionId && String(e.number) === String(entry.number));
                      return <StickerChip key={`${entry.editionId}-${entry.number}`} sticker={s} tag={iWant ? t('← Tu le veux !') : undefined} tagColor="#2ECC71" />;
                    })}
                    <MoreCount hidden={fetchedTrade.have.length - MAX_SHOWN} />
                  </div>
                </div>

                {/* Ce qu'il recherche */}
                <div style={{ background: 'var(--bg-card)', border: '1px solid rgba(231,76,60,0.15)', borderRadius: '16px', overflow: 'hidden' }}>
                  <div style={{ padding: '10px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--red)' }} />
                    <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--red)' }}>{t('Recherche ({n})', { n: fetchedTrade.want.length })}</span>
                  </div>
                  <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '200px', overflowY: 'auto' }}>
                    {fetchedTrade.want.slice(0, MAX_SHOWN).map((entry) => {
                      const s = getStickerFromEntry(entry);
                      if (!s) return null;
                      const iHave = (collection[collectionKey(entry.editionId, entry.number)]?.duplicates ?? 0) > 0 || haveList.some((e) => e.editionId === entry.editionId && String(e.number) === String(entry.number));
                      return <StickerChip key={`${entry.editionId}-${entry.number}`} sticker={s} tag={iHave ? t("← Tu l'as !") : undefined} tagColor="#C9A227" />;
                    })}
                    <MoreCount hidden={fetchedTrade.want.length - MAX_SHOWN} />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
