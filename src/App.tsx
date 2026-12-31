import React, { Suspense, lazy, useEffect, useState, useRef } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore, useCollectionStore } from './store/index';
import { GlobalSearch } from './components/GlobalSearch';
import { ShortcutsHelp } from './components/ShortcutsHelp';
import { OnboardingTour } from './components/OnboardingTour';
import { LanguagePicker } from './components/LanguagePicker';
import { useT, useLangStore, t as tr, N_ } from './i18n';
import { HomeView } from './views/HomeView';
import { AuthModal } from './components/AuthModal';
import { NotFound } from './components/NotFound';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NewPasswordModal } from './components/NewPasswordModal';
import { ProfileSettings } from './components/ProfileSettings';
import { paths } from './hooks/useNav';
import { useOnline } from './hooks/useOnline';
import { Avatar, Button, Overlay } from './ui';

// Vues secondaires chargées à la demande (recharts n'est chargé qu'avec la page Collection)
const AlbumView  = lazy(() => import('./views/AlbumView').then((m) => ({ default: m.AlbumView })));
const PlayerView = lazy(() => import('./views/PlayerView').then((m) => ({ default: m.PlayerView })));
const TradeView  = lazy(() => import('./views/TradeView').then((m) => ({ default: m.TradeView })));
const PublicProfileView = lazy(() => import('./views/PublicProfileView').then((m) => ({ default: m.PublicProfileView })));
const ShareView  = lazy(() => import('./views/ShareView').then((m) => ({ default: m.ShareView })));
const StatsView  = lazy(() => import('./views/StatsView').then((m) => ({ default: m.StatsView })));
const QuestsView = lazy(() => import('./views/QuestsView').then((m) => ({ default: m.QuestsView })));
const QuestView  = lazy(() => import('./views/QuestView').then((m) => ({ default: m.QuestView })));
const LineupView = lazy(() => import('./views/LineupView').then((m) => ({ default: m.LineupView })));
const AboutView  = lazy(() => import('./views/AboutView').then((m) => ({ default: m.AboutView })));
const AlbumStatsView = lazy(() => import('./views/AlbumStatsView').then((m) => ({ default: m.AlbumStatsView })));

const Loading = () => (
  <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)' }}>{tr('Chargement…')}</div>
);

/** Ancien format de lien ?trade=CODE → /echanges?code=CODE */
function LegacyTradeRedirect() {
  const { search } = useLocation();
  const code = new URLSearchParams(search).get('trade');
  return code ? <Navigate to={paths.trade(code)} replace /> : <HomeView />;
}

