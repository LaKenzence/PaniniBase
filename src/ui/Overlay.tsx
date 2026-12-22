import React, { useEffect, useRef } from 'react';

interface Props {
  onClose: () => void;
  /** Texte lu par les lecteurs d'écran pour nommer la fenêtre */
  label: string;
  /** center : modale ; bottom : bottom sheet mobile */
  placement?: 'center' | 'bottom';
  zIndex?: number;
  background?: string;
  children: React.ReactNode;
}

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * Fond + fenêtre accessible : role="dialog", fermeture avec Échap ou clic sur le fond,
 * focus placé dans la fenêtre puis rendu à l'élément d'origine, scroll de la page bloqué.
 */
export const Overlay: React.FC<Props> = ({ onClose, label, placement = 'center', zIndex = 100, background = 'rgba(4,8,20,0.88)', children }) => {
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? ref.current)?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); onCloseRef.current(); }
      if (e.key === 'Tab' && ref.current) {
        // Piège à focus : Tab reste dans la fenêtre
        const items = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.hasAttribute('disabled'));
        if (items.length === 0) return;
        const firstEl = items[0], lastEl = items[items.length - 1];
        if (e.shiftKey && document.activeElement === firstEl) { e.preventDefault(); lastEl.focus(); }
        else if (!e.shiftKey && document.activeElement === lastEl) { e.preventDefault(); firstEl.focus(); }
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.body.style.overflow = prevOverflow;
      previous?.focus?.();
    };
  }, []);

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      style={{
        position: 'fixed', inset: 0, zIndex, display: 'flex',
        flexDirection: 'column',
        alignItems: placement === 'center' ? 'center' : 'stretch',
        justifyContent: placement === 'center' ? 'center' : 'flex-end',
        padding: placement === 'center' ? '16px' : 0,
        background, backdropFilter: 'blur(12px)', outline: 'none',
      }}
    >
      {children}
    </div>
  );
};
