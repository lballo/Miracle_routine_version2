import { Tag, Mood, TimeSlot } from '../types';

// ─── Détection du moment de la journée ───────────────────────────────────────
// matin : 04h00 – 11h59 · pause : 12h00 – 17h59 · soir : 18h00 – 03h59
export function getTimeSlot(date: Date = new Date()): TimeSlot {
  const h = date.getHours();
  if (h >= 4 && h < 12) return 'matin';
  if (h >= 12 && h < 18) return 'pause';
  return 'soir';
}

// ─── Salutations & questions par moment ──────────────────────────────────────
export const TIME_SLOT_GREETINGS: Record<TimeSlot, string> = {
  matin: 'Bonjour',
  pause: 'Bon après-midi',
  soir: 'Bonsoir',
};

export const TIME_SLOT_QUESTIONS: Record<TimeSlot, string> = {
  matin: 'Comment vous sentez-vous ce matin ?',
  pause: "Une petite pause, ça vous tente ? J'ai besoin de…",
  soir: 'Comment souhaitez-vous prendre soin de vous ce soir ?',
};

// Libellé utilisé pour désigner ce moment (ex: "Votre suggestion du matin")
export const TIME_SLOT_LABELS: Record<TimeSlot, string> = {
  matin: 'du matin',
  pause: 'de la pause',
  soir: 'du soir',
};

// Libellé court utilisé dans le sélecteur "Moment de la journée" (édition routine)
export const TIME_SLOT_SHORT_LABELS: Record<TimeSlot, string> = {
  matin: 'Matin',
  pause: 'Pause',
  soir: 'Soir',
};

// Petit label en majuscules au-dessus de la question de l'écran "routine-choice"
export const TIME_SLOT_UPPER_LABELS: Record<TimeSlot, string> = {
  matin: 'Ce matin',
  pause: 'Cette pause',
  soir: 'Ce soir',
};

// Libellé de la carte "découverte" sur l'écran routine-choice (cas 3)
export const DISCOVERY_LABELS: Record<TimeSlot, string> = {
  matin: 'À découvrir ce matin',
  pause: 'À découvrir pendant votre pause',
  soir: 'À découvrir ce soir',
};

// Question posée sur l'écran de choix entre deux routines
export const ROUTINE_CHOICE_QUESTION = 'Comment souhaitez-vous prendre soin de vous ?';

// ─── Matin : ressenti (genré) ────────────────────────────────────────────────
export interface MoodOption {
  labelMasc: string;
  labelFem: string;
  moodMasc: Mood;
  moodFem: Mood;
  tag: Tag;
}

export const MATIN_OPTIONS: MoodOption[] = [
  { labelMasc: 'Reposé',       labelFem: 'Reposée',   moodMasc: 'Reposé',      moodFem: 'Reposée',    tag: 'Présence' },
  { labelMasc: 'Anxieux',      labelFem: 'Anxieuse',  moodMasc: 'Anxieux',     moodFem: 'Anxieuse',   tag: 'Sérénité' },
  { labelMasc: 'Enthousiaste', labelFem: 'Enthousiaste', moodMasc: 'Enthousiaste', moodFem: 'Enthousiaste', tag: 'Énergie' },
  { labelMasc: 'Sensible',     labelFem: 'Sensible',  moodMasc: 'Sensible',    moodFem: 'Sensible',   tag: 'Émotions' },
  { labelMasc: 'Fatigué',      labelFem: 'Fatiguée',  moodMasc: 'Fatigué',     moodFem: 'Fatiguée',   tag: 'Énergie' },
];

// ─── Pause / Soir : besoin → tag ──────────────────────────────────────────────
export interface NeedOption {
  label: string;
  tag: Tag;
}

export const PAUSE_OPTIONS: NeedOption[] = [
  { label: 'Décompresser',              tag: 'Sérénité' },
  { label: 'Gérer mon émotion',         tag: 'Émotions' },
  { label: 'Prendre du temps pour moi', tag: 'Présence' },
  { label: 'Me reconcentrer',           tag: 'Focus' },
  { label: 'Motivation',                tag: 'Énergie' },
];

// "Me préparer à dormir" est rattaché au tag Sérénité.
export const SOIR_OPTIONS: NeedOption[] = [
  { label: 'Me relaxer',              tag: 'Sérénité' },
  { label: 'Prendre soin de moi',     tag: 'Émotions' },
  { label: 'Me préparer à dormir',    tag: 'Sérénité' },
  { label: "Me vider l'esprit",       tag: 'Focus' },
  { label: 'Me sentir en gratitude',  tag: 'Présence' },
];
