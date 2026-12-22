/** Traduit les messages d'erreur Supabase Auth les plus courants. */
const MESSAGES: Array<[RegExp, string]> = [
  [/invalid login credentials/i, 'Email ou mot de passe incorrect'],
  [/email not confirmed/i, 'Confirme ton email avant de te connecter (vérifie tes spams)'],
  [/user already registered/i, 'Un compte existe déjà avec cet email'],
  [/password should be at least/i, 'Mot de passe trop court (6 caractères minimum)'],
  [/unable to validate email|invalid email/i, 'Adresse email invalide'],
  [/rate limit|too many requests/i, 'Trop de tentatives, réessaie dans quelques minutes'],
  [/failed to fetch|network/i, 'Connexion impossible, vérifie ton réseau'],
  [/same.*password|different from the old/i, 'Le nouveau mot de passe doit être différent de l\'ancien'],
];

export function translateAuthError(message: string): string {
  for (const [re, fr] of MESSAGES) if (re.test(message)) return fr;
  return message;
}
