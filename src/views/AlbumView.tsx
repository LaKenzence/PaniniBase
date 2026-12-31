import React, { useState, useEffect, useCallback, useRef } from 'react';
import { EDITIONS, STICKERS_BY_EDITION } from '../data/stickers';
import { useUIStore, useCollectionStore } from '../store/index';
import { useNav } from '../hooks/useNav';
import { NotFound } from '../components/NotFound';
import { ScanMode } from '../components/ScanMode';
import { useEditionStats, useTeamStats, useFilteredStickers } from '../hooks';
import { StickerCard } from '../components/StickerCard';
import { VirtualGrid } from '../components/VirtualGrid';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { DetailPanel } from '../components/DetailPanel';
import { openShortcutsHelp } from '../components/ShortcutsHelp';
import type { AlbumFilter } from '../types';
import { playerLabel, useT, albumName } from '../i18n';

type Position = 'all' | 'Gardien' | 'Défenseur' | 'Milieu' | 'Attaquant';
type ViewMode = 'grid' | 'list';

export const AlbumView: React.FC = () => {
  const t = useT();
  const {
    albumFilter, albumSearch, albumTeamFilter,
    setAlbumFilter, setAlbumSearch, setAlbumTeamFilter, resetAlbumFilters,
  } = useUIStore();
  const { editionId: routeEditionId, selectedSticker: selectedCode, goHome, goShare, selectSticker } = useNav();
  const { isOwned, setOwned, setManyOwned } = useCollectionStore();

  const [viewMode, setViewMode]       = useState<ViewMode>('grid');
  const scrollRef = useRef<HTMLDivElement>(null);
  const isNarrow = useMediaQuery('(max-width: 640px)');
  const [posFilter, setPosFilter]     = useState<Position>('all');
  const [selected, setSelected]       = useState<Set<string>>(new Set());
  const [selectMode, setSelectMode]   = useState(false);
  const [notification, setNotification] = useState<string | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [scanOpen, setScanOpen]       = useState(false);

  const editionId = routeEditionId ?? '';
  const edition   = EDITIONS.find((e) => e.id === editionId);
  const { owned, missing, dupes, pct, total } = useEditionStats(editionId);
  const teamStats  = useTeamStats(editionId);
  const allStickers = STICKERS_BY_EDITION[editionId] ?? [];
  const filtered   = useFilteredStickers(editionId, albumFilter, albumSearch, albumTeamFilter)
    .filter((s) => posFilter === 'all' || s.player?.position === posFilter);

  const selectedSticker = selectedCode != null
    ? (allStickers.find((s) => String(s.number) === selectedCode) ?? null)
    : null;
  // Code réel du sticker sélectionné (number ou string selon l'album)
  const selectedStickerNumber = selectedSticker?.number ?? null;

  const progressColor = pct === 100 ? 'var(--gold)' : pct > 75 ? 'var(--green)' : pct > 40 ? 'var(--blue)' : 'var(--red)';

  // Les filtres (équipe, recherche…) sont propres à un album
  useEffect(() => { resetAlbumFilters(); setPosFilter('all'); setSelected(new Set()); setSelectMode(false); }, [editionId, resetAlbumFilters]);

  // ── Notification helper ──────────────────────────────────────────────────────
  const notify = (msg: string) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 2500);
  };

  // ── Raccourci clavier ────────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Espace = toggle owned sur le sticker sélectionné
      const tag = (e.target as HTMLElement).tagName;
      const typing = tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement).isContentEditable;
      if (typing && e.code !== 'Escape') return;
      if (e.code === 'Space' && selectedStickerNumber != null && !selectMode) {
        e.preventDefault();
        const cur = isOwned(editionId, selectedStickerNumber);
        setOwned(editionId, selectedStickerNumber, !cur);
        notify(cur ? t('✕ Retiré de ta collection') : t('✓ Ajouté à ta collection'));
      }
      // Escape = désélectionner / quitter mode select
      if (e.code === 'Escape') {
        if (selectMode) { setSelectMode(false); setSelected(new Set()); }
        else selectSticker(null);
      }
      // S = activer mode sélection multiple
      if (e.code === 'KeyS' && !e.ctrlKey && !e.metaKey) {
        setSelectMode((v) => !v);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [selectedStickerNumber, selectMode, editionId, isOwned, setOwned, selectSticker, scanOpen, t]);

  // ── Sélection multiple ───────────────────────────────────────────────────────
  const toggleSelect = useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleCardClick = (s: { id: string; number: string | number }) => {
    if (selectMode) {
      toggleSelect(s.id);
    } else {
      selectSticker(s.number === selectedStickerNumber ? null : s.number);
    }
  };

  const addAllSelected = () => {
    const toAdd = filtered.filter((s) => selected.has(s.id) && !isOwned(editionId, s.number)).map((s) => s.number);
    setManyOwned(editionId, toAdd, true);
    const count = toAdd.length;
    setSelected(new Set());
    setSelectMode(false);
    notify(t('✓ {n} sticker ajouté !|✓ {n} stickers ajoutés !', { n: count }));
  };

  const removeAllSelected = () => {
    const toRemove = filtered.filter((s) => selected.has(s.id) && isOwned(editionId, s.number)).map((s) => s.number);
    setManyOwned(editionId, toRemove, false);
    const count = toRemove.length;
    setSelected(new Set());
    setSelectMode(false);
    notify(t('✕ {n} sticker retiré|✕ {n} stickers retirés', { n: count }));
  };

  const selectAllFiltered = () => {
    setSelected(new Set(filtered.map((s) => s.id)));
  };

  const filterBtns: Array<{ key: AlbumFilter; label: string; color: string; count: number; bg: string }> = [
    { key: 'all',     label: t('Tous'),        color: 'var(--text-primary)', count: total, bg: 'rgba(255,255,255,0.07)' },
    { key: 'owned',   label: t('✓ Possédés'),  color: 'var(--green)', count: owned, bg: 'rgba(46,204,113,0.1)' },
    { key: 'missing', label: t('○ Manquants'), color: 'var(--red)', count: missing, bg: 'rgba(231,76,60,0.1)' },
    { key: 'dupes',   label: t('× Doublons'),  color: 'var(--gold)', count: dupes, bg: 'rgba(201,162,39,0.1)' },
  ];

  const positions: Array<{ key: Position; label: string; icon: string }> = [
    { key: 'all',       label: t('Tous'),       icon: '👥' },
    { key: 'Gardien',   label: t('Gardiens'),   icon: '🧤' },
    { key: 'Défenseur', label: t('Défenseurs'), icon: '🛡️' },
    { key: 'Milieu',    label: t('Milieux'),    icon: '⚡' },
    { key: 'Attaquant', label: t('Attaquants'), icon: '🎯' },
  ];

  // Sur téléphone, équipe et position sont repliées pour laisser la place aux stickers
  const showFilters = !isNarrow || filtersOpen;
  const extraFilters = (posFilter !== 'all' ? 1 : 0) + (albumTeamFilter ? 1 : 0);

  if (!edition) return <NotFound message={t("Cet album n'existe pas.")} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden', position: 'relative' }}>

      {/* ── Notification toast ── */}
      {notification && (
        <div style={{
          position: 'absolute', top: '12px', left: '50%', transform: 'translateX(-50%)',
          zIndex: 50, padding: '8px 16px', borderRadius: '20px',
          background: 'var(--bg-card)', border: '1px solid rgba(201,162,39,0.4)',
          color: 'var(--gold)', fontSize: '12px', fontWeight: 600,
          boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
          animation: 'fadeIn 0.2s ease',
          whiteSpace: 'nowrap',
        }}>
          {notification}
        </div>
      )}

      {/* ── Header ── */}
      <div className="album-header" style={{ flexShrink: 0, padding: isNarrow ? '8px 12px' : '12px 16px', background: 'var(--bg-card)', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>

        {/* Title row */}
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: isNarrow ? '8px' : '10px', marginBottom: isNarrow ? '8px' : '12px' }}>
          <button onClick={goHome} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '5px 10px', borderRadius: '8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-secondary)', fontSize: '11px', cursor: 'pointer', whiteSpace: 'nowrap' }}>
            {t('← Albums')}
          </button>
          <span style={{ fontSize: '18px' }}>{edition.hostFlag}</span>
          <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)' }}>{albumName(edition.label, t)}</span>
          <div style={{ marginLeft: 'auto', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px' }}>
            {/* Scan rapide */}
            <button
              onClick={() => setScanOpen(true)}
              aria-label={t('Ouvrir le scan rapide')}
              title={t('Cocher vite en ouvrant tes pochettes')}
              style={{ padding: '4px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: 700, background: 'rgba(201,162,39,0.08)', border: '1px solid rgba(201,162,39,0.3)', color: 'var(--gold)', cursor: 'pointer' }}
            >
              {t('⚡ Scan')}
            </button>
            {/* Partager manquants et doubles */}
            <button
              onClick={() => goShare(editionId)}
              style={{ padding: '4px 10px', borderRadius: '8px', fontSize: '11px', fontWeight: 700, background: 'rgba(201,162,39,0.12)', border: '1px solid rgba(201,162,39,0.35)', color: 'var(--gold)', cursor: 'pointer' }}
              title={t('Partager mes manquants et mes doubles')}
            >
              {t('📤 Partager')}
            </button>
            {/* Sélection multiple toggle */}
            <button
              onClick={() => { setSelectMode((v) => !v); setSelected(new Set()); }}
              style={{
                padding: '4px 10px', borderRadius: '8px', fontSize: '11px',
                background: selectMode ? 'rgba(201,162,39,0.15)' : 'rgba(255,255,255,0.05)',
                border: `1px solid ${selectMode ? 'rgba(201,162,39,0.4)' : 'rgba(255,255,255,0.08)'}`,
                color: selectMode ? 'var(--gold)' : 'var(--text-tertiary)', cursor: 'pointer', transition: 'all 0.15s',
              }}
              title={t('Mode sélection multiple (raccourci: S)')}
            >
              {t('☑ Sélection')}
            </button>
            {/* View mode */}
            <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '2px', gap: '2px' }}>
              {(['grid', 'list'] as ViewMode[]).map((m) => (
                <button key={m} onClick={() => setViewMode(m)} style={{ padding: '4px 8px', borderRadius: '6px', fontSize: '13px', background: viewMode === m ? 'rgba(255,255,255,0.1)' : 'transparent', border: 'none', cursor: 'pointer', color: viewMode === m ? 'var(--text-primary)' : 'var(--text-tertiary)' }}>
                  {m === 'grid' ? '⊞' : '☰'}
                </button>
              ))}
            </div>
            <span style={{ fontSize: '11px', fontWeight: 800, color: progressColor }}>{pct}%</span>
          </div>
        </div>

        {/* Barre sélection multiple */}
        {selectMode && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px', padding: '8px 12px', borderRadius: '10px', background: 'rgba(201,162,39,0.06)', border: '1px solid rgba(201,162,39,0.2)' }}>
            <span style={{ fontSize: '11px', color: 'var(--gold)', fontWeight: 600 }}>
              {t('{n} sélectionné|{n} sélectionnés', { n: selected.size })}
            </span>
            <button onClick={selectAllFiltered} style={{ padding: '3px 8px', borderRadius: '6px', fontSize: '11px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-secondary)', cursor: 'pointer' }}>
              {t('Tout sélectionner ({n})', { n: filtered.length })}
            </button>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: '6px' }}>
              <button
                onClick={addAllSelected}
                disabled={selected.size === 0}
                style={{ padding: '5px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: 700, background: selected.size > 0 ? 'rgba(46,204,113,0.15)' : 'transparent', border: `1px solid ${selected.size > 0 ? 'var(--green)' : 'rgba(255,255,255,0.08)'}`, color: selected.size > 0 ? 'var(--green)' : 'var(--text-tertiary)', cursor: selected.size > 0 ? 'pointer' : 'default' }}
              >
                {t('✓ Ajouter')}
              </button>
              <button
                onClick={removeAllSelected}
                disabled={selected.size === 0}
                style={{ padding: '5px 12px', borderRadius: '8px', fontSize: '11px', fontWeight: 700, background: selected.size > 0 ? 'rgba(231,76,60,0.12)' : 'transparent', border: `1px solid ${selected.size > 0 ? 'var(--red)' : 'rgba(255,255,255,0.08)'}`, color: selected.size > 0 ? 'var(--red)' : 'var(--text-tertiary)', cursor: selected.size > 0 ? 'pointer' : 'default' }}
              >
                {t('✕ Retirer')}
              </button>
              <button onClick={() => { setSelectMode(false); setSelected(new Set()); }} style={{ padding: '5px 10px', borderRadius: '8px', fontSize: '11px', background: 'transparent', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-tertiary)', cursor: 'pointer' }}>
                {t('Annuler')}
              </button>
            </div>
          </div>
        )}

        {/* Stats (sur téléphone, les nombres sont dans les filtres) */}
        {!isNarrow && (
        <div style={{ display: 'flex', gap: '20px', marginBottom: '10px' }}>
          {[
            { val: owned,   lbl: t('Possédés'),  color: 'var(--green)' },
            { val: missing, lbl: t('Manquants'),  color: 'var(--red)' },
            { val: dupes,   lbl: t('Doublons'),   color: 'var(--gold)' },
            { val: total,   lbl: t('Total'),      color: 'var(--text-secondary)' },
          ].map(({ val, lbl, color }) => (
            <div key={lbl} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '16px', fontWeight: 800, color, lineHeight: 1 }}>{val}</div>
              <div style={{ fontSize: '10px', color: 'var(--text-tertiary)', marginTop: '2px', textTransform: 'uppercase', letterSpacing: '0.6px' }}>{lbl}</div>
            </div>
          ))}
          <button
            type="button"
            className="hide-mobile"
            onClick={openShortcutsHelp}
            title={t('Voir tous les raccourcis clavier')}
            style={{ marginLeft: 'auto', fontSize: '10.5px', color: 'var(--text-tertiary)', alignSelf: 'flex-end', paddingBottom: '2px', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit' }}
          >
            {t('Espace = ✓/✕ · S = sélection · Esc = fermer')} · <span style={{ textDecoration: 'underline' }}>{t('? = tous les raccourcis')}</span>
          </button>
        </div>
        )}

        {/* Progress bar */}
        <div style={{ height: '3px', background: 'rgba(255,255,255,0.06)', borderRadius: '2px', overflow: 'hidden', marginBottom: '10px' }}>
          <div style={{ height: '100%', width: `${pct}%`, background: progressColor, borderRadius: '2px', boxShadow: `0 0 8px ${progressColor}`, transition: 'width 0.6s ease' }} />
        </div>

        {/* Search + filters */}
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center', marginBottom: isNarrow ? 0 : '8px' }}>
          <div style={{ position: 'relative', flex: isNarrow ? 1 : undefined }}>
            <span style={{ position: 'absolute', left: '9px', top: '50%', transform: 'translateY(-50%)', fontSize: '11px', color: 'var(--text-tertiary)', pointerEvents: 'none' }}>🔍</span>
            <input
              type="text"
              value={albumSearch}
              onChange={(e) => setAlbumSearch(e.target.value)}
              placeholder={t('Joueur ou N°...')}
              aria-label={t('Rechercher dans l’album')}
              style={{ width: isNarrow ? '100%' : undefined, paddingLeft: '26px', paddingRight: '10px', paddingTop: '6px', paddingBottom: '6px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.04)', color: 'var(--text-primary)', fontSize: '12px', outline: 'none', width: '140px' }}
              onFocus={(e) => (e.currentTarget.style.borderColor = 'var(--gold)')}
              onBlur={(e) => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.08)')}
            />
          </div>
          {isNarrow && (
            <button
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={showFilters}
              style={{ padding: '5px 12px', borderRadius: '8px', fontSize: '12px', fontWeight: 600, background: extraFilters > 0 ? 'rgba(201,162,39,0.15)' : 'rgba(255,255,255,0.05)', border: `1px solid ${extraFilters > 0 ? 'var(--gold)' : 'rgba(255,255,255,0.08)'}`, color: extraFilters > 0 ? 'var(--gold)' : 'var(--text-secondary)', cursor: 'pointer' }}
            >
              {t('Filtres')}{extraFilters > 0 ? ` (${extraFilters})` : ''} {showFilters ? '▴' : '▾'}
            </button>
          )}
          <div className="album-scroll-row" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', width: isNarrow ? '100%' : undefined }}>
          {filterBtns.map((fb) => {
            const active = albumFilter === fb.key;
            return (
              <button key={fb.key} onClick={() => setAlbumFilter(albumFilter === fb.key ? 'all' : fb.key)} style={{ padding: '5px 10px', borderRadius: '8px', fontSize: '11px', border: `1px solid ${active ? fb.color : 'rgba(255,255,255,0.08)'}`, background: active ? fb.bg : 'transparent', color: active ? fb.color : 'var(--text-tertiary)', fontWeight: active ? 600 : 400, cursor: 'pointer', transition: 'all 0.12s' }}>
                {fb.label}{isNarrow && ` ${fb.count}`}
              </button>
            );
          })}
          </div>
        </div>

        {showFilters && (<>
        {/* Position filter */}
        <div className="album-scroll-row" style={{ display: 'flex', gap: '5px', marginBottom: '8px', marginTop: isNarrow ? '8px' : 0, flexWrap: 'wrap' }}>
          {positions.map(({ key, label, icon }) => {
            const active = posFilter === key;
            return (
              <button key={key} onClick={() => setPosFilter(key)} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '4px 10px', borderRadius: '20px', fontSize: '11px', border: `1px solid ${active ? 'var(--gold)' : 'rgba(255,255,255,0.07)'}`, background: active ? 'rgba(201,162,39,0.1)' : 'transparent', color: active ? 'var(--gold)' : 'var(--text-tertiary)', fontWeight: active ? 600 : 400, cursor: 'pointer', transition: 'all 0.12s' }}>
                <span style={{ fontSize: '11px' }}>{icon}</span> {label}
              </button>
            );
          })}
        </div>

        {/* Team chips */}
        <div style={{ display: 'flex', gap: '5px', overflowX: 'auto', paddingBottom: '2px', scrollbarWidth: 'none' }}>
          <button onClick={() => setAlbumTeamFilter(null)} style={{ flexShrink: 0, padding: '3px 10px', borderRadius: '20px', fontSize: '11px', border: `1px solid ${!albumTeamFilter ? 'var(--gold)' : 'rgba(255,255,255,0.07)'}`, background: !albumTeamFilter ? 'rgba(201,162,39,0.1)' : 'transparent', color: !albumTeamFilter ? 'var(--gold)' : 'var(--text-tertiary)', fontWeight: !albumTeamFilter ? 600 : 400, cursor: 'pointer', whiteSpace: 'nowrap' }}>
            {t('Toutes')}
          </button>
          {teamStats.map((tm) => {
            const active = albumTeamFilter === tm.name;
            return (
              <button key={tm.name} onClick={() => setAlbumTeamFilter(active ? null : tm.name)} style={{ flexShrink: 0, padding: '3px 10px', borderRadius: '20px', fontSize: '11px', border: `1px solid ${active ? 'var(--gold)' : 'rgba(255,255,255,0.07)'}`, background: active ? 'rgba(201,162,39,0.1)' : 'transparent', color: active ? 'var(--gold)' : 'var(--text-tertiary)', fontWeight: active ? 600 : 400, cursor: 'pointer', whiteSpace: 'nowrap' }}>
                {tm.flag} {t(tm.name)} <span style={{ opacity: 0.4 }}>{tm.owned}/{tm.total}</span>
              </button>
            );
          })}
        </div>
        </>)}
      </div>

      {/* ── Body ── */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <div ref={scrollRef} style={{ flex: 1, overflowY: 'auto', padding: '12px', background: 'var(--bg-base)' }}>
          {filtered.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-tertiary)' }}>
              <div style={{ fontSize: '48px', opacity: 0.15, marginBottom: '12px' }}>🔍</div>
              <p style={{ fontSize: '13px' }}>{t('Aucun sticker trouvé')}</p>
            </div>
          ) : viewMode === 'grid' ? (
            <VirtualGrid
              items={filtered}
              getKey={(s) => s.id}
              scrollRef={scrollRef}
              minColumnWidth={isNarrow ? 76 : 88}
              estimateRowHeight={(w) => w * (4 / 3) + 44}
              renderItem={(s) => (
                <div
                  key={s.id}
                  style={{ position: 'relative' }}
                >
                  <StickerCard
                    sticker={s}
                    selected={selectMode ? selected.has(s.id) : s.number === selectedStickerNumber}
                    onClick={() => handleCardClick(s)}
                  />
                  {/* Checkbox overlay en mode sélection */}
                  {selectMode && (
                    <div style={{
                      position: 'absolute', top: '5px', left: '5px', zIndex: 10,
                      width: '18px', height: '18px', borderRadius: '5px',
                      background: selected.has(s.id) ? 'var(--gold)' : 'rgba(0,0,0,0.6)',
                      border: `2px solid ${selected.has(s.id) ? 'var(--gold)' : 'rgba(255,255,255,0.4)'}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '11px', color: '#000', fontWeight: 800,
                      transition: 'all 0.12s', pointerEvents: 'none',
                    }} aria-hidden="true">
                      {selected.has(s.id) ? '✓' : ''}
                    </div>
                  )}
                </div>
              )}
            />
          ) : (
            <VirtualGrid
              items={filtered}
              getKey={(s) => s.id}
              scrollRef={scrollRef}
              gap={4}
              estimateRowHeight={() => 58}
              renderItem={(s) => {
                const ownedSticker = isOwned(editionId, s.number);
                const isBadge = s.category === 'badge';
                const isSelected = selectMode ? selected.has(s.id) : s.number === selectedStickerNumber;
                return (
                  <div
                    key={s.id}
                    onClick={() => handleCardClick(s)}
                    style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px', borderRadius: '12px', cursor: 'pointer', background: isSelected ? 'rgba(201,162,39,0.08)' : ownedSticker ? 'rgba(46,204,113,0.04)' : 'rgba(255,255,255,0.02)', border: `1px solid ${isSelected ? 'rgba(201,162,39,0.3)' : ownedSticker ? 'rgba(46,204,113,0.15)' : 'rgba(255,255,255,0.05)'}`, transition: 'all 0.12s' }}
                  >
                    {selectMode && (
                      <div style={{ width: '18px', height: '18px', borderRadius: '5px', flexShrink: 0, background: selected.has(s.id) ? 'var(--gold)' : 'transparent', border: `2px solid ${selected.has(s.id) ? 'var(--gold)' : 'rgba(255,255,255,0.2)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', color: '#000', fontWeight: 800 }}>
                        {selected.has(s.id) ? '✓' : ''}
                      </div>
                    )}
                    <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-tertiary)', width: '40px', flexShrink: 0, textAlign: 'right' }}>
                      {typeof s.number === 'string' ? s.number : `#${s.number}`}
                    </span>
                    <span style={{ fontSize: '20px', flexShrink: 0 }}>{s.player?.flag}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: '13px', fontWeight: 600, color: ownedSticker ? 'var(--text-primary)' : 'var(--text-secondary)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {isBadge ? t('Écusson {team}', { team: t(s.teamName ?? '') }) : playerLabel(s, t)}
                      </p>
                      <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', margin: '1px 0 0' }}>
                        {isBadge ? t('Écusson') : [t(s.player?.position ?? 'Spécial'), s.player?.club].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    {s.isShiny && (
                      <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--gold)', background: 'rgba(201,162,39,0.12)', padding: '2px 7px', borderRadius: '6px', flexShrink: 0 }}>★ SHINY</span>
                    )}
                    <div style={{ flexShrink: 0, width: '20px', height: '20px', borderRadius: '50%', background: ownedSticker ? 'rgba(46,204,113,0.2)' : 'transparent', border: `1.5px solid ${ownedSticker ? 'var(--green)' : 'rgba(255,255,255,0.1)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', color: 'var(--green)' }}>
                      {ownedSticker ? '✓' : ''}
                    </div>
                  </div>
                );
              }}
            />
          )}
        </div>

        {/* Detail panel desktop — caché en mode sélection et sur mobile */}
        {!selectMode && (
          <div className="album-detail-panel">
            <DetailPanel
              editionId={editionId}
              sticker={selectedSticker}
              onClose={() => selectSticker(null)}
            />
          </div>
        )}
      </div>

      {/* Detail panel mobile — bottom sheet overlay */}
      {!selectMode && selectedSticker && (
        <div
          className="mobile-detail-sheet"
          style={{ position: 'fixed', inset: 0, zIndex: 90, display: 'none', flexDirection: 'column', justifyContent: 'flex-end', background: 'rgba(4,8,20,0.85)', backdropFilter: 'blur(8px)' }}
          onClick={(e) => e.target === e.currentTarget && selectSticker(null)}
        >
          <div
            style={{ background: 'var(--bg-card)', borderTop: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px 24px 0 0', maxHeight: '80vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ height: '2px', background: 'linear-gradient(90deg, transparent, #C9A227, transparent)', borderRadius: '24px 24px 0 0' }} />
            <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0' }}>
              <div style={{ width: '36px', height: '4px', borderRadius: '2px', background: 'rgba(255,255,255,0.15)' }} />
            </div>
            <div className="mobile-detail-content">
              <DetailPanel
                editionId={editionId}
                sticker={selectedSticker}
                onClose={() => selectSticker(null)}
              />
            </div>
          </div>
        </div>
      )}
      {scanOpen && <ScanMode editionId={editionId} onClose={() => setScanOpen(false)} />}
    </div>
  );
};
