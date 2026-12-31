import React, { useState } from 'react';
import type { Sticker } from '../types';
import { useCollectionStore } from '../store/index';
import { useNav } from '../hooks/useNav';
import { Overlay } from '../ui';
import { BG } from '../data/stickers';
import { useNeighborStickers } from '../hooks';
import { findPhotoTuple, expandPhoto, markImageBroken, pickImage, useBrokenImages, usePhoto, usePhotoStore, useStickerImage } from '../lib/photos';
import { playerLabel, useT, N_ } from '../i18n';

const TYPE_LABEL: Record<string, string> = { badge: N_('Écusson'), stadium: N_('Stade'), logo: N_('Logo'), special: N_('Spécial'), player: N_('Joueur'), shiny: N_('⭐ Brillant') };

interface Props {
  editionId: string;
  sticker: Sticker | null;
  onClose: () => void;
}

export const DetailPanel: React.FC<Props> = ({ editionId, sticker, onClose }) => {
  const t = useT();
  const { isOwned, setOwned, getDuplicates, setDuplicates } = useCollectionStore();
  const { goPlayer, selectSticker } = useNav();
  const neighbors = useNeighborStickers(editionId, sticker?.number ?? null, 5);
  const [lightbox, setLightbox] = useState(false);
  const photo = usePhoto(sticker);
  const photoMaps = usePhotoStore((s) => s.maps);
  const image = useStickerImage(sticker);
  const broken = useBrokenImages((s) => s.urls);

  if (!sticker) {
    return (
      <div style={{ width: '200px', flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '24px', background: 'var(--bg-card)', borderLeft: '1px solid rgba(255,255,255,0.07)' }}>
        <div style={{ fontSize: '36px', opacity: 0.1, marginBottom: '10px' }}>👆</div>
        <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', lineHeight: 1.5 }}>{t('Clique sur un sticker')}<br />{t('pour voir ses détails')}</p>
        <p style={{ fontSize: '10.5px', color: 'var(--text-tertiary)', marginTop: '8px', opacity: 0.6 }}>{t('Espace = ✓/✕')}</p>
      </div>
    );
  }

  const owned  = isOwned(editionId, sticker.number);
  const dupes  = getDuplicates(editionId, sticker.number);
  const bg     = BG[sticker.player?.colKey ?? ''] ?? 'linear-gradient(135deg,#0d1a3a,#1a2f6b)';
  const isBadge = sticker.category === 'badge';
  const hasImage = !!image;
  // Crédits obligatoires pour une photo Wikimedia (pas pour une image propre au sticker)
  const credit = photo && image === photo.url ? photo : undefined;

  return (
    <>
      {/* ── Lightbox image ── */}
      {lightbox && hasImage && (
        <Overlay onClose={() => setLightbox(false)} label={t('Image de {name}', { name: sticker.player?.name ?? 'sticker' })} zIndex={200} background="rgba(0,0,0,0.92)">
          <img src={image} onError={() => markImageBroken(image)} alt={sticker.player?.name} onClick={() => setLightbox(false)} style={{ maxHeight: '85vh', maxWidth: '85vw', objectFit: 'contain', borderRadius: '16px', boxShadow: '0 24px 64px rgba(0,0,0,0.8)' }} />
          <button onClick={() => setLightbox(false)} aria-label={t('Fermer')} style={{ position: 'absolute', top: '16px', right: '16px', width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', fontSize: '20px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
        </Overlay>
      )}

      <div style={{ width: '210px', flexShrink: 0, overflowY: 'auto', background: 'var(--bg-card)', borderLeft: '1px solid rgba(255,255,255,0.07)' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
          <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '1px' }}>{t('Détail')}</span>
          <button onClick={onClose} aria-label={t('Fermer le détail')} style={{ width: '24px', height: '24px', borderRadius: '6px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text-tertiary)', fontSize: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
        </div>

        <div style={{ padding: '14px' }}>
          {/* Sticker visual — cliquable si image */}
          <div
            onClick={() => hasImage && setLightbox(true)}
            style={{
              margin: '0 auto 14px', width: '100px', aspectRatio: '3/4',
              borderRadius: '12px', overflow: 'hidden', position: 'relative',
              background: hasImage ? '#000' : bg,
              cursor: hasImage ? 'zoom-in' : 'default',
              boxShadow: owned
                ? `0 4px 20px rgba(0,0,0,0.5), 0 0 0 2px ${dupes > 0 ? 'var(--gold)' : 'var(--green)'}`
                : '0 4px 20px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.08)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'transform 0.15s, box-shadow 0.15s',
            }}
            onMouseEnter={(e) => hasImage && (e.currentTarget.style.transform = 'scale(1.03)')}
            onMouseLeave={(e) => hasImage && (e.currentTarget.style.transform = 'scale(1)')}
          >
            {hasImage ? (
              <>
                <img src={image} onError={() => markImageBroken(image)} alt={sticker.player?.name ?? ''} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: owned ? 'none' : 'grayscale(50%) brightness(0.6)' }} />
                {/* Zoom hint */}
                <div style={{ position: 'absolute', bottom: '4px', right: '4px', background: 'rgba(0,0,0,0.5)', borderRadius: '4px', padding: '2px 4px', fontSize: '10.5px', color: 'rgba(255,255,255,0.7)' }}>🔍</div>
              </>
            ) : (
              <>
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(135deg,rgba(255,255,255,0.13) 0%,transparent 55%)' }} />
                {isBadge
                  ? <span style={{ fontSize: '36px', position: 'relative', zIndex: 1 }}>{sticker.player?.flag}</span>
                  : <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', position: 'relative', zIndex: 1 }}>
                      <div style={{ width: '44px', height: '44px', borderRadius: '50%', background: 'rgba(255,255,255,0.18)', border: '1.5px solid rgba(255,255,255,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', marginBottom: '6px' }}>{sticker.player?.flag}</div>
                      <span style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.9)', fontWeight: 600, textAlign: 'center', padding: '0 8px' }}>{playerLabel(sticker, t)}</span>
                    </div>
                }
                {!owned && <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.45)' }} />}
              </>
            )}
            <span style={{ position: 'absolute', top: '5px', left: '6px', zIndex: 10, fontSize: '10.5px', fontWeight: 700, color: 'rgba(255,255,255,0.9)', background: 'rgba(0,0,0,0.5)', padding: '1px 5px', borderRadius: '4px' }}>#{sticker.number}</span>
            {sticker.isShiny && <span style={{ position: 'absolute', top: '5px', right: '6px', zIndex: 10, fontSize: '11px', color: '#FFD700', textShadow: '0 0 6px rgba(255,215,0,0.8)' }}>★</span>}
          </div>

          {credit && (
            <p style={{ fontSize: '10px', color: 'var(--text-tertiary)', textAlign: 'center', margin: '-8px 0 12px', lineHeight: 1.4 }}>
              📷 <a href={credit.source} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-secondary)' }}>{credit.author}</a>
              {' · '}
              {credit.licenseUrl
                ? <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-secondary)' }}>{credit.license}</a>
                : credit.license}
              <br />Wikimedia Commons
            </p>
          )}

          {/* Name */}
          <p style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 3px', lineHeight: 1.2 }}>{playerLabel(sticker, t)}</p>
          <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', margin: '0 0 14px' }}>{t(sticker.player?.nationality ?? '')} · {t(isBadge ? 'Écusson' : sticker.player?.position ?? TYPE_LABEL[sticker.category] ?? 'Spécial')}</p>

          {/* Info rows */}
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.07)', marginBottom: '14px' }}>
            {[
              [t('N° sticker'), `#${sticker.number}`],
              ...(sticker.player?.playerKey ? [[t('N° maillot'), sticker.player.jerseyNumber ? `#${sticker.player.jerseyNumber}` : '—'], [t('Club'), sticker.player.club || '—']] : []),
              [t('Type'), t(sticker.isShiny ? '⭐ Brillant' : TYPE_LABEL[sticker.category] ?? 'Spécial')],
            ].map(([label, value]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>{label}</span>
                <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)' }}>{value}</span>
              </div>
            ))}
          </div>

          {/* Own button */}
          <button
            onClick={() => setOwned(editionId, sticker.number, !owned)}
            style={{ width: '100%', padding: '9px', borderRadius: '10px', fontSize: '12px', fontWeight: 700, border: `1px solid ${owned ? 'var(--green)' : 'rgba(255,255,255,0.1)'}`, background: owned ? 'rgba(46,204,113,0.1)' : 'rgba(255,255,255,0.04)', color: owned ? 'var(--green)' : 'var(--text-secondary)', cursor: 'pointer', transition: 'all 0.15s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', boxSizing: 'border-box' }}
          >
            {owned ? t('✓ Dans ma collection') : t('+ Ajouter')}
          </button>

          {/* Duplicates */}
          {owned && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '10px' }}>
              <span style={{ fontSize: '11px', color: 'var(--text-tertiary)', flex: 1 }}>{t('Doublons')}</span>
              <button onClick={() => setDuplicates(editionId, sticker.number, -1)} aria-label={t('Retirer un doublon')} style={{ width: '26px', height: '26px', borderRadius: '7px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'var(--text-primary)', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>−</button>
              <span style={{ fontSize: '13px', fontWeight: 700, color: dupes > 0 ? 'var(--gold)' : 'var(--text-tertiary)', minWidth: '20px', textAlign: 'center' }}>{dupes}</span>
              <button onClick={() => setDuplicates(editionId, sticker.number, 1)} aria-label={t('Ajouter un doublon')} style={{ width: '26px', height: '26px', borderRadius: '7px', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'var(--text-primary)', fontSize: '14px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</button>
            </div>
          )}

          {/* Neighbors */}
          {neighbors.length > 0 && (
            <div style={{ marginTop: '16px' }}>
              <p style={{ fontSize: '10.5px', color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '8px' }}>{t('Stickers voisins')}</p>
              <div style={{ display: 'flex', gap: '5px', overflowX: 'auto', paddingBottom: '4px', scrollbarWidth: 'none' }}>
                {neighbors.map((nb) => {
                  const nbBg = BG[nb.player?.colKey ?? ''] ?? 'linear-gradient(135deg,#0d1a3a,#1a2f6b)';
                  const nbOwned = isOwned(editionId, nb.number);
                  const isCurrent = nb.id === sticker.id;
                  const nbTuple = findPhotoTuple(photoMaps, nb);
                  const nbImage = pickImage(broken, nb.imageUrl, nbTuple && expandPhoto(nbTuple).url);
                  return (
                    <div key={nb.id} onClick={() => selectSticker(nb.number)} style={{ flexShrink: 0, width: '44px', cursor: 'pointer', borderRadius: '8px', overflow: 'hidden', border: `1px solid ${isCurrent ? 'var(--gold)' : nbOwned ? 'var(--green)' : 'rgba(255,255,255,0.07)'}` }}>
                      <div style={{ aspectRatio: '3/4', background: nbImage ? '#000' : nbBg, display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
                        {nbImage
                          ? <img loading="lazy" src={nbImage} onError={() => markImageBroken(nbImage)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', filter: nbOwned ? 'none' : 'grayscale(60%) brightness(0.5)' }} />
                          : <span style={{ fontSize: '16px' }}>{nb.player?.flag}</span>
                        }
                        <span style={{ position: 'absolute', top: '1px', left: '2px', fontSize: '6px', color: 'rgba(255,255,255,0.8)', background: 'rgba(0,0,0,0.5)', padding: '1px 2px', borderRadius: '2px' }}>{nb.number}</span>
                      </div>
                      <div style={{ padding: '2px 3px', background: 'var(--bg-card)' }}>
                        <p style={{ fontSize: '6.5px', color: 'var(--text-tertiary)', textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', margin: 0 }}>{nb.player?.name.split(' ').pop()}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Player link */}
          {sticker.player?.playerKey && (
            <button
              onClick={() => goPlayer(sticker.player!.playerKey!)}
              style={{ width: '100%', marginTop: '12px', padding: '8px', borderRadius: '10px', fontSize: '11px', border: '1px solid rgba(255,255,255,0.07)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', transition: 'all 0.12s', boxSizing: 'border-box' }}
              onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)'; }}
            >
              {t('👤 Toutes ses apparitions')}
            </button>
          )}
        </div>
      </div>
    </>
  );
};
