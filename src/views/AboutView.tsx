import React, { useState } from 'react';
import { useAuthStore } from '../store';
import { useNav } from '../hooks/useNav';
import { Button } from '../ui';
import { useT } from '../i18n';
import { LanguagePicker } from '../components/LanguagePicker';

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section style={{ marginBottom: '22px' }}>
    <h2 style={{ fontSize: '11px', fontWeight: 700, color: 'var(--gold)', textTransform: 'uppercase', letterSpacing: '0.8px', margin: '0 0 8px' }}>{title}</h2>
    <div style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.7 }}>{children}</div>
  </section>
);

const ext = { target: '_blank', rel: 'noopener noreferrer', style: { color: 'var(--text-primary)' } } as const;


/** Suppression définitive du compte, avec confirmation tapée. */
const DeleteAccount: React.FC = () => {
  const t = useT();
  const CONFIRM_WORD = t('SUPPRIMER');
  const deleteAccount = useAuthStore((s) => s.deleteAccount);
  const { goHome } = useNav();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    const err = await deleteAccount();
    setBusy(false);
    if (err) setError(t('La suppression a échoué : {error}', { error: err }));
    else goHome();
  };

  if (!open) {
    return <Button variant="danger" onClick={() => setOpen(true)}>{t('Supprimer mon compte…')}</Button>;
  }
  return (
    <div style={{ padding: '14px', borderRadius: '12px', border: '1px solid rgba(231,76,60,0.3)', background: 'rgba(231,76,60,0.06)' }}>
      <p style={{ margin: '0 0 10px', color: 'var(--text-primary)', fontSize: '13px' }}>
        {t("Ton compte, ta collection, tes doublons et ton annonce d'échange seront effacés définitivement. Pense à exporter ta collection avant si tu veux la garder.")}
      </p>
      <label style={{ display: 'block', fontSize: '12px', marginBottom: '6px' }} htmlFor="confirm-delete">
        {t('Tape ce mot pour confirmer :')} <strong>{CONFIRM_WORD}</strong>
      </label>
      <input
        id="confirm-delete"
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        autoComplete="off"
        style={{ width: '100%', boxSizing: 'border-box', padding: '9px 12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(0,0,0,0.25)', color: 'var(--text-primary)', fontSize: '13px', fontFamily: 'inherit', marginBottom: '10px' }}
      />
      {error && <p role="alert" style={{ color: '#ff7675', fontSize: '12px', margin: '0 0 10px' }}>{error}</p>}
      <div style={{ display: 'flex', gap: '8px' }}>
        <Button variant="danger" disabled={typed.trim().toUpperCase() !== CONFIRM_WORD || busy} onClick={confirm}>
          {busy ? t('Suppression…') : t('Supprimer définitivement')}
        </Button>
        <Button variant="ghost" onClick={() => { setOpen(false); setTyped(''); setError(null); }}>{t('Annuler')}</Button>
      </div>
    </div>
  );
};

/** Mentions légales, données personnelles, sources et crédits, et suppression du compte. */
export const AboutView: React.FC = () => {
  const t = useT();
  const user = useAuthStore((s) => s.user);
  const { goBack } = useNav();

  return (
    <div style={{ flex: 1, overflowY: 'auto' }}>
      <div style={{ maxWidth: '640px', margin: '0 auto', padding: '20px 20px 60px' }}>
        <Button variant="ghost" onClick={goBack} style={{ padding: '6px 12px', fontSize: '12px', marginBottom: '16px' }}>{t('← Retour')}</Button>
        <h1 style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 20px' }}>{t('Compte et confidentialité')}</h1>

        {user && (
          <Section title={t('Ton compte')}>
            <p style={{ margin: '0 0 12px' }}>{t('Connecté avec')} <strong style={{ color: 'var(--text-primary)' }}>{user.email}</strong>.</p>
            <DeleteAccount />
          </Section>
        )}

        <Section title={t('Langue')}>
          <LanguagePicker />
        </Section>

        <Section title={t('Éditeur')}>
          {t('PaniniBase est un projet personnel de fan, gratuit et non commercial, édité par un particulier.')}
        </Section>

        <Section title={t('Hébergement')}>
          {t('Site hébergé par Vercel Inc. (États-Unis). Base de données et comptes gérés par Supabase Inc.')}
        </Section>

        <Section title={t('Données personnelles')}>
          <p style={{ margin: '0 0 8px' }}>
            {t("Avec un compte, PaniniBase enregistre ton adresse email, ton pseudo, ta collection (stickers possédés et doublons) et ton annonce d'échange si tu en crées une. Si tu actives les suggestions d'échange, les autres inscrits voient ton pseudo, le contact que tu as éventuellement indiqué et les stickers échangeables avec toi. Si tu rends ton profil public, toute personne qui connaît ton pseudo peut voir ta collection.")}
          </p>
          <p style={{ margin: '0 0 8px' }}>
            {t('Ces données servent uniquement au fonctionnement du site. Elles ne sont ni vendues ni partagées. Sans compte, ta collection reste sur ton appareil.')}
          </p>
          <p style={{ margin: 0 }}>
            {t('Tu peux exporter ta collection depuis la page Collection et supprimer ton compte ici à tout moment : tout est alors effacé.')}
          </p>
        </Section>

        <Section title={t('Cookies')}>
          {t('Aucun cookie publicitaire ni traceur. Le site garde seulement ta session de connexion et tes préférences dans le stockage local du navigateur.')}
        </Section>

        <Section title={t('Marques')}>
          {t("« Panini » et « FIFA World Cup » sont des marques de leurs propriétaires. PaniniBase n'est ni affilié ni approuvé par Panini ou la FIFA.")}
        </Section>

        <Section title={t('Sources des données')}>
          {t('Postes et numéros de maillot des joueurs 1970–2022 :')} Joshua C. Fjelstul,{' '}
          <a href="https://github.com/jfjelstul/worldcup" {...ext}>The Fjelstul World Cup Database</a>, {t('sous licence')}{' '}
          <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" {...ext}>CC BY-NC-SA 4.0</a>.
        </Section>

        <Section title={t('Photos')}>
          {t('Photos des joueurs :')} <a href="https://commons.wikimedia.org" {...ext}>Wikimedia Commons</a>, {t('sous licences libres.')}{' '}
          {t("L'auteur et la licence de chaque photo sont indiqués sur la fiche du sticker.")}
        </Section>
      </div>
    </div>
  );
};
