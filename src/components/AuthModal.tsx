import React, { useId, useState } from 'react';
import { useAuthStore } from '../store/index';
import { Overlay } from '../ui';
import { translateAuthError } from '../lib/authErrors';
import { isUsernameAvailable, USERNAME_RE } from '../lib/profile';
import { useT } from '../i18n';

interface Props { onClose: () => void; }

export const Field: React.FC<{
  label: string; placeholder: string; value: string;
  type?: string; autoComplete?: string; onChange: (v: string) => void;
}> = ({ label, placeholder, value, type = 'text', autoComplete, onChange }) => {
  const [focused, setFocused] = useState(false);
  const id = useId();
  return (
    <div>
      <label htmlFor={id} style={{
        display: 'block', fontSize: '11px', fontWeight: 700,
        color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '1.2px', marginBottom: '8px'
      }}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        required
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        style={{
          display: 'block',
          width: '100%',
          padding: '13px 16px',
          borderRadius: '12px',
          border: `2px solid ${focused ? 'var(--gold)' : 'rgba(255,255,255,0.1)'}`,
          background: focused ? 'rgba(201,162,39,0.05)' : 'rgba(255,255,255,0.04)',
          color: 'var(--text-primary)',
          fontSize: '14px',
          outline: 'none',
          transition: 'border-color 0.15s, background 0.15s',
          boxSizing: 'border-box',
          fontFamily: 'Inter, system-ui, sans-serif',
        }}
      />
    </div>
  );
};

