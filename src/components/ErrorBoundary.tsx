import React from 'react';
import { Button } from '../ui';
import { t } from '../i18n';

interface Props {
  children: React.ReactNode;
  /** Change de valeur (ex. l'URL) → l'erreur est oubliée et on réessaie d'afficher */
  resetKey?: string;
  /** true : écran plein (erreur au niveau de toute l'appli) */
  fullScreen?: boolean;
}

interface State {
  error: Error | null;
}

/** Fichier de l'appli introuvable : en général, une nouvelle version a été déployée depuis l'ouverture de la page. */
export const isChunkLoadError = (e: unknown) =>
  e instanceof Error && /dynamically imported module|Importing a module script failed|Loading chunk/i.test(e.message);

const RELOAD_FLAG = 'paninibase-chunk-reload';

/**
 * Affiche un écran de secours au lieu d'une page blanche quand un composant plante.
 * Après un déploiement, une page ouverte peut réclamer un ancien fichier qui n'existe plus :
 * on recharge alors une fois automatiquement pour récupérer la nouvelle version.
 */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[PaniniBase] erreur non gérée :', error, info.componentStack);
    if (isChunkLoadError(error) && !sessionStorage.getItem(RELOAD_FLAG)) {
      sessionStorage.setItem(RELOAD_FLAG, '1');
      window.location.reload();
    }
  }

  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    const chunk = isChunkLoadError(error);
    return (
      <div
        role="alert"
        style={{
          flex: 1, minHeight: this.props.fullScreen ? '100vh' : undefined,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          padding: '32px 24px', textAlign: 'center', background: this.props.fullScreen ? 'var(--bg-base)' : undefined,
          color: 'var(--text-primary)', fontFamily: 'var(--font-sans)',
        }}
      >
        <div style={{ fontSize: '40px', marginBottom: '12px' }}>{chunk ? '🔄' : '😵'}</div>
        <h1 style={{ fontSize: '17px', fontWeight: 800, margin: '0 0 8px' }}>
          {chunk ? t('Une nouvelle version est en ligne') : t('Oups, cette page a planté')}
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '340px', lineHeight: 1.6, margin: '0 0 20px' }}>
          {chunk
            ? t('Recharge la page pour la récupérer.')
            : t('Recharge la page pour réessayer. Ta collection est sauvegardée, tu ne perds rien.')}
        </p>
        <Button onClick={() => { sessionStorage.removeItem(RELOAD_FLAG); window.location.reload(); }}>{t('↻ Recharger')}</Button>
      </div>
    );
  }
}
