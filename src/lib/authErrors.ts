import { t, N_ } from '../i18n';

/** Traduit les messages d'erreur Supabase Auth les plus courants. */
const MESSAGES: Array<[RegExp, string]> = [
  [/invalid login credentials/i, N_('Email ou mot de passe incorrect')],
  [/email not confirmed/i, N_('Confirme ton email avant de te connecter (vérifie tes spams)')],
  [/user already registered/i, N_('Un compte existe déjà avec cet email')],
  [/password should be at least/i, N_('Mot de passe trop court (6 caractères minimum)')],
  [/unable to validate email|invalid email/i, N_('Adresse email invalide')],
  [/rate limit|too many requests/i, N_('Trop de tentatives, réessaie dans quelques minutes')],
  [/failed to fetch|network/i, N_('Connexion impossible, vérifie ton réseau')],
  [/same.*password|different from the old/i, N_('Le nouveau mot de passe doit être différent de l\'ancien')],
];

export function translateAuthError(message: string): string {
  for (const [re, fr] of MESSAGES) if (re.test(message)) return t(fr);
  return message;
}