export const AuthModal: React.FC<Props> = ({ onClose }) => {
  const t = useT();
  const { signInEmail, signUpEmail, resetPassword } = useAuthStore();
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError]       = useState<string | null>(null);
  const [loading, setLoading]   = useState(false);
  const [success, setSuccess]   = useState(false);

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    if (mode === 'reset') {
      if (!email.trim()) { setError(t('Email requis')); return; }
      setLoading(true);
      const err = await resetPassword(email.trim());
      setLoading(false);
      if (err) setError(translateAuthError(err));
      else setSuccess(true);
      return;
    }
    if (!email.trim() || !password.trim()) { setError(t('Email et mot de passe requis')); return; }
    if (mode === 'signup' && !username.trim()) { setError(t('Pseudo requis')); return; }
    if (mode === 'signup' && !USERNAME_RE.test(username.trim())) { setError(t('Pseudo : 2 à 30 caractères (lettres, chiffres, _ . -)')); return; }
    if (mode === 'signup' && password.length < 6) { setError(t('Mot de passe : 6 caractères minimum')); return; }
    if (mode === 'signup' && (await isUsernameAvailable(username.trim())) === false) { setError(t('Ce pseudo est déjà pris')); return; }
    setLoading(true);
    let err: string | null = null;
    if (mode === 'login') {
      err = await signInEmail(email.trim(), password);
    } else {
      err = await signUpEmail(email.trim(), password, username.trim());
      if (!err) { setSuccess(true); setLoading(false); return; }
    }
    if (err) setError(translateAuthError(err));
    else onClose();
    setLoading(false);
  };

  if (success) return (
    <Overlay onClose={onClose} label={t('Vérifie tes emails')}>
      <div style={{ background: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px', padding: '48px 36px', maxWidth: '380px', width: '100%', textAlign: 'center' }}>
        <div style={{ width: '72px', height: '72px', borderRadius: '50%', background: 'rgba(46,204,113,0.12)', border: '2px solid rgba(46,204,113,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px', margin: '0 auto 24px' }}>✉️</div>
        <h2 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '10px' }}>{t('Vérifie tes emails')}</h2>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: '28px' }}>
          {mode === 'reset' ? t('Lien de réinitialisation envoyé à ') : t('Lien de confirmation envoyé à ')}<strong style={{ color: 'var(--text-primary)' }}>{email}</strong>
        </p>
        <button onClick={onClose} style={{ padding: '13px 32px', borderRadius: '12px', background: 'var(--gold)', color: '#000', fontWeight: 800, fontSize: '14px', border: 'none', cursor: 'pointer' }}>
          {t('Fermer')}
        </button>
      </div>
    </Overlay>
  );

  return (
    <Overlay onClose={onClose} label={mode === 'login' ? t('Connexion') : mode === 'signup' ? t('Inscription') : t('Mot de passe oublié')}>
      <div style={{
        width: '100%', maxWidth: '440px',
        background: 'var(--bg-card)',
        border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '24px',
        overflow: 'hidden',
        boxShadow: '0 32px 80px rgba(0,0,0,0.8)',
      }}>

        {/* ── TOP BAND ── */}
        <div style={{
          padding: '32px 36px 28px',
          background: 'linear-gradient(160deg, #0F1E3A 0%, #0D1526 100%)',
          borderBottom: '1px solid rgba(255,255,255,0.07)',
          position: 'relative',
        }}>
          {/* Gold accent line */}
          <div style={{ position: 'absolute', top: 0, left: '36px', right: '36px', height: '2px', background: 'linear-gradient(90deg, transparent, #C9A227, transparent)', borderRadius: '0 0 2px 2px' }} />

          {/* Close */}
          <button type="button" onClick={onClose} aria-label={t('Fermer')} style={{
            position: 'absolute', top: '20px', right: '20px',
            width: '30px', height: '30px', borderRadius: '8px',
            background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
            color: 'var(--text-tertiary)', fontSize: '20px', lineHeight: 1,
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>×</button>

          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
            <span style={{ fontSize: '26px' }}>⚽</span>
            <span style={{ fontSize: '19px', fontWeight: 800, letterSpacing: '-0.5px', color: 'var(--text-primary)' }}>
              Panini<span style={{ color: 'var(--gold)' }}>Base</span>
            </span>
          </div>

          <h2 style={{ fontSize: '28px', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.8px', lineHeight: 1.1, marginBottom: '8px' }}>
            {mode === 'login' ? t('Bon retour 👋') : mode === 'signup' ? t('Rejoins-nous 🎉') : t('Mot de passe oublié')}
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
            {mode === 'login'
              ? t('Connecte-toi pour retrouver ta collection')
              : mode === 'signup'
                ? t('Crée ton compte et commence à collectionner')
                : t("On t'envoie un lien pour en choisir un nouveau")}
          </p>
        </div>

        {/* ── BODY ── */}
        <form onSubmit={handleSubmit} noValidate style={{ padding: '28px 36px 36px' }}>

          {/* Toggle connexion / inscription */}
          <div style={{
            display: 'flex', gap: '4px', padding: '4px',
            borderRadius: '12px',
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            marginBottom: '28px',
          }}>
            {(['login', 'signup'] as const).map((m) => (
              <button
                type="button"
                key={m}
                onClick={() => { setMode(m); setError(null); }}
                style={{
                  flex: 1, padding: '10px', borderRadius: '9px',
                  fontSize: '13px', fontWeight: mode === m ? 700 : 400,
                  color: mode === m ? 'var(--text-primary)' : 'var(--text-tertiary)',
                  background: mode === m ? '#1A2744' : 'transparent',
                  border: mode === m ? '1px solid rgba(255,255,255,0.12)' : '1px solid transparent',
                  cursor: 'pointer', transition: 'all 0.15s',
                  boxShadow: mode === m ? '0 2px 8px rgba(0,0,0,0.4)' : 'none',
                  fontFamily: 'Inter, system-ui, sans-serif',
                }}
              >
                {m === 'login' ? t('Connexion') : t('Inscription')}
              </button>
            ))}
          </div>

          {/* Fields */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', marginBottom: '24px' }}>
            {mode === 'signup' && (
              <Field label={t('Pseudo')} placeholder={t('ton_pseudo')} autoComplete="nickname" value={username} onChange={setUsername} />
            )}
            <Field label={t('Email')} type="email" placeholder={t('toi@email.com')} autoComplete="email" value={email} onChange={setEmail} />
            {mode !== 'reset' && (
              <Field label={t('Mot de passe')} type="password" placeholder="••••••••" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={password} onChange={setPassword} />
            )}
            {mode === 'login' && (
              <button type="button" onClick={() => { setMode('reset'); setError(null); }} style={{ alignSelf: 'flex-end', marginTop: '-8px', background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline', fontFamily: 'inherit' }}>
                {t('Mot de passe oublié ?')}
              </button>
            )}
            {mode === 'reset' && (
              <button type="button" onClick={() => { setMode('login'); setError(null); }} style={{ alignSelf: 'flex-start', marginTop: '-8px', background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '12px', cursor: 'pointer', textDecoration: 'underline', fontFamily: 'inherit' }}>
                {t('← Retour à la connexion')}
              </button>
            )}
          </div>

          {/* Error */}
          {error && (
            <div role="alert" style={{
              marginBottom: '20px', padding: '13px 16px', borderRadius: '12px',
              background: 'rgba(231,76,60,0.08)', border: '1px solid rgba(231,76,60,0.18)',
              fontSize: '13px', color: '#ff7675',
              display: 'flex', alignItems: 'center', gap: '10px',
            }}>
              ⚠️ {error}
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            style={{
              display: 'block', width: '100%', padding: '15px',
              borderRadius: '12px',
              background: loading ? 'rgba(201,162,39,0.35)' : 'var(--gold)',
              color: loading ? 'rgba(0,0,0,0.5)' : '#000',
              fontWeight: 800, fontSize: '15px',
              border: 'none', cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.15s',
              letterSpacing: '0.3px',
              fontFamily: 'Inter, system-ui, sans-serif',
              boxSizing: 'border-box',
            }}
          >
            {loading ? '...' : mode === 'login' ? t('→ Se connecter') : mode === 'signup' ? t('🎉 Créer mon compte') : t('✉️ Recevoir un lien')}
          </button>

          <p style={{ textAlign: 'center', marginTop: '16px', fontSize: '12px', color: 'var(--text-tertiary)' }}>
            {t('Tes données sont sécurisées · Aucune CB requise')}
          </p>
        </form>
      </div>
    </Overlay>
  );
};
