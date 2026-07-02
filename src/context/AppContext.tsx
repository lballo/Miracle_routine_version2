import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { AppState, Tag, Mood, Mantra, Quality, Routine, JournalEntry, User, Alarm, Exercise, TimeSlot } from '../types';
import { DEFAULT_MANTRAS } from '../data/mantras';
import { DEFAULT_QUALITIES } from '../data/qualities';
import { DEFAULT_ROUTINES } from '../data/routines';
import { DEFAULT_EXERCISES } from '../data/exercises';

// ─── Initial State ─────────────────────────────────────────────────────────────
const today = new Date().toISOString().split('T')[0];

const INITIAL_STATE: AppState = {
  user: { firstName: '', age: null, gender: null, avatar: null, isPremium: false },
  onboardingComplete: false,
  theme: 'dark',          // ← nouveau
  dailySession: {
    date: today,
    mood: null,
    tag: null,
    routineId: null,
    routineCompleted: false,
    onboardingComplete: false,
  },
  mantras: DEFAULT_MANTRAS,
  qualities: DEFAULT_QUALITIES,
  routines: [],
  customExercises: [],
  journalEntries: [],
  alarm: {
    hour: 6,
    minute: 30,
    days: [true, true, true, true, true, false, false],
    enabled: true,
    ringtone: 'Douceur Matinale',
    routineId: null,
    smartBedtime: true,
  },
  stats: { streak: 0, totalMinutes: 0, routinesCompleted: 0, lastCompletionDate: null },
};

// ─── Actions ───────────────────────────────────────────────────────────────────
type Action =
  | { type: 'COMPLETE_ONBOARDING'; payload: User }
  | { type: 'SET_MOOD'; payload: Mood }
  | { type: 'SET_TAG'; payload: Tag }
  | { type: 'SET_ROUTINE_ID'; payload: string | null }
  | { type: 'SET_THEME'; payload: 'dark' | 'light' }   // ← nouveau
  | { type: 'COMPLETE_ROUTINE'; payload: { durationMinutes: number } }
  | { type: 'TOGGLE_MANTRA_FAVORITE'; payload: string }
  | { type: 'ADD_MANTRA'; payload: Mantra }
  | { type: 'EDIT_MANTRA'; payload: { id: string; text: string; tag: Tag } }
  | { type: 'DELETE_MANTRA'; payload: string }
  | { type: 'TOGGLE_QUALITY_FAVORITE'; payload: string }
  | { type: 'ADD_QUALITY'; payload: Quality }
  | { type: 'EDIT_QUALITY'; payload: { id: string; text: string; tag: Tag } }
  | { type: 'DELETE_QUALITY'; payload: string }
  | { type: 'ADD_ROUTINE'; payload: Routine }
  | { type: 'EDIT_ROUTINE'; payload: Routine }
  | { type: 'DELETE_ROUTINE'; payload: string }
  | { type: 'TOGGLE_ROUTINE_FAVORITE'; payload: string }
  | { type: 'ADD_EXERCISE'; payload: Exercise }
  | { type: 'EDIT_EXERCISE'; payload: Exercise }
  | { type: 'DELETE_EXERCISE'; payload: string }
  | { type: 'ADD_JOURNAL_ENTRY'; payload: JournalEntry }
  | { type: 'UPDATE_USER'; payload: Partial<User> }
  | { type: 'UPDATE_ALARM'; payload: Partial<Alarm> }
  | { type: 'RESET_DAILY_SESSION' }
  | { type: 'LOAD_STATE'; payload: AppState };

// ─── Helper : insère/met à jour une routine, en garantissant qu'une seule
// routine porte le flag `defaultTimeSlot` pour un moment donné ───────────────
function upsertRoutineWithDefaultSlot(routines: Routine[], payload: Routine): Routine[] {
  const exists = routines.some(r => r.id === payload.id);
  let next = exists
    ? routines.map(r => r.id === payload.id ? payload : r)
    : [...routines, payload];

  const slot = payload.defaultTimeSlot;
  if (slot) {
    const combined = getAllRoutines(next);
    combined.forEach(r => {
      if (r.id !== payload.id && r.defaultTimeSlot === slot) {
        const cleared: Routine = { ...r, defaultTimeSlot: null, isCustom: true };
        const idx = next.findIndex(nr => nr.id === r.id);
        next = idx >= 0 ? next.map(nr => nr.id === r.id ? cleared : nr) : [...next, cleared];
      }
    });
  }
  return next;
}

