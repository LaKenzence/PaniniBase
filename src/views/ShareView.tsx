import React, { useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { EDITIONS } from '../data/stickers';
import { useAuthStore, useCollectionStore } from '../store/index';
import { useNav } from '../hooks/useNav';
import { NotFound } from '../components/NotFound';
import { Button } from '../ui';
import {
  buildShareList, compactCodes, dupeTokens, matchLists, parseShareSearch, sharePath, shareText,
  type ShareList,
} from '../lib/share';
import { renderShareImage } from '../lib/shareImage';
import type { Sticker } from '../types';
import { useT, albumName } from '../i18n';

const Chips: React.FC<{ tokens: string[]; color: string; empty: string }> = ({ tokens, color, empty }) => (
  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
    {tokens.length === 0 && <span style={{ fontSize: '12px', color: 'var(--text-tertiary)' }}>{empty}</span>}
    {tokens.map((t) => (
      <span key={t} style={{ fontSize: '12px', fontWeight: 700, padding: '4px 9px', borderRadius: '8px', color: 'var(--text-primary)', background: `color-mix(in srgb, ${color} 14%, transparent)`, border: `1px solid color-mix(in srgb, ${color} 40%, transparent)` }}>
        {t}
      </span>
    ))}
  </div>
);

const Section: React.FC<{ title: string; color: string; children: React.ReactNode }> = ({ title, color, children }) => (
  <section style={{ padding: '16px', borderRadius: '16px', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)' }}>
    <h2 style={{ fontSize: '11px', fontWeight: 800, letterSpacing: '0.8px', textTransform: 'uppercase', color, margin: '0 0 12px' }}>{title}</h2>
    {children}
  </section>
);

const codes = (stickers: Sticker[]) => compactCodes(stickers.map((s) => s.number));
const countDupes = (l: ShareList) => l.dupes.reduce((n, d) => n + d.count, 0);

export const ShareView: React.FC = () => {
  const t = useT();
  const { editionId = '' } = useParams();
  const [search] = useSearchParams();
  const { goAlbum, goBack } = useNav();
  const collection = useCollectionStore((s) => s.collection);
  const user = useAuthStore((s) => s.user);
  const defaultPseudo = user?.user_metadata?.username ?? '';

  const edition = EDITIONS.find((e) => e.id === editionId);
  const mine = useMemo(() => buildShareList(editionId, collection), [editionId, collection]);
  const isReceived = search.has('m') || search.has('d');
  const received = useMemo(
    () => (isReceived ? parseShareSearch(editionId, search) : null),
    [isReceived, editionId, search],
  );

  const [pseudo, setPseudo] = useState<string>(defaultPseudo);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!edition) return <NotFound />;

  const flash = (msg: string) => { setStatus(msg); setTimeout(() => setStatus(null), 2500); };
  const link = `${window.location.origin}${sharePath(mine, pseudo)}`;
  const text = shareText(mine, link);

  const copy = async (value: string, done: string) => {
    try {
      await navigator.clipboard.writeText(value);
      flash(done);
    } catch {
      window.prompt(t('Copie ce texte :'), value);
    }
  };

  const fileName = `paninibase-${edition.year}.png`;

  const nativeShare = async () => {
    try {
      await navigator.share({ title: `Panini ${albumName(edition.label, t)}`, text });
    } catch { /* partage annulé */ }
  };

  const shareImage = async () => {
    setBusy(true);
    try {
      const blob = await renderShareImage(mine, pseudo);
      const file = new File([blob], fileName, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], title: `Panini ${albumName(edition.label, t)}` }); } catch { /* annulé */ }
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        flash(t('Image téléchargée'));
      }
    } catch {
      flash(t("Impossible de créer l'image"));
    } finally {
      setBusy(false);
    }
  };

  const match = received ? matchLists(mine, received) : null;
  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <div style={{ flex: 1, overflowY: 'auto', background: 'var(--bg-base)' }}>
      <div style={{ maxWidth: '640px', margin: '0 auto', padding: '20px 16px 40px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button onClick={goBack} aria-label={t('Retour')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '18px', cursor: 'pointer', padding: '4px' }}>←</button>
          <div style={{ minWidth: 0 }}>
            <h1 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              {received ? (received.pseudo ? t('Liste de {pseudo}', { pseudo: received.pseudo }) : t('Liste partagée')) : t('Partager ma liste')}
            </h1>
            <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', margin: '2px 0 0' }}>
              {edition.hostFlag} {albumName(edition.label, t)}
            </p>
          </div>
        </div>

        {received && match ? (
          <>
            <Section title={t('Échanges possibles avec ta collection')} color="var(--green)">
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '0 0 8px' }}>
                {t('Tu peux donner ({n}) :', { n: match.iCanGive.length })}
              </p>
              <Chips tokens={codes(match.iCanGive)} color="var(--gold)" empty={t('Aucun de tes doubles ne lui manque.')} />
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '14px 0 8px' }}>
                {t('Tu peux recevoir ({n}) :', { n: match.theyCanGive.length })}
              </p>
              <Chips tokens={codes(match.theyCanGive)} color="var(--green)" empty={t('Aucun de ses doubles ne te manque.')} />
            </Section>
            <Section title={t('Il lui manque · {n}', { n: received.missing.length })} color="var(--red)">
              <Chips tokens={codes(received.missing)} color="var(--red)" empty={t('Album complet !')} />
            </Section>
            <Section title={t('Ses doubles · {n}', { n: countDupes(received) })} color="var(--gold)">
              <Chips tokens={dupeTokens(received.dupes)} color="var(--gold)" empty={t('Aucun double.')} />
            </Section>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Button onClick={() => copy(shareText(mine, link), t('Ta liste est copiée'))}>{t('📋 Copier ma liste en retour')}</Button>
              <Button variant="ghost" onClick={() => goAlbum(editionId)}>{t("Ouvrir l'album")}</Button>
            </div>
          </>
        ) : (
          <>
            <Section title={t('Il me manque · {n}', { n: mine.missing.length })} color="var(--red)">
              <Chips tokens={codes(mine.missing)} color="var(--red)" empty={t('Album complet !')} />
            </Section>
            <Section title={t('Mes doubles · {n}', { n: countDupes(mine) })} color="var(--gold)">
              <Chips tokens={dupeTokens(mine.dupes)} color="var(--gold)" empty={t("Aucun double pour l'instant.")} />
            </Section>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)' }}>
              {t("Ton prénom ou pseudo (affiché sur le lien et l'image)")}
              <input
                value={pseudo}
                maxLength={40}
                onChange={(e) => setPseudo(e.target.value)}
                placeholder={t('Facultatif')}
                style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--border-default)', background: 'var(--bg-card)', color: 'var(--text-primary)', fontSize: '14px', fontFamily: 'inherit', outline: 'none' }}
              />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px' }}>
              <Button onClick={() => copy(text, t('Texte copié'))}>{t('📋 Copier le texte')}</Button>
              <Button variant="ghost" onClick={() => copy(link, t('Lien copié'))}>{t('🔗 Copier le lien')}</Button>
              <Button variant="ghost" onClick={shareImage} disabled={busy}>{busy ? t('Création…') : t('🖼️ Partager en image')}</Button>
              {canNativeShare && <Button variant="ghost" onClick={nativeShare}>{t('📤 Partager…')}</Button>}
            </div>
            <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', margin: 0, lineHeight: 1.6 }}>
              {t("Le lien contient ta liste telle qu'elle est maintenant. Celui ou celle qui l'ouvre voit tout de suite ce que vous pouvez échanger, sans avoir besoin de compte.")}
            </p>
          </>
        )}

        <div role="status" aria-live="polite" style={{ minHeight: '18px', fontSize: '12px', color: 'var(--green)', textAlign: 'center' }}>
          {status}
        </div>
      </div>
    </div>
  );
};
