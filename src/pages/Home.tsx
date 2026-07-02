import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Wind, MoonStar, Flame, Zap, Heart, ChevronRight } from 'lucide-react';
import { useApp, useRoutineByTag, useDefaultRoutineForTimeSlot, useFavoriteRoutines, getAllRoutines } from '../context/AppContext';
import { Tag, Mood, TimeSlot, Routine } from '../types';
import { WELCOME_MANTRAS, INTENTIONS } from '../data/questions';
import {
  getTimeSlot, TIME_SLOT_GREETINGS, TIME_SLOT_QUESTIONS, TIME_SLOT_LABELS,
  TIME_SLOT_UPPER_LABELS, ROUTINE_CHOICE_QUESTION, DISCOVERY_LABELS,
  MATIN_OPTIONS, PAUSE_OPTIONS, SOIR_OPTIONS,
} from '../data/timeSlots';

type HomeStep = 'checkin' | 'transition-mantra' | 'routine-choice' | 'intention' | 'ready';
const FLOW: HomeStep[] = ['checkin', 'transition-mantra', 'routine-choice', 'intention', 'ready'];

// Icône représentant l'objectif (tag) d'une routine
const TAG_ICONS: Record<Tag, React.ElementType> = {
  'Présence': Wind,
  'Sérénité': MoonStar,
  'Focus': Flame,
  'Énergie': Zap,
  'Émotions': Heart,
};

