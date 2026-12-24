import { useCallback } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Traduction légère : le texte français sert de clé, les dictionnaires en/es
// le traduisent. Une phrase absente d'un dictionnaire reste en français.
// Les dictionnaires sont chargés à la demande : rien de plus à télécharger en français.
// Variables : t('{n} stickers ajoutés', { n: 3 }).

export type Lang = 'fr' | 'en' | 'es';
export const LANGS: Array<{ id: Lang; label: string; flag: string }> = [
  { id: 'fr', label: 'Français', flag: '🇫🇷' },
  { id: 'en', label: 'English', flag: '🇬🇧' },
  { id: 'es', label: 'Español', flag: '🇪🇸' },
];

// Les noms d'équipes (données) passent par le même t() que l'interface
const DICTS: Partial<Record<Lang, Record<string, string>>> = { fr: {} };
const LOADERS: Record<Exclude<Lang, 'fr'>, () => Promise<Record<string, string>>> = {
  en: () => Promise.all([import('./en'), import('./teams')]).then(([d, teams]) => ({ ...teams.TEAMS_EN, ...d.en })),
  es: () => Promise.all([import('./es'), import('./teams')]).then(([d, teams]) => ({ ...teams.TEAMS_ES, ...d.es })),
};
const pending: Partial<Record<Lang, Promise<void>>> = {};

/** Charge le dictionnaire d'une langue (une seule fois), puis fait re-rendre les composants. */
export const loadLang = (lang: Lang): Promise<void> => {
  if (DICTS[lang]) return Promise.resolve();
  pending[lang] ??= LOADERS[lang as Exclude<Lang, 'fr'>]()
    .then((dict) => {
      DICTS[lang] = dict;
      useLangStore.setState((s) => ({ loaded: s.loaded + 1 }));
    })
    .catch((e) => {
      delete pending[lang];
      console.error('[i18n] dictionnaire introuvable :', e);
    });
  return pending[lang]!;
};

const detect = (): Lang => {
  const nav = typeof navigator !== 'undefined' ? navigator.language.slice(0, 2) : 'fr';
  return nav === 'en' || nav === 'es' ? nav : 'fr';
};

interface LangState {
  lang: Lang;
  /** Compteur de dictionnaires chargés : sert à re-rendre une fois un dictionnaire arrivé */
  loaded: number;
  setLang: (l: Lang) => void;
}

export const useLangStore = create<LangState>()(
  persist(
    (set) => ({ lang: detect(), loaded: 0, setLang: (lang) => { set({ lang }); void loadLang(lang); } }),
    { name: 'paninibase-lang', partialize: (s) => ({ lang: s.lang }) },
  ),
);

export type Vars = Record<string, string | number>;

// Pluriel : 'singulier|pluriel' choisi selon vars.n. En français 0 et 1 sont au
// singulier (« 0 doublon »), en anglais et en espagnol seul 1 l'est.
const plural = (lang: Lang, text: string, vars?: Vars) => {
  if (!text.includes('|') || typeof vars?.n !== 'number') return text;
  const [one, many] = text.split('|');
  return (lang === 'fr' ? vars.n > 1 : vars.n !== 1) ? many : one;
};

export const translate = (lang: Lang, fr: string, vars?: Vars): string => {
  const text = plural(lang, DICTS[lang]?.[fr] ?? fr, vars);
  return vars ? text.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m)) : text;
};

/** Nom d'album : « Mexique 1970 » → « Mexico 1970 » (pays traduit, année gardée). */
export const albumName = (label: string, tr: (fr: string) => string) => {
  const m = label.match(/^(.*) (\d{4})$/);
  return m ? `${tr(m[1])} ${m[2]}` : tr(label);
};

/** Nom d'un joueur, ou photo d'équipe traduite : « Photo Mexique » devient « Mexico team photo » en anglais. */
export const playerLabel = (s: { teamName?: string; player?: { name: string } }, tr: (fr: string, vars?: Vars) => string) =>
  s.teamName && s.player?.name === `Photo ${s.teamName}` ? tr('Photo {team}', { team: tr(s.teamName) }) : s.player?.name;

/** Nom affiché d'un sticker : « Écusson Brésil » devient « Brazil badge » en anglais. */
export const stickerName = (s: { category: string; teamName?: string; player?: { name: string } }, tr: (fr: string, vars?: Vars) => string) =>
  s.category === 'badge' ? tr('Écusson {team}', { team: tr(s.teamName ?? '') }) : playerLabel(s, tr) ?? tr(s.teamName ?? '');

/** Pour le code hors composant (store, utilitaires). */
export const t = (fr: string, vars?: Vars) => translate(useLangStore.getState().lang, fr, vars);

/** Dans un composant : re-rend au changement de langue. */
export const useT = () => {
  const lang = useLangStore((s) => s.lang);
  const loaded = useLangStore((s) => s.loaded);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- loaded : nouvelle fonction quand un dictionnaire arrive
  return useCallback((fr: string, vars?: Vars) => translate(lang, fr, vars), [lang, loaded]);
};

/** Marque un texte à traduire plus tard (tableaux de constantes) : renvoie le texte tel quel. */
export const N_ = (fr: string) => fr;

const LOCALES: Record<Lang, string> = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES' };
/** Locale pour formater nombres et dates dans la langue choisie. */
export const useLocale = () => LOCALES[useLangStore((s) => s.lang)];
export const currentLocale = () => LOCALES[useLangStore.getState().lang];
