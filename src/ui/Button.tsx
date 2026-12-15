import React from 'react';

type Variant = 'primary' | 'ghost' | 'danger';

const VARIANTS: Record<Variant, React.CSSProperties> = {
  primary: { background: 'var(--gold)', color: '#000', border: 'none' },
  ghost:   { background: 'rgba(255,255,255,0.05)', color: 'var(--text-secondary)', border: '1px solid rgba(255,255,255,0.1)' },
  danger:  { background: 'rgba(231,76,60,0.08)', color: '#ff7675', border: '1px solid rgba(231,76,60,0.2)' },
};

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  block?: boolean;
}

/** Bouton de base de l'app : trois variantes, pleine largeur en option. */
export const Button: React.FC<Props> = ({ variant = 'primary', block, style, disabled, ...rest }) => (
  <button
    type="button"
    disabled={disabled}
    {...rest}
    style={{
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
      padding: '10px 18px', borderRadius: '12px', fontSize: '13px', fontWeight: 700,
      fontFamily: 'inherit', cursor: disabled ? 'default' : 'pointer',
      opacity: disabled ? 0.6 : 1, transition: 'all 0.15s',
      width: block ? '100%' : undefined, boxSizing: 'border-box',
      ...VARIANTS[variant],
      ...style,
    }}
  />
);
