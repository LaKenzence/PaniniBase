import React from 'react';
import { LANGS, useLangStore, useT } from '../i18n';

/** Choix de la langue : trois boutons drapeau, la langue active est mise en avant. */
export const LanguagePicker: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const t = useT();
  const lang = useLangStore((s) => s.lang);
  const setLang = useLangStore((s) => s.setLang);
  return (
    <div role="group" aria-label={t('Langue')} style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
      {LANGS.map((l) => {
        const active = l.id === lang;
        return (
          <button
            key={l.id}
            type="button"
            lang={l.id}
            aria-pressed={active}
            onClick={() => setLang(l.id)}
            style={{
              display: 'flex', alignItems: 'center', gap: '5px', padding: compact ? '4px 8px' : '6px 10px', borderRadius: '8px',
              fontSize: '12px', fontFamily: 'inherit', cursor: 'pointer', fontWeight: active ? 700 : 400,
              color: active ? 'var(--gold)' : 'var(--text-secondary)',
              background: active ? 'rgba(201,162,39,0.12)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${active ? 'rgba(201,162,39,0.35)' : 'rgba(255,255,255,0.08)'}`,
            }}
          >
            <span aria-hidden="true">{l.flag}</span>{l.label}
          </button>
        );
      })}
    </div>
  );
};
