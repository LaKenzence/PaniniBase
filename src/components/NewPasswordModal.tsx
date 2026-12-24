import React, { useState } from 'react';
import { useAuthStore } from '../store/index';
import { Overlay, Button } from '../ui';
import { Field } from './AuthModal';
import { translateAuthError } from '../lib/authErrors';
import { useT } from '../i18n';

/** Affichée après un clic sur le lien "mot de passe oublié" reçu par email. */
export const NewPasswordModal: React.FC = () => {
  const t = useT();
  const updatePassword = useAuthStore((s) => s.updatePassword);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) { setError(t('6 caractères minimum')); return; }
    setLoading(true);
    const err = await updatePassword(password);
    setLoading(false);
    if (err) setError(translateAuthError(err));
  };

  return (
    <Overlay onClose={() => useAuthStore.setState({ recovery: false })} label={t('Nouveau mot de passe')}>
      <form onSubmit={submit} style={{ width: '100%', maxWidth: '400px', background: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: '24px', padding: '32px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>{t('Nouveau mot de passe')}</h2>
        <Field label={t('Mot de passe')} type="password" placeholder="••••••••" autoComplete="new-password" value={password} onChange={setPassword} />
        {error && <p role="alert" style={{ color: '#ff7675', fontSize: '13px', margin: 0 }}>⚠️ {error}</p>}
        <Button type="submit" block disabled={loading} style={{ padding: '14px' }}>{loading ? '...' : t('Enregistrer')}</Button>
      </form>
    </Overlay>
  );
};
