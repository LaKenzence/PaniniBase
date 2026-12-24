/** Texte en minuscules et sans accents, pour comparer : « Mbappé » → « mbappe ». */
export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
