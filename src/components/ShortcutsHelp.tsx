import React, { useEffect, useState } from 'react';
import { Overlay } from '../ui';
import { N_, useT } from '../i18n';

/** Événement qui ouvre l'aide depuis n'importe quel bouton (ex : l'indice de l'album). */
export const OPEN_SHORTCUTS_EVENT = 'paninibase:shortcuts';

export function openShortcutsHelp() {
  window.dispatchEvent(new Event(OPEN_SHORTCUTS_EVENT));
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = isMac ? '⌘' : 'Ctrl';

export const SHORTCUT_GROUPS: { title: string; items: { keys: string[]; label: string }[] }[] = [
  {
    title: N_('Partout'),
    items: [
      { keys: [MOD, 'K'], label: N_('Rechercher un joueur ou un sticker') },
      { keys: ['?'], label: N_('Afficher cette aide') },
      { keys: [N_('Échap')], label: N_('Fermer une fenêtre') },
    ],
  },
  {
    title: N_('Album'),
    items: [
      { keys: [N_('Espace')], label: N_('Cocher ou décocher le sticker ouvert') },
      { keys: ['S'], label: N_('Activer la sélection multiple') },
      { keys: [N_('Échap')], label: N_('Fermer la fiche ou quitter la sélection') },
    ],
  },
  {
    title: N_('Mode scan'),
    items: [
      { keys: ['←'], label: N_("Je l'ai") },
      { keys: [N_('Espace')], label: N_("Je l'ai") },
      { keys: ['→'], label: N_('Passer') },
      { keys: ['⌫'], label: N_('Revenir au sticker précédent') },
      { keys: [MOD, 'Z'], label: N_('Annuler') },
    ],
  },
];

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable;
}

const Key: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <kbd style={{
    display: 'inline-block', minWidth: '22px', padding: '2px 6px', textAlign: 'center',
    fontSize: '11px', fontFamily: 'inherit', fontWeight: 700,
    color: 'var(--text-primary)', background: 'rgba(255,255,255,0.08)',
    border: '1px solid rgba(255,255,255,0.15)', borderBottomWidth: '2px', borderRadius: '6px',
  }}>{children}</kbd>
);

/** Aide des raccourcis clavier, ouverte avec « ? » (hors saisie) ou openShortcutsHelp(). */
export const ShortcutsHelp: React.FC = () => {
  const t = useT();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '?' || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      e.preventDefault();
      setOpen((v) => !v);
    };
    const onOpen = () => setOpen(true);
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_SHORTCUTS_EVENT, onOpen);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener(OPEN_SHORTCUTS_EVENT, onOpen);
    };
  }, []);

  if (!open) return null;

  return (
    <Overlay onClose={() => setOpen(false)} label={t('Raccourcis clavier')} zIndex={300}>
      <div style={{
        width: '100%', maxWidth: '420px', maxHeight: '85vh', overflowY: 'auto',
        background: 'var(--bg-elevated)', border: '1px solid rgba(255,255,255,0.1)',
        borderRadius: '16px', padding: '20px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '14px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>{t('⌨️ Raccourcis clavier')}</h2>
          <button
            onClick={() => setOpen(false)}
            aria-label={t('Fermer')}
            style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '18px', cursor: 'pointer' }}
          >✕</button>
        </div>
        {SHORTCUT_GROUPS.map((group) => (
          <section key={group.title} style={{ marginBottom: '14px' }}>
            <h3 style={{ fontSize: '10px', textTransform: 'uppercase', letterSpacing: '0.8px', color: 'var(--gold)', margin: '0 0 6px' }}>{t(group.title)}</h3>
            <dl style={{ margin: 0 }}>
              {group.items.map((item) => (
                <div key={item.keys.join('+') + item.label} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '5px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <dt style={{ display: 'flex', gap: '4px', minWidth: '90px' }}>
                    {item.keys.map((k) => <Key key={k}>{t(k)}</Key>)}
                  </dt>
                  <dd style={{ margin: 0, fontSize: '12px', color: 'var(--text-secondary)' }}>{t(item.label)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Overlay>
  );
};
