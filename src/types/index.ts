// ─── Core Tags ───────────────────────────────────────────────────────────────
export type Tag = 'Présence' | 'Sérénité' | 'Focus' | 'Énergie' | 'Émotions';
export type Mood = 'Reposée' | 'Reposé' | 'Anxieuse' | 'Anxieux' | 'Enthousiaste' | 'Fatiguée' | 'Fatigué' | 'Calme' | 'Sensible';
export type Gender = 'Femme' | 'Homme' | 'Je préfère ne pas répondre';

// ─── Moments de la journée ──────────────────────────────────────────────────
export type TimeSlot = 'matin' | 'pause' | 'soir';

// ─── Rituels ─────────────────────────────────────────────────────────────────
// Calqué sur les options de la colonne "Rituels" (multi-select) de Notion.
// Une routine est soit associée à un moment (timeSlot), soit à un ou plusieurs
// rituels — les deux logiques d'entrée de l'Explorer.
export type RitualCategory = 'Intimité' | 'Créativité' | 'Relations' | 'Confiance' | 'Couple' | 'Productivité';

// ─── User ────────────────────────────────────────────────────────────────────
export interface User {
  firstName: string;
  age: number | null;
  gender: Gender | null;
  avatar: string | null;
  isPremium: boolean;
}

// ─── Mantra & Quality ────────────────────────────────────────────────────────
export interface Mantra {
  id: string;
  text: string;
  tag: Tag;
  favorite: boolean;
  isCustom?: boolean;
}

export interface Quality {
  id: string;
  text: string;
  tag: Tag;
  favorite: boolean;
  isCustom?: boolean;
}

// ─── Exercise Tags ────────────────────────────────────────────────────────────
export type ExerciseLevel = 'Débutant' | 'Intermédiaire' | 'Avancé';
export type ExerciseType = 'meditation' | 'breathing' | 'movement' | 'shower' | 'mantra' | 'journal' | 'visualization' | 'autre';

export interface ExerciseTags {
  objectif: Tag[];
  niveau: ExerciseLevel;
}

// ─── Routine ─────────────────────────────────────────────────────────────────
export interface Exercise {
  id: string;
  title: string;
  subtitle: string;
  durationMinutes: number;
  description: string;
  type: ExerciseType;
  music?: string | null;
  tags?: ExerciseTags;
  premium?: boolean;
}

export interface Routine {
  id: string;
  title: string;
  tag: Tag;
  exercises: Exercise[];
  isCustom?: boolean;
  durationMinutes: number;
  timeSlot?: TimeSlot | null;        // moment naturel de la routine (non exclusif)
  rituels?: RitualCategory[];        // catégories de rituels (colonne "Rituels" Notion) — routines sans moment
  defaultTimeSlot?: TimeSlot | null; // routine "par défaut" pour matin/pause/soir (une seule par moment)
  favorite?: boolean;                // routine ajoutée aux favoris par l'utilisateur
  cover?: string;                    // nom du fichier image (colonne Image Notion), servi depuis /img/
  description?: string;              // "Description courte" affichée sur la fiche détail
  author?: string;                   // "Auteur" affiché sur la fiche détail
}

// ─── Journal ─────────────────────────────────────────────────────────────────
export interface JournalEntry {
  id: string;
  date: string; // ISO string
  text: string;
  type: 'morning' | 'evening';
  tag?: Tag;
  question?: string;
}

// ─── Alarm ───────────────────────────────────────────────────────────────────
export interface Alarm {
  hour: number;
  minute: number;
  days: boolean[]; // [L, M, M, J, V, S, D]
  enabled: boolean;
  ringtone: string;
  routineId: string | null;
  smartBedtime: boolean;
}

// ─── App State ───────────────────────────────────────────────────────────────
export interface DailySession {
  date: string; // YYYY-MM-DD
  mood: Mood | null;
  tag: Tag | null;
  routineId: string | null; // routine choisie sur l'écran "routine-choice"
  routineCompleted: boolean;
  onboardingComplete: boolean;
}

export interface Stats {
  streak: number;
  totalMinutes: number;
  routinesCompleted: number;
  lastCompletionDate: string | null; // YYYY-MM-DD
}

export interface AppState {
  user: User;
  onboardingComplete: boolean;
  theme: 'dark' | 'light';
  dailySession: DailySession;
  mantras: Mantra[];
  qualities: Quality[];
  routines: Routine[];          // routines custom utilisateur uniquement (localStorage)
  customExercises: Exercise[];  // exercices custom utilisateur uniquement (localStorage)
  journalEntries: JournalEntry[];
  alarm: Alarm;
  stats: Stats;
}

