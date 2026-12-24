import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store';
import { paths } from '../hooks/useNav';
import { fetchMyProfile, setProfilePublic, type MyProfile } from '../lib/profile';
import { useT } from '../i18n';

/** Interrupteur « profil public » + lien vers la page /u/pseudo (menu compte). */
export const ProfileSettings: React.FC<{ onNavigate?: () => void }> = ({ onNavigate }) => {
  const t = useT();
  const user = useAuthStore((s) => s.user);
  const [profile, setProfile] = useState<MyProfile | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    fetchMyProfile(user.id).then((p) => { if (!cancelled) setProfile(p); });
    return () => { cancelled = true; };
  }, [user]);

  if (!user || !profile) return null;
  if (!profile.username) {
    return <p style={{ margin: 0, padding: '8px 12px', fontSize: '11px', color: 'var(--text-tertiary)' }}>{t("Profil public indisponible : ton compte n'a pas de pseudo.")}</p>;
  }

  const toggle = async () => {
    setSaving(true);
    setError(null);
    const next = !profile.isPublic;
    const err = await setProfilePublic(user.id, next);
    setSaving(false);
    if (err) setError(t('Impossible de modifier le profil'));
    else setProfile({ ...profile, isPublic: next });
  };

  const url = `${window.location.origin}${paths.profile(profile.username)}`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { window.prompt(t('Copie ce lien :'), url); }
  };

  return (
    <div style={{ padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <label style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: 'var(--text-primary)', cursor: 'pointer' }}>
        <input type="checkbox" role="switch" checked={profile.isPublic} disabled={saving} onChange={toggle} style={{ accentColor: '#C9A227', width: '16px', height: '16px' }} />
        {t('🌐 Profil public')}
      </label>
      <p style={{ margin: 0, fontSize: '11px', color: 'var(--text-tertiary)', lineHeight: 1.4 }}>
        {profile.isPublic
          ? t('Tout le monde peut voir ta collection et la comparer à la sienne.')
          : t('Active-le pour partager ta collection avec un lien.')}
      </p>
      {profile.isPublic && (
        <div style={{ display: 'flex', gap: '6px' }}>
          <Link to={paths.profile(profile.username)} onClick={onNavigate} style={{ fontSize: '12px', color: 'var(--gold)', fontWeight: 700 }}>{t('Voir ma page')}</Link>
          <span style={{ color: 'var(--text-tertiary)' }}>·</span>
          <button onClick={copy} style={{ background: 'none', border: 'none', padding: 0, fontSize: '12px', color: 'var(--gold)', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
            {copied ? t('✓ Lien copié') : t('Copier le lien')}
          </button>
        </div>
      )}
      {error && <p role="alert" style={{ margin: 0, fontSize: '11px', color: '#ff7675' }}>{error}</p>}
    </div>
  );
};
