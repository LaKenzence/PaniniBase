/** Petite vibration de confirmation (Android ; ignorée ailleurs et si « réduire les animations »). Reprise de la PR 1. */
export const haptic = (ms = 12) => {
  if (typeof navigator === 'undefined' || !navigator.vibrate) return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  try { navigator.vibrate(ms); } catch { /* hors geste utilisateur */ }
};