function Particles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {Array.from({ length: 10 }).map((_, i) => (
        <motion.div key={i} className="absolute bg-lavender rounded-full blur-xl"
          style={{ width: Math.random() * 50 + 15, height: Math.random() * 50 + 15, left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%` }}
          animate={{ opacity: [0, 0.3, 0], y: [0, -100] }}
          transition={{ duration: Math.random() * 3 + 2, repeat: Infinity, delay: Math.random() * 3 }}
        />
      ))}
    </div>
  );
}

// Écran de checkin — salutation, question et options selon le moment de la journée
function CheckIn({ onNext, firstName, gender, slot }: {
  onNext: (opt: { tag: Tag; mood?: Mood }) => void; firstName: string; gender: string | null; slot: TimeSlot;
}) {
  const now = new Date();
  const h = String(now.getHours()).padStart(2, '0'), m = String(now.getMinutes()).padStart(2, '0');
  const days = ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
  const months = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre'];

  const isMasc = gender === 'Homme';

  const options: { label: string; tag: Tag; mood?: Mood }[] = useMemo(() => {
    if (slot === 'matin') {
      return MATIN_OPTIONS.map(o => ({
        label: isMasc ? o.labelMasc : o.labelFem,
        tag: o.tag,
        mood: isMasc ? o.moodMasc : o.moodFem,
      }));
    }
    return slot === 'pause' ? PAUSE_OPTIONS : SOIR_OPTIONS;
  }, [slot, isMasc]);

  return (
    <div className="flex flex-col min-h-full relative">
      <Particles />
      {/* Contenu centré verticalement et horizontalement */}
      <div className="flex flex-col flex-1 justify-start px-6 pb-15 pt-28">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10 text-left w-full max-w-[320px]">
          <h2 className="text-lavender/80 text-sm font-medium tracking-widest uppercase mb-2">{TIME_SLOT_GREETINGS[slot]}, {firstName || 'Alex'} ·</h2>
          <h1 className="text-7xl font-serif text-white tracking-tight drop-shadow-lg mb-1">{h}:{m}</h1>
          <p className="text-muted text-lg font-light">{days[now.getDay()]} {now.getDate()} {months[now.getMonth()]}</p>
        </motion.div>
        <div className="w-full max-w-[320px]">
          <p className="text-offwhite/80 font-serif italic text-xl mb-8">"{TIME_SLOT_QUESTIONS[slot]}"</p>
          <div className="flex flex-wrap gap-3">
            {options.map((opt, i) => (
              <motion.button key={opt.label} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}
                onClick={() => onNext(opt)}
                className="px-5 py-2.5 rounded-full bg-charcoal border border-lavender/20 text-offwhite hover:bg-lavender/20 hover:border-lavender/50 hover:shadow-glow transition-all duration-300 text-sm font-medium">
                {opt.label}
              </motion.button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Écran citation de transition — centré, aucun bouton, auto 3s
function TransitionMantra({ onNext }: { onNext: () => void }) {
  const mantra = useMemo(() => WELCOME_MANTRAS[Math.floor(Math.random() * WELCOME_MANTRAS.length)], []);
  useEffect(() => { const t = setTimeout(onNext, 3000); return () => clearTimeout(t); }, [onNext]);
  return (
    <div className="absolute inset-0 flex items-center justify-center px-10 text-center bg-midnight stars-bg cursor-pointer" onClick={onNext}>
      <Particles />
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1 }}
        className="text-2xl font-serif text-offwhite italic leading-relaxed relative z-10">
        "{mantra}"
      </motion.p>
    </div>
  );
}

// Carte d'option sur l'écran de choix de routine
function RoutineOptionCard({ tagLabel, routine, onClick, delay }: {
  tagLabel: string; routine: Routine; onClick: () => void; delay: number;
}) {
  const Icon = TAG_ICONS[routine.tag];
  return (
    <motion.button initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      onClick={onClick}
      className="w-full rounded-3xl border border-lavender/15 bg-charcoal/30 px-6 py-7 text-center hover:border-lavender/40 hover:bg-lavender/[0.06] hover:shadow-glow transition-all duration-300">
      <div className="w-14 h-14 rounded-full border border-lavender/30 bg-lavender/10 flex items-center justify-center mx-auto mb-4">
        <Icon size={22} className="text-lavender" />
      </div>
      <p className="text-[11px] tracking-[0.2em] uppercase text-lavender/70 font-medium mb-2">{tagLabel}</p>
      <h3 className="font-serif text-xl text-offwhite mb-3.5">{routine.title}</h3>
      <span className="inline-block text-xs text-lavender bg-lavender/10 rounded-full px-4 py-1.5 tracking-wide">
        {routine.exercises.length} étapes · {routine.durationMinutes} min
      </span>
    </motion.button>
  );
}

// Écran de choix entre deux routines : celle liée au tag du checkin, et une suggestion
// cohérente avec le moment (par défaut du moment > favori du moment > découverte du moment)
function RoutineChoice({ tag, slot, onChoose }: { tag: Tag; slot: TimeSlot; onChoose: (routine: Routine) => void }) {
  const { state } = useApp();
  const allRoutines = getAllRoutines(state.routines);
  // Routine A : besoin (tag) ET moment (timeSlot). Fallback temporaire sur le tag
  // seul tant que timeSlot n'est pas renseigné sur le catalogue.
  const fallbackRoutineA = useRoutineByTag(tag);
  const routineA = allRoutines.find(r => r.tag === tag && r.timeSlot === slot) || fallbackRoutineA;
  const defaultRoutine = useDefaultRoutineForTimeSlot(slot);
  const favoriteRoutines = useFavoriteRoutines();

  // Figé une seule fois à l'arrivée sur l'écran pour ne pas changer la suggestion
  // si l'utilisateur navigue dans l'app puis revient.
  // Aucun fallback sur un pool non filtré par moment : à 20h on ne propose jamais
  // une routine du matin.
  const { routineB, labelB } = useMemo(() => {
    // Cas 1 : routine par défaut du moment, si différente de A
    if (defaultRoutine && defaultRoutine.id !== routineA?.id) {
      return { routineB: defaultRoutine, labelB: `Votre suggestion ${TIME_SLOT_LABELS[slot]}` };
    }
    // Cas 2 : sinon, favori dont le timeSlot correspond au moment, si différent de A
    const favCandidates = favoriteRoutines.filter(r => r.timeSlot === slot && r.id !== routineA?.id);
    if (favCandidates.length > 0) {
      return { routineB: favCandidates[Math.floor(Math.random() * favCandidates.length)], labelB: 'Un de vos refuges' };
    }
    // Cas 3 : sinon, routine découverte dont le timeSlot correspond au moment, si différente de A
    const discoveryCandidates = allRoutines.filter(r => r.timeSlot === slot && r.id !== routineA?.id);
    if (discoveryCandidates.length > 0) {
      return { routineB: discoveryCandidates[Math.floor(Math.random() * discoveryCandidates.length)], labelB: DISCOVERY_LABELS[slot] };
    }
    // Cas 4 : sinon aucune B → écran sauté, on enchaîne avec A
    return { routineB: undefined, labelB: '' };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Si aucune routine B distincte n'est disponible, on passe directement à A
  useEffect(() => {
    if (!routineB && routineA) onChoose(routineA);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!routineA || !routineB) return null;

  return (
    <div className="flex flex-col h-full overflow-y-auto px-6 pt-12 pb-10">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-9">
        <p className="text-[11px] tracking-[0.2em] uppercase text-lavender/60 mb-2.5">{TIME_SLOT_UPPER_LABELS[slot]}</p>
        <h1 className="font-serif italic text-2xl text-offwhite leading-snug">{ROUTINE_CHOICE_QUESTION}</h1>
      </motion.div>

      <RoutineOptionCard tagLabel={`${routineA.tag} · votre ressenti`} routine={routineA} onClick={() => onChoose(routineA)} delay={0.05} />

      <div className="flex items-center gap-3.5 py-5">
        <div className="flex-1 h-px bg-lavender/15" />
        <span className="font-serif italic text-sm text-lavender/50">ou</span>
        <div className="flex-1 h-px bg-lavender/15" />
      </div>

      <RoutineOptionCard tagLabel={labelB} routine={routineB} onClick={() => onChoose(routineB)} delay={0.15} />
    </div>
  );
}

// Écran intention — centré, aucun bouton, auto 3s
function IntentionScreen({ tag, onNext }: { tag: Tag; onNext: () => void }) {
  const intention = useMemo(() => { const arr = INTENTIONS[tag]; return arr[Math.floor(Math.random() * arr.length)]; }, [tag]);
  useEffect(() => { const t = setTimeout(onNext, 3000); return () => clearTimeout(t); }, [onNext]);
  return (
    <div className="absolute inset-0 flex items-center justify-center px-10 text-center bg-midnight stars-bg cursor-pointer" onClick={onNext}>
      <Particles />
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1 }} className="relative z-10">
        <p className="text-xs text-lavender/70 uppercase tracking-widest mb-6 font-medium">{tag}</p>
        <p className="text-2xl font-serif text-offwhite italic leading-relaxed mb-6">"{intention}"</p>
      </motion.div>
    </div>
  );
}

function ReadyScreen({ tag, routineId, onStartRoutine, onSkip }: {
  tag: Tag; routineId: string | null; onStartRoutine: (routineId: string) => void; onSkip: () => void;
}) {
  const { state } = useApp();
  const fallbackRoutine = useRoutineByTag(tag);
  const allRoutines = getAllRoutines(state.routines);
  const routine = (routineId && allRoutines.find(r => r.id === routineId)) || fallbackRoutine;

  return (
    <div className="flex flex-col items-center justify-center h-full px-6 text-center -mt-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="w-20 h-20 rounded-full bg-lavender/10 border border-lavender/30 flex items-center justify-center mx-auto mb-8">
          <span className="text-3xl">✦</span>
        </div>
        <p className="text-lavender/60 text-xs uppercase tracking-widest mb-2 max-w-[280px] mx-auto">{tag}</p>
        <h2 className="text-3xl font-serif text-white mb-3 max-w-[280px] mx-auto">{routine?.title}</h2>
        <p className="text-muted mb-2 max-w-[280px] mx-auto">{routine?.exercises.length} étapes · {routine?.durationMinutes} min</p>
        <p className="text-offwhite/60 text-sm mb-12 max-w-[260px] mx-auto">Ta routine est prête. Prends le temps de te préparer confortablement.</p>
        <div className="space-y-3 w-full max-w-[280px]">
          <button onClick={() => routine && onStartRoutine(routine.id)} className="w-full py-4 rounded-full bg-lavender text-midnight font-semibold hover:bg-white transition-colors shadow-glow">
            Démarrer la routine
          </button>
          <button onClick={onSkip} className="text-xs text-muted/40 hover:text-muted transition-colors mt-2 block w-full">Passer</button>
        </div>
      </motion.div>
    </div>
  );
}

export function Home({ onNavigate, onStartRoutineById }: { onNavigate: (tab: string) => void; onStartRoutineById: (id: string) => void }) {
  const { state, dispatch } = useApp();
  const { dailySession, user } = state;
  const [step, setStep] = useState<HomeStep>('checkin');
  const slot = useMemo(() => getTimeSlot(), []);

  const goNext = () => { const idx = FLOW.indexOf(step); if (idx < FLOW.length - 1) setStep(FLOW[idx + 1]); };

  const handleCheckIn = (opt: { tag: Tag; mood?: Mood }) => {
    dispatch({ type: 'SET_TAG', payload: opt.tag });
    if (opt.mood) dispatch({ type: 'SET_MOOD', payload: opt.mood });
    goNext();
  };

  const handleRoutineChoice = (routine: Routine) => {
    dispatch({ type: 'SET_TAG', payload: routine.tag });
    dispatch({ type: 'SET_ROUTINE_ID', payload: routine.id });
    goNext();
  };

  const tag = dailySession.tag;
  const routineId = dailySession.routineId;

  const isFullscreen = step === 'transition-mantra' || step === 'intention';

  return (
    <div className="h-full relative flex flex-col">
      <AnimatePresence mode="wait">
        <motion.div key={step}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className={isFullscreen ? 'absolute inset-0' : 'flex-1 h-full'}>
          {step === 'checkin'           && <CheckIn onNext={handleCheckIn} firstName={user.firstName} gender={user.gender} slot={slot} />}
          {step === 'transition-mantra' && <TransitionMantra onNext={goNext} />}
          {step === 'routine-choice' && tag && <RoutineChoice tag={tag} slot={slot} onChoose={handleRoutineChoice} />}
          {step === 'intention' && tag  && <IntentionScreen tag={tag} onNext={goNext} />}
          {step === 'ready'     && tag  && <ReadyScreen tag={tag} routineId={routineId} onStartRoutine={onStartRoutineById} onSkip={() => onNavigate('routines')} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