type NavTab = 'home' | 'collection' | 'challenges' | 'trade';

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const t = useT();
  const lang = useLangStore((s) => s.lang);
  const { user, loading, init, signOut, recovery } = useAuthStore();
  const username = user?.user_metadata?.username ?? user?.email?.split('@')[0] ?? t('Moi');

  const navActive: NavTab =
    location.pathname.startsWith('/echanges') ? 'trade'
    : location.pathname.startsWith('/collection') ? 'collection'
    : /^\/(quetes|onze)/.test(location.pathname) ? 'challenges'
    : 'home';
  const [showAuth, setShowAuth]           = useState(false);
  const [showUserMenu, setShowUserMenu]   = useState(false);
  const [showMobileSheet, setShowMobileSheet] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const syncError = useCollectionStore((s) => s.syncError);
  const dismissSyncError = useCollectionStore((s) => s.dismissSyncError);

  useEffect(() => { init(); }, [init]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const online = useOnline();
  const pendingCount = useCollectionStore((s) => Object.keys(s.pendingSync).length);
  const [updateReady, setUpdateReady] = useState(false);
  useEffect(() => {
    const onUpdate = () => setUpdateReady(true);
    window.addEventListener('sw-update-available', onUpdate);
    return () => window.removeEventListener('sw-update-available', onUpdate);
  }, []);

  // Ferme le menu desktop si clic extérieur
  useEffect(() => {
    if (!showUserMenu) return;
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node))
        setShowUserMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showUserMenu]);

  const handleNav = (target: NavTab) => {
    if (target === 'home')       navigate(paths.home());
    if (target === 'trade')      navigate(paths.trade());
    if (target === 'collection') navigate(paths.collection());
    if (target === 'challenges') navigate(paths.quests());
  };


  const handleSignOut = async () => {
    setShowUserMenu(false);
    setShowMobileSheet(false);
    await signOut();
  };

  // Quel onglet est actif visuellement ?
  const isNavActive = (key: NavTab) => navActive === key;

  const navItems: Array<{ key: NavTab; icon: string; label: string }> = [
    { key: 'home',       icon: '⚽', label: N_('Albums') },
    { key: 'collection', icon: '❤️', label: N_('Collection') },
    { key: 'challenges', icon: '🎯', label: N_('Défis') },
    { key: 'trade',      icon: '🔄', label: N_('Échanges') },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', fontSize: '13px', fontFamily: 'var(--font-sans)', background: 'var(--bg-base)', color: 'var(--text-primary)' }}>

      {/* ── Topbar ── */}
      <header style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: '12px', padding: '0 16px', height: '48px', background: 'var(--bg-card)', borderBottom: '1px solid rgba(255,255,255,0.07)', boxShadow: '0 1px 0 rgba(0,0,0,0.4)', zIndex: 20, position: 'relative' }}>

        {/* Logo */}
        <button onClick={() => handleNav('home')} style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'none', border: 'none', cursor: 'pointer', flexShrink: 0 }}>
          <span style={{ fontSize: '18px' }}>⚽</span>
          <span style={{ fontSize: '15px', fontWeight: 800, letterSpacing: '-0.3px', color: 'var(--text-primary)' }}>
            Panini<span style={{ color: 'var(--gold)' }}>Base</span>
          </span>
          <span style={{ fontSize: '10px', fontWeight: 700, padding: '2px 5px', borderRadius: '4px', background: 'rgba(201,162,39,0.15)', border: '1px solid rgba(201,162,39,0.3)', color: 'var(--gold)', letterSpacing: '0.8px' }}>
            BETA
          </span>
        </button>

        {/* Search */}
        <div className="desktop-search" style={{ flex: 1, maxWidth: '300px' }}>
          <GlobalSearch />
        </div>

        {/* Nav desktop */}
        <nav className="desktop-nav" style={{ display: 'flex', gap: '4px', marginLeft: 'auto', flexShrink: 0 }}>
          {navItems.map(({ key, icon, label }) => (
            <button
              key={key}
              onClick={() => handleNav(key)}
              aria-current={isNavActive(key) ? 'page' : undefined}
              style={{
                display: 'flex', alignItems: 'center', gap: '5px',
                padding: '6px 12px', borderRadius: '8px', fontSize: '11.5px',
                fontWeight: isNavActive(key) ? 600 : 400,
                color: isNavActive(key) ? 'var(--text-primary)' : 'var(--text-tertiary)',
                background: isNavActive(key) ? 'rgba(255,255,255,0.07)' : 'transparent',
                border: `1px solid ${isNavActive(key) ? 'rgba(255,255,255,0.12)' : 'transparent'}`,
                cursor: 'pointer', transition: 'all 0.12s',
              }}
            >
              <span className="nav-icon">{icon}</span>{t(label)}
            </button>
          ))}
        </nav>

        {/* Auth */}
        {!loading && (
          <div ref={menuRef} className="header-auth" style={{ position: 'relative', flexShrink: 0 }}>
            {user ? (
              <>
                <button
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  aria-haspopup="menu"
                  aria-expanded={showUserMenu}
                  style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '6px 12px', borderRadius: '10px', background: showUserMenu ? 'rgba(201,162,39,0.1)' : 'rgba(255,255,255,0.05)', border: `1px solid ${showUserMenu ? 'rgba(201,162,39,0.3)' : 'rgba(255,255,255,0.1)'}`, cursor: 'pointer', transition: 'all 0.15s' }}
                >
                  <Avatar name={username} size={22} />
                  <span style={{ fontSize: '12px', color: 'var(--text-secondary)', maxWidth: '100px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{username}</span>
                  <span style={{ fontSize: '10.5px', color: 'var(--text-tertiary)', display: 'inline-block', transform: showUserMenu ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }}>▼</span>
                </button>

                {showUserMenu && (
                  <div style={{ position: 'absolute', right: 0, top: 'calc(100% + 8px)', zIndex: 100, width: '220px', background: 'var(--bg-card)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '16px', boxShadow: '0 16px 48px rgba(0,0,0,0.7)', overflow: 'hidden' }}>
                    <div style={{ height: '2px', background: 'linear-gradient(90deg, transparent, #C9A227, transparent)' }} />
                    <div style={{ padding: '16px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <Avatar name={username} size={36} />
                        <div style={{ minWidth: 0 }}>
                          <p style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>{username}</p>
                          <p style={{ fontSize: '11px', color: 'var(--text-tertiary)', margin: '2px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</p>
                        </div>
                      </div>
                    </div>
                    <div style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                      <ProfileSettings onNavigate={() => setShowUserMenu(false)} />
                    </div>
                    <div style={{ padding: '10px 12px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                      <LanguagePicker compact />
                    </div>
                    <div style={{ padding: '8px' }}>
                      <button
                        onClick={() => { setShowUserMenu(false); navigate(paths.about()); }}
                        style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%', padding: '10px 12px', borderRadius: '10px', fontSize: '13px', color: 'var(--text-secondary)', background: 'none', border: 'none', cursor: 'pointer', transition: 'background 0.12s', fontFamily: 'inherit' }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                      >
                        {t('⚙️ Compte et confidentialité')}
                      </button>
                      <button
                        onClick={handleSignOut}
                        style={{ display: 'flex', alignItems: 'center', gap: '10px', width: '100%', padding: '10px 12px', borderRadius: '10px', fontSize: '13px', color: '#ff7675', background: 'none', border: 'none', cursor: 'pointer', transition: 'background 0.12s', fontFamily: 'inherit' }}
                        onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(231,76,60,0.1)')}
                        onMouseLeave={(e) => (e.currentTarget.style.background = 'none')}
                      >
                        {t('🚪 Se déconnecter')}
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <Button onClick={() => setShowAuth(true)} style={{ padding: '7px 14px', borderRadius: '10px', fontSize: '12px' }}>
                {t('Connexion')}
              </Button>
            )}
          </div>
        )}
      </header>

      {/* ── Main ── */}
      <main style={{ display: 'flex', flex: 1, minHeight: 0, overflow: 'hidden' }}>
        <ErrorBoundary resetKey={location.pathname}>
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<LegacyTradeRedirect />} />
              <Route path="/album/:editionId" element={<AlbumView />} />
              <Route path="/joueur/:playerKey" element={<PlayerView />} />
              <Route path="/collection" element={<StatsView />} />
              <Route path="/collection/:editionId" element={<AlbumStatsView />} />
              <Route path="/echanges" element={<TradeView onSignIn={() => setShowAuth(true)} />} />
              <Route path="/u/:username" element={<PublicProfileView />} />
              <Route path="/quetes" element={<QuestsView />} />
              <Route path="/quetes/:questId" element={<QuestView />} />
              <Route path="/onze" element={<LineupView />} />
              <Route path="/a-propos" element={<AboutView />} />
              <Route path="/partage/:editionId" element={<ShareView />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>

      <ShortcutsHelp />
      <OnboardingTour />

      {/* ── Mobile bottom nav ── */}
      <nav className="mobile-nav" style={{ flexShrink: 0, display: 'flex', background: 'var(--bg-card)', borderTop: '1px solid rgba(255,255,255,0.07)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {navItems.map(({ key, icon, label }) => (
          <button
            key={key}
            onClick={() => handleNav(key)}
            aria-current={isNavActive(key) ? 'page' : undefined}
            style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '3px', padding: '10px 0', background: 'none', border: 'none', cursor: 'pointer', color: isNavActive(key) ? 'var(--gold)' : 'var(--text-tertiary)', transition: 'color 0.15s' }}
          >
            <span style={{ fontSize: '20px', lineHeight: 1 }}>{icon}</span>
            <span style={{ fontSize: '11px', fontWeight: isNavActive(key) ? 700 : 400 }}>{t(label)}</span>
          </button>
        ))}
        {/* Compte mobile */}
        <button
          onClick={() => user ? setShowMobileSheet(true) : setShowAuth(true)}
          style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '3px', padding: '10px 0', background: 'none', border: 'none', cursor: 'pointer', color: user ? 'var(--gold)' : 'var(--text-tertiary)', transition: 'color 0.15s' }}
        >
          <Avatar name={user ? username : null} size={24} active={!!user} />
          <span style={{ fontSize: '11px', fontWeight: user ? 700 : 400 }}>{user ? username : t('Compte')}</span>
        </button>
      </nav>

      {/* ── Mobile user sheet ── */}
      {showMobileSheet && (
        <Overlay onClose={() => setShowMobileSheet(false)} label={t('Mon compte')} placement="bottom" background="rgba(4,8,20,0.85)">
          <div style={{ background: 'var(--bg-card)', borderTop: '1px solid rgba(255,255,255,0.1)', borderRadius: '24px 24px 0 0', padding: '0 0 40px' }}>
            <div style={{ height: '2px', background: 'linear-gradient(90deg, transparent, #C9A227, transparent)', borderRadius: '24px 24px 0 0', marginBottom: '16px' }} />
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '20px' }}>
              <div style={{ width: '36px', height: '4px', borderRadius: '2px', background: 'rgba(255,255,255,0.15)' }} />
            </div>
            <div style={{ margin: '0 20px 20px', padding: '16px', borderRadius: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', gap: '14px' }}>
              <Avatar name={username} size={52} />
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>{username}</p>
                <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', margin: '3px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.email}</p>
              </div>
            </div>
            <div style={{ margin: '0 20px 16px', borderRadius: '16px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
              <ProfileSettings onNavigate={() => setShowMobileSheet(false)} />
            </div>
            <div style={{ margin: '0 20px 16px' }}>
              <LanguagePicker />
            </div>
            <div style={{ padding: '0 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <Button variant="ghost" block onClick={() => { setShowMobileSheet(false); navigate(paths.about()); }} style={{ padding: '14px', fontSize: '14px', borderRadius: '14px' }}>
                {t('⚙️ Compte et confidentialité')}
              </Button>
              <Button variant="danger" block onClick={handleSignOut} style={{ padding: '16px', fontSize: '15px', borderRadius: '14px' }}>
                {t('🚪 Se déconnecter')}
              </Button>
            </div>
          </div>
        </Overlay>
      )}

      {/* ── Hors ligne / nouvelle version ── */}
      {(!online || (pendingCount > 0 && !syncError)) && (
        <div role="status" style={{ position: 'fixed', left: '50%', top: '56px', transform: 'translateX(-50%)', zIndex: 150, padding: '6px 12px', borderRadius: '999px', background: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', fontSize: '11px', boxShadow: '0 4px 16px rgba(0,0,0,0.4)', whiteSpace: 'nowrap' }}>
          {!online ? t('📴 Hors ligne') : t('🔄 Synchronisation…')}
          {pendingCount > 0 && ` · ${t('{n} modification en attente|{n} modifications en attente', { n: pendingCount })}`}
        </div>
      )}
      {updateReady && (
        <div role="status" style={{ position: 'fixed', left: '50%', bottom: '84px', transform: 'translateX(-50%)', zIndex: 150, display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 14px', borderRadius: '12px', background: 'var(--bg-elevated)', border: '1px solid var(--border-gold)', color: 'var(--text-primary)', fontSize: '12px', boxShadow: '0 8px 24px rgba(0,0,0,0.5)' }}>
          {t('✨ Nouvelle version disponible')}
          <Button onClick={() => window.location.reload()} style={{ padding: '6px 12px', fontSize: '12px', borderRadius: '8px' }}>{t('Mettre à jour')}</Button>
        </div>
      )}

      {/* ── Erreur de synchronisation ── */}
      {online && syncError && (
        <div role="alert" style={{ position: 'fixed', left: '50%', bottom: '84px', transform: 'translateX(-50%)', zIndex: 150, display: 'flex', alignItems: 'center', gap: '10px', maxWidth: 'calc(100vw - 32px)', padding: '10px 14px', borderRadius: '12px', background: '#2a1215', border: '1px solid rgba(231,76,60,0.4)', color: '#ff7675', fontSize: '12px', boxShadow: '0 8px 24px rgba(0,0,0,0.5)' }}>
          <span>{t('⚠️ Synchronisation impossible ({error}). Tes changements restent sur cet appareil et seront renvoyés automatiquement.', { error: syncError })}</span>
          <button onClick={dismissSyncError} aria-label={t('Fermer')} style={{ background: 'none', border: 'none', color: '#ff7675', fontSize: '16px', cursor: 'pointer' }}>×</button>
        </div>
      )}

      {/* ── Auth modal ── */}
      {showAuth && <AuthModal onClose={() => setShowAuth(false)} />}
      {recovery && <NewPasswordModal />}
    </div>
  );
}