// ─── Reducer ───────────────────────────────────────────────────────────────────
function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'LOAD_STATE':
      return action.payload;

    case 'COMPLETE_ONBOARDING':
      return { ...state, onboardingComplete: true, user: action.payload };

    case 'SET_MOOD':
      return { ...state, dailySession: { ...state.dailySession, mood: action.payload } };

    case 'SET_TAG':
      return { ...state, dailySession: { ...state.dailySession, tag: action.payload } };

    case 'SET_ROUTINE_ID':
      return { ...state, dailySession: { ...state.dailySession, routineId: action.payload } };

    // ← nouveau
    case 'SET_THEME':
      return { ...state, theme: action.payload };

    case 'COMPLETE_ROUTINE': {
      const todayStr = new Date().toISOString().split('T')[0];
      const last = state.stats.lastCompletionDate;
      const alreadyToday = last === todayStr;

      // Calculate streak: if last completion was yesterday → continue, same day → keep, otherwise → reset to 1
      let newStreak = state.stats.streak;
      if (!alreadyToday) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];
        newStreak = (last === yesterdayStr) ? state.stats.streak + 1 : 1;
      }

      return {
        ...state,
        dailySession: { ...state.dailySession, routineCompleted: true },
        stats: {
          ...state.stats,
          routinesCompleted: state.stats.routinesCompleted + 1,
          totalMinutes: state.stats.totalMinutes + action.payload.durationMinutes,
          streak: newStreak,
          lastCompletionDate: todayStr,
        },
      };
    }

    case 'RESET_DAILY_SESSION':
      return {
        ...state,
        dailySession: { date: today, mood: null, tag: null, routineId: null, routineCompleted: false, onboardingComplete: false },
      };

    case 'TOGGLE_MANTRA_FAVORITE':
      return { ...state, mantras: state.mantras.map(m => m.id === action.payload ? { ...m, favorite: !m.favorite } : m) };

    case 'ADD_MANTRA':
      return { ...state, mantras: [...state.mantras, action.payload] };

    case 'EDIT_MANTRA':
      return { ...state, mantras: state.mantras.map(m => m.id === action.payload.id ? { ...m, text: action.payload.text, tag: action.payload.tag } : m) };

    case 'DELETE_MANTRA':
      return { ...state, mantras: state.mantras.filter(m => m.id !== action.payload) };

    case 'TOGGLE_QUALITY_FAVORITE':
      return { ...state, qualities: state.qualities.map(q => q.id === action.payload ? { ...q, favorite: !q.favorite } : q) };

    case 'ADD_QUALITY':
      return { ...state, qualities: [...state.qualities, action.payload] };

    case 'EDIT_QUALITY':
      return { ...state, qualities: state.qualities.map(q => q.id === action.payload.id ? { ...q, text: action.payload.text, tag: action.payload.tag } : q) };

    case 'DELETE_QUALITY':
      return { ...state, qualities: state.qualities.filter(q => q.id !== action.payload) };

    case 'ADD_ROUTINE':
      return { ...state, routines: upsertRoutineWithDefaultSlot(state.routines, action.payload) };

    case 'EDIT_ROUTINE':
      return { ...state, routines: upsertRoutineWithDefaultSlot(state.routines, action.payload) };

    case 'DELETE_ROUTINE':
      return { ...state, routines: state.routines.filter(r => r.id !== action.payload) };

    case 'TOGGLE_ROUTINE_FAVORITE': {
      const all = getAllRoutines(state.routines);
      const target = all.find(r => r.id === action.payload);
      if (!target) return state;
      const updated: Routine = { ...target, favorite: !target.favorite, isCustom: true };
      const exists = state.routines.some(r => r.id === updated.id);
      return {
        ...state,
        routines: exists
          ? state.routines.map(r => r.id === updated.id ? updated : r)
          : [...state.routines, updated],
      };
    }

    case 'ADD_EXERCISE':
      return { ...state, customExercises: [...state.customExercises, action.payload] };

    case 'EDIT_EXERCISE':
      return { ...state, customExercises: state.customExercises.map(e => e.id === action.payload.id ? action.payload : e) };

    case 'DELETE_EXERCISE':
      return { ...state, customExercises: state.customExercises.filter(e => e.id !== action.payload) };

    case 'ADD_JOURNAL_ENTRY':
      return { ...state, journalEntries: [action.payload, ...state.journalEntries] };

    case 'UPDATE_USER':
      return { ...state, user: { ...state.user, ...action.payload } };

    case 'UPDATE_ALARM':
      return { ...state, alarm: { ...state.alarm, ...action.payload } };

    default:
      return state;
  }
}

