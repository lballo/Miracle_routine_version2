import { Routine, Tag, TimeSlot } from '../types';

// ─── Cover image ──────────────────────────────────────────────────────────────
// Le `cover` est le nom de fichier renseigné dans la colonne Image de Notion.
// Les fichiers vivent dans public/img → servis à la racine /img/<fichier>.
// Repli sur la convention /img/{id}.webp si `cover` n'est pas renseigné.
export function coverSrc(r: Routine): string {
  const c = r.cover?.trim();
  if (c) return c.startsWith('/') ? c : `/img/${c}`;
  return `/img/${r.id}.webp`;
}

// Teinte crépuscule de repli (par tag) quand l'image manque ou échoue.
const TAG_TINT: Record<Tag, string> = {
  'Présence': '#2b2740',
  'Sérénité': '#20283a',
  'Énergie': '#3a2a1c',
  'Émotions': '#2a2433',
  'Focus': '#2c2438',
};
export const coverTint = (r: Routine): string => TAG_TINT[r.tag];

// ─── Tempo (court / moyen / long) ─────────────────────────────────────────────
// Calé sur les seuils de la colonne "Tag durée" de Notion :
// court < 30 min · moyen 30–40 min · long > 40 min.
export type Tempo = 'court' | 'moyen' | 'long';

export function tempoOf(r: Routine): Tempo {
  const m = r.durationMinutes;
  if (m < 30) return 'court';
  if (m <= 40) return 'moyen';
  return 'long';
}

export const TEMPO_LABELS: Record<Tempo, string> = {
  court: 'Court',
  moyen: 'Moyen',
  long: 'Long',
};

// ─── Moments ──────────────────────────────────────────────────────────────────
export const MOMENT_LABELS: Record<TimeSlot, string> = {
  matin: 'Matin',
  pause: 'Pause',
  soir: 'Soir',
};
