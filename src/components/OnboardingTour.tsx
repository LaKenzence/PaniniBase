import React, { useState } from 'react';
import { Overlay } from '../ui';
import { N_, useT } from '../i18n';
import { openShortcutsHelp } from './ShortcutsHelp';

export const ONBOARDING_KEY = 'paninibase-onboarding-seen';

export const TOUR_STEPS = [
  {
    icon: '✨',
    title: N_('Bienvenue sur PaniniBase !'),
    desc: N_('Gère ta collection de stickers Panini de la Coupe du Monde, de 1970 à 2026, et suis ta progression album par album.'),
  },
  {
    icon: '📖',
    title: N_('Coller un sticker'),
    desc: N_("Dans un album, touche un sticker pour ouvrir sa fiche : tu peux le marquer comme possédé et compter tes doublons. Au clavier, Espace coche le sticker ouvert."),
  },
  {
    icon: '⚡',
    title: N_('Aller plus vite'),
    desc: N_("Le bouton « Scan » fait défiler les stickers manquants un par un pour les cocher en rafale, et « Sélection » (touche S) en coche plusieurs d'un coup."),
  },
  {
    icon: '🔁',
    title: N_('Échanger'),
    desc: N_("Dans l'onglet Échanges, publie tes doublons et ce qui te manque, puis partage ton code d'échange ou entre celui d'un autre collectionneur."),
  },
  {
    icon: '🏆',
    title: N_("C'est parti !"),
    desc: N_("L'onglet Collection montre tes statistiques et tes trophées. Connecte-toi pour retrouver ta collection sur tous tes appareils."),
  },
];

function alreadySeen() {
  try { return localStorage.getItem(ONBOARDING_KEY) === '1'; } catch { return true; }
}

/** Petite visite en 5 écrans, affichée une seule fois (mémorisée dans localStorage). */
export const OnboardingTour: React.FC = () => {
  const t = useT();
  const [visible, setVisible] = useState(() => !alreadySeen());
  const [step, setStep] = useState(0);

  if (!visible) return null;

  const finish = () => {
    try { localStorage.setItem(ONBOARDING_KEY, '1'); } catch { /* navigation privée */ }
    setVisible(false);
  };
  const { icon, title, desc } = TOUR_STEPS[step];
  const isLast = step === TOUR_STEPS.length - 1;

  const btn: React.CSSProperties = {
    padding: '11px 16px', borderRadius: '12px', fontSize: '13px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
  };

  return (
    <Overlay onClose={finish} label={t('Visite guidée')} zIndex={400}>
      <div
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') { e.preventDefault(); if (isLast) finish(); else setStep(step + 1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); setStep(Math.max(0, step - 1)); }
        }}
        style={{ position: 'relative', width: '100%', maxWidth: '380px', background: 'var(--bg-elevated)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '22px', overflow: 'hidden', boxShadow: '0 32px 80px rgba(0,0,0,0.7)' }}
      >
        <div style={{ height: '2px', background: 'linear-gradient(90deg, transparent, var(--gold), transparent)' }} />
        <button
          onClick={finish}
          style={{ position: 'absolute', top: '14px', right: '14px', background: 'none', border: 'none', color: 'var(--text-tertiary)', fontSize: '12px', cursor: 'pointer', fontFamily: 'inherit' }}
        >{t('Passer')}</button>

        <div style={{ padding: '32px 28px 18px', textAlign: 'center' }} aria-live="polite">
          <div aria-hidden="true" style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'rgba(201,162,39,0.12)', border: '2px solid rgba(201,162,39,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px', fontSize: '26px' }}>
            {icon}
          </div>
          <h2 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 10px' }}>{t(title)}</h2>
          <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>{t(desc)}</p>
          {isLast && (
            <button
              onClick={() => { finish(); openShortcutsHelp(); }}
              style={{ marginTop: '10px', background: 'none', border: 'none', color: 'var(--gold)', fontSize: '12px', textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit' }}
            >{t('Voir les raccourcis clavier (touche ?)')}</button>
          )}
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', paddingBottom: '18px' }} aria-label={t('Étape {step} sur {total}', { step: step + 1, total: TOUR_STEPS.length })} role="img">
          {TOUR_STEPS.map((_, i) => (
            <span key={i} style={{ width: i === step ? '18px' : '6px', height: '6px', borderRadius: '3px', background: i === step ? 'var(--gold)' : 'rgba(255,255,255,0.15)', transition: 'all 0.25s' }} />
          ))}
        </div>

        <div style={{ display: 'flex', gap: '8px', padding: '0 24px 24px' }}>
          {step > 0 && (
            <button onClick={() => setStep(step - 1)} aria-label={t('Étape précédente')} style={{ ...btn, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-secondary)' }}>←</button>
          )}
          <button
            onClick={() => (isLast ? finish() : setStep(step + 1))}
            style={{ ...btn, flex: 1, background: 'var(--gold)', border: 'none', color: '#1a1300' }}
          >{isLast ? t('Commencer') : t('Suivant →')}</button>
        </div>
      </div>
    </Overlay>
  );
};