// ─── Context ───────────────────────────────────────────────────────────────────
interface AppContextValue {
  state: AppState;
  dispatch: React.Dispatch<Action>;
}

const AppContext = createContext<AppContextValue | null>(null);
const STORAGE_KEY = 'miracle-routine-state-v1';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, INITIAL_STATE);

  // ── Charger depuis localStorage ──
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AppState;
        const savedDate = parsed.dailySession?.date;
        if (savedDate && savedDate !== today) {
          parsed.dailySession = { date: today, mood: null, tag: null, routineId: null, routineCompleted: false, onboardingComplete: false };
        }
        if (parsed.dailySession && parsed.dailySession.routineId === undefined) {
          parsed.dailySession.routineId = null;
        }
        parsed.routines = parsed.routines?.filter(r => r.isCustom) ?? [];
        parsed.customExercises = parsed.customExercises ?? [];
        parsed.theme = parsed.theme ?? 'dark'; // rétrocompatibilité
        // rétrocompatibilité stats
        if (!parsed.stats.lastCompletionDate) {
          parsed.stats.lastCompletionDate = null;
        }
        // Reset streak if last completion was more than 1 day ago
        if (parsed.stats.lastCompletionDate) {
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          const yesterdayStr = yesterday.toISOString().split('T')[0];
          if (parsed.stats.lastCompletionDate < yesterdayStr) {
            parsed.stats.streak = 0;
          }
        }
        dispatch({ type: 'LOAD_STATE', payload: parsed });
      }
    } catch (e) {
      console.warn('Could not load saved state');
    }
  }, []);

  // ── Appliquer dark/light sur <html> ──────────────────────────────────────
  // C'est ici que tout se joue : une seule classe sur <html> déclenche
  // tous les overrides CSS de index.css — aucun composant à modifier.
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
  }, [state.theme]);

  // ── Sauvegarder dans localStorage ──
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        ...state,
        routines: state.routines.filter(r => r.isCustom),
      }));
    } catch (e) {
      console.warn('Could not save state');
    }
  }, [state]);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}

// ─── Selector hooks ────────────────────────────────────────────────────────────
export function useMantrasByTag(tag: Tag | null) {
  const { state } = useApp();
  if (!tag) return state.mantras.slice(0, 5);
  return state.mantras.filter(m => m.tag === tag);
}

export function useQualitiesByTag(tag: Tag | null) {
  const { state } = useApp();
  if (!tag) return state.qualities.slice(0, 3);
  return state.qualities.filter(q => q.tag === tag);
}

/** Shared routine list — same filtering logic used everywhere */
export function getAllRoutines(userRoutines: Routine[]): Routine[] {
  const overriddenIds = new Set(userRoutines.map(r => r.id));
  return [
    ...DEFAULT_ROUTINES.filter(r => !overriddenIds.has(r.id)),
    ...userRoutines.filter(r => r.title !== '__DELETED__'),
  ];
}

export function useRoutineByTag(tag: Tag | null) {
  const { state } = useApp();
  const allRoutines = getAllRoutines(state.routines);
  if (!tag) return allRoutines[0];
  return allRoutines.find(r => r.tag === tag) || allRoutines[0];
}

/** Routine marquée "par défaut" pour un moment de la journée donné (matin/pause/soir) */
export function useDefaultRoutineForTimeSlot(slot: TimeSlot | null) {
  const { state } = useApp();
  if (!slot) return undefined;
  const allRoutines = getAllRoutines(state.routines);
  return allRoutines.find(r => r.defaultTimeSlot === slot);
}

/** Routines marquées favorites par l'utilisateur */
export function useFavoriteRoutines() {
  const { state } = useApp();
  const allRoutines = getAllRoutines(state.routines);
  return allRoutines.filter(r => r.favorite);
}

export function useRandomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
