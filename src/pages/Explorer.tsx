import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, X, ChevronLeft, ChevronRight, Play, Heart, Zap,
  Sunrise, Coffee, Moon, Sparkles, Target, Leaf, Cloud, Brain, Clock,
  Flame, Palette, Users, ShieldCheck, RotateCcw,
} from 'lucide-react';
import { useApp, getAllRoutines } from '../context/AppContext';
import { DEFAULT_ROUTINES } from '../data/routines';
import { Routine, Tag, TimeSlot, RitualCategory } from '../types';
import { getTimeSlot } from '../data/timeSlots';
import { coverSrc, coverTint, tempoOf, Tempo, TEMPO_LABELS, MOMENT_LABELS } from '../lib/cover';

const GOLD = '#C9A86A';

// Catalogue = routines par défaut (repérées par leur id), même quand un favori
// les a transformées en override local (l'id reste le même).
const CATALOGUE_IDS = new Set(DEFAULT_ROUTINES.map(r => r.id));
const isCatalogue = (r: Routine) => CATALOGUE_IDS.has(r.id);

// ─── Les deux entrées de l'Explorer ───────────────────────────────────────────
// 1. Moments  : routines associées à un moment (timeSlot) — ce que propose le moodcheck.
// 2. Rituels  : routines sans moment, associées à une ou plusieurs catégories
//               (colonne "Rituels" de Notion).
type Scope =
  | { kind: 'moment'; slot: TimeSlot }
  | { kind: 'rituel'; cat: RitualCategory }
  | { kind: 'collection'; label: string; tag?: Tag; tempo?: Tempo; moment?: TimeSlot };

const MOMENT_ORDER: TimeSlot[] = ['matin', 'pause', 'soir'];

const MOMENT_META: Record<TimeSlot, { icon: React.ElementType; desc: string }> = {
  matin: { icon: Sunrise, desc: 'Commencez la journée en pleine présence.' },
  pause: { icon: Coffee, desc: 'Faites une pause, revenez à l\'essentiel.' },
  soir: { icon: Moon, desc: 'Relâchez, apaisez, préparez un bon sommeil.' },
};

// Images dédiées aux cartes Moment (à placer dans public/img/).
const MOMENT_IMG: Record<TimeSlot, string> = {
  matin: '/img/matin.png',
  pause: '/img/pause.png',
  soir: '/img/soir.png',
};

// Teinte de repli si l'image ne charge pas (garde du contraste pour le texte blanc).
const MOMENT_FALLBACK: Record<TimeSlot, string> = {
  matin: '#7c5a3a',
  pause: '#3f5148',
  soir: '#4a3f60',
};

// Calqué sur les 6 options de la colonne "Rituels" de Notion.
const RITUELS_META: { cat: RitualCategory; icon: React.ElementType; desc: string }[] = [
  { cat: 'Productivité', icon: Target, desc: 'Avancer avec clarté et intention.' },
  { cat: 'Couple', icon: Heart, desc: 'Nourrir le lien à deux.' },
  { cat: 'Intimité', icon: Flame, desc: 'Explorer la connexion sensorielle.' },
  { cat: 'Créativité', icon: Palette, desc: 'Ouvrir l\'espace de création.' },
  { cat: 'Confiance', icon: ShieldCheck, desc: 'Ancrer votre sécurité intérieure.' },
  { cat: 'Relations', icon: Users, desc: 'Cultiver des liens vivants.' },
];

// Intentions = tags relabellés en besoins (filtres dans les listes).
const INTENTIONS: { label: string; tag: Tag; icon: React.ElementType }[] = [
  { label: 'Me recentrer', tag: 'Présence', icon: Leaf },
  { label: 'Retrouver de l\'énergie', tag: 'Énergie', icon: Zap },
  { label: 'Me calmer', tag: 'Sérénité', icon: Cloud },
  { label: 'Sortir du mental', tag: 'Focus', icon: Brain },
  { label: 'Accueillir mes émotions', tag: 'Émotions', icon: Heart },
];

// ─── Libellés des sections adaptatives du hub ─────────────────────────────────
// Contexte du moment (utilisé dans les sous-titres et titres).
const MOMENT_CTX: Record<TimeSlot, string> = { matin: 'ce matin', pause: 'cette pause', soir: 'ce soir' };

// "Suggéré pour vous" : phrase dérivée du ressenti (tag) du check-in du jour.
const SUGGEST_LABEL: Record<Tag, string> = {
  'Présence': 'Pour vous recentrer',
  'Sérénité': 'Pour retrouver le calme',
  'Focus': 'Pour clarifier votre esprit',
  'Énergie': 'Pour retrouver de l\'énergie',
  'Émotions': 'Pour accueillir vos émotions',
};

// "Pour ce moment" : sous-titre par moment.
const FORMOMENT_SUB: Record<TimeSlot, string> = {
  matin: 'Des routines pour bien démarrer.',
  pause: 'De quoi souffler un instant.',
  soir: 'Pour ralentir en douceur.',
};

const TYPE_VERB: Record<string, string> = {
  meditation: 'Méditer', breathing: 'Respirer', movement: 'Bouger', shower: 'Douche',
  mantra: 'Mantra', journal: 'Écrire', visualization: 'Visualiser', autre: 'Pratiquer',
};
const typeChips = (r: Routine) =>
  Array.from(new Set(r.exercises.map(e => TYPE_VERB[e.type] || 'Pratiquer'))).slice(0, 3);

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// ─── Image de cover avec repli teinte ─────────────────────────────────────────
function Cover({ routine, className }: { routine: Routine; className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`relative overflow-hidden ${className || ''}`} style={{ background: coverTint(routine) }}>
      {!failed && (
        <img src={coverSrc(routine)} alt="" onError={() => setFailed(true)}
          className="absolute inset-0 w-full h-full object-cover" />
      )}
    </div>
  );
}

// ─── Carte Moment (hub) ───────────────────────────────────────────────────────
// Le texte est en blanc via style inline (et NON via la classe `text-white`, que le
// thème clair réécrit en charcoal) → il reste blanc et lisible en mode clair ET sombre.
function MomentCard({ slot, count, isNow, onOpen }: {
  slot: TimeSlot; count: number; isNow: boolean; onOpen: () => void;
}) {
  const Icon = MOMENT_META[slot].icon;
  const [imgFailed, setImgFailed] = useState(false);
  const WHITE = '#ffffff';
  return (
    <button onClick={onOpen}
      className="relative flex-shrink-0 w-[152px] h-[184px] rounded-2xl overflow-hidden text-left"
      style={{ background: MOMENT_FALLBACK[slot] }}>
      {/* Image dédiée du moment */}
      {!imgFailed && (
        <img src={MOMENT_IMG[slot]} alt="" onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover" />
      )}
      {/* Léger voile blanc (~15%) */}
      <div className="absolute inset-0" style={{ background: 'rgba(255,255,255,0.15)' }} />
      {/* Dégradé sombre en bas → garantit la lisibilité du texte blanc */}
      <div className="absolute inset-0"
        style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.22) 42%, rgba(0,0,0,0) 68%)' }} />

      <div className="relative h-full p-3 flex flex-col justify-between">
        <div className="flex items-start justify-between">
          <span className="w-8 h-8 rounded-full flex items-center justify-center backdrop-blur"
            style={{ background: 'rgba(255,255,255,0.9)', color: '#6B5548' }}>
            <Icon size={16} />
          </span>
          {isNow && (
            <span className="text-[9px] uppercase tracking-wide rounded-full px-2 py-1"
              style={{ background: GOLD, color: '#2E2410' }}>
              Maintenant
            </span>
          )}
        </div>
        <div style={{ textShadow: '0 1px 3px rgba(0,0,0,0.45)' }}>
          <h3 className="font-serif text-[19px] leading-tight" style={{ color: WHITE }}>{MOMENT_LABELS[slot]}</h3>
          <p className="text-[11px] mt-0.5 leading-snug" style={{ color: 'rgba(255,255,255,0.9)' }}>{MOMENT_META[slot].desc}</p>
          <div className="flex items-center justify-between mt-2">
            <span className="text-[11px]" style={{ color: 'rgba(255,255,255,0.95)' }}>{count} routine{count > 1 ? 's' : ''}</span>
            <ChevronRight size={14} style={{ color: 'rgba(255,255,255,0.95)' }} />
          </div>
        </div>
      </div>
    </button>
  );
}

// ─── Carte Rituel (hub) ───────────────────────────────────────────────────────
function RituelCard({ cat, icon: Icon, count, onOpen }: {
  cat: RitualCategory; icon: React.ElementType; count: number; onOpen: () => void;
}) {
  return (
    <button onClick={onOpen}
      className="bg-charcoal/50 border border-white/5 rounded-2xl px-3 py-4 flex flex-col items-center gap-2 text-center">
      <span className="w-11 h-11 rounded-full bg-lavender/15 text-lavender flex items-center justify-center">
        <Icon size={20} />
      </span>
      <span className="text-sm text-offwhite leading-tight">{cat}</span>
      <span className="text-[11px] text-muted">{count} rituel{count > 1 ? 's' : ''}</span>
    </button>
  );
}

// ─── Carte suggestion (rail photo) — hub "Suggéré" / "Pour ce moment" ─────────
// Textes en blanc inline (sur image) → lisibles en thème clair comme sombre.
function SuggestCard({ routine, onOpen }: { routine: Routine; onOpen: () => void }) {
  return (
    <button onClick={onOpen}
      className="relative flex-shrink-0 w-[158px] h-[186px] rounded-2xl overflow-hidden text-left">
      <Cover routine={routine} className="absolute inset-0 w-full h-full" />
      <div className="absolute inset-0"
        style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.78), rgba(0,0,0,0.15) 55%, rgba(0,0,0,0.28))' }} />
      <div className="absolute inset-0 p-3 flex flex-col justify-end">
        <span className="self-start text-[9.5px] rounded-full px-2 py-0.5 mb-1.5"
          style={{ background: 'rgba(255,255,255,0.9)', color: '#4f4358' }}>{routine.tag}</span>
        <h3 className="font-serif text-[15px] leading-tight"
          style={{ color: '#fff', textShadow: '0 1px 3px rgba(0,0,0,0.5)' }}>{routine.title}</h3>
        <p className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.85)' }}>{routine.durationMinutes} min</p>
      </div>
    </button>
  );
}

// ─── Carte "Reprendre" (pleine largeur) — lance directement la routine ────────
function ResumeCard({ routine, onResume }: { routine: Routine; onResume: () => void }) {
  return (
    <button onClick={onResume}
      className="relative w-full h-[120px] rounded-3xl overflow-hidden text-left">
      <Cover routine={routine} className="absolute inset-0 w-full h-full" />
      <div className="absolute inset-0"
        style={{ background: 'linear-gradient(to right, rgba(0,0,0,0.72), rgba(0,0,0,0.35))' }} />
      <div className="absolute inset-0 p-4 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] tracking-[0.12em] uppercase mb-1" style={{ color: '#e9c98f' }}>Routine du jour</p>
          <h3 className="font-serif text-[19px] leading-tight truncate"
            style={{ color: '#fff', textShadow: '0 1px 3px rgba(0,0,0,0.5)' }}>{routine.title}</h3>
          <p className="text-[11.5px] mt-1" style={{ color: 'rgba(255,255,255,0.8)' }}>
            Reprenez où vous en étiez · {routine.durationMinutes} min
          </p>
        </div>
        <span className="flex-shrink-0 rounded-full px-4 py-2.5 text-[13px] font-semibold flex items-center gap-1.5"
          style={{ background: '#E6DEF4', color: '#4a3f70' }}>
          Reprendre <Play size={13} fill="#4a3f70" style={{ color: '#4a3f70' }} />
        </span>
      </div>
    </button>
  );
}

// ─── Ligne liste (refuges / listes / résultats) ───────────────────────────────
function RoutineRow({ routine, onOpen, onPlay, onToggleFav }: {
  routine: Routine; onOpen: () => void; onPlay: () => void; onToggleFav: () => void;
}) {
  const fav = routine.favorite === true;
  return (
    <div className="flex items-center gap-3 bg-charcoal/40 rounded-2xl p-2">
      <button onClick={onOpen} className="flex items-center gap-3 flex-1 min-w-0 text-left">
        <Cover routine={routine} className="w-[52px] h-[52px] rounded-xl flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className="text-sm text-offwhite truncate">{routine.title}</p>
          <p className="text-xs text-muted truncate">
            {routine.durationMinutes} min · {routine.tag}
            {routine.rituels && routine.rituels.length > 0 ? ` · ${routine.rituels.join(' · ')}` : ''}
          </p>
        </div>
      </button>
      <button onClick={onToggleFav} aria-label="Favori">
        <Heart size={18} style={fav ? { color: GOLD, fill: GOLD } : undefined} className={fav ? '' : 'text-muted/60'} />
      </button>
      <button onClick={onPlay} aria-label="Démarrer"
        className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
        style={{ background: GOLD }}>
        <Play size={15} fill="#2E2410" className="text-[#2E2410] ml-0.5" />
      </button>
    </div>
  );
}

// ─── Pastilles de tags (couleurs par thème, en style inline pour rester lisibles
// en mode clair ET sombre) ────────────────────────────────────────────────────
const TAG_PILL: Record<Tag, { light: { bg: string; fg: string }; dark: { bg: string; fg: string } }> = {
  'Présence': { light: { bg: '#EEE9F6', fg: '#6B5B9E' }, dark: { bg: 'rgba(155,142,196,0.22)', fg: '#C7BBE6' } },
  'Sérénité': { light: { bg: '#E7F0E9', fg: '#4F7A5C' }, dark: { bg: 'rgba(122,170,135,0.20)', fg: '#A9D3B4' } },
  'Focus':    { light: { bg: '#F4EAD5', fg: '#8A6B2E' }, dark: { bg: 'rgba(201,168,106,0.22)', fg: '#E4C98A' } },
  'Énergie':  { light: { bg: '#F6E4D6', fg: '#A85E33' }, dark: { bg: 'rgba(214,138,90,0.20)', fg: '#EBB48E' } },
  'Émotions': { light: { bg: '#F6E3EA', fg: '#A65170' }, dark: { bg: 'rgba(198,110,140,0.20)', fg: '#E7A9C0' } },
};

// Tags affichés = tag principal de la routine + objectifs de ses exercices (données réelles).
function routineTags(r: Routine): Tag[] {
  const set = new Set<Tag>([r.tag]);
  for (const e of r.exercises) (e.tags?.objectif || []).forEach(t => set.add(t));
  return Array.from(set).slice(0, 3);
}

// ─── Carte routine premium (vues Moment / Rituel) ─────────────────────────────
function RoutineCardLarge({ routine, badgeIcon: Badge, onOpen, onPlay, onToggleFav }: {
  routine: Routine; badgeIcon?: React.ElementType; onOpen: () => void; onPlay: () => void; onToggleFav: () => void;
}) {
  const { state } = useApp();
  const dark = state.theme === 'dark';
  const fav = routine.favorite === true;
  const tags = routineTags(routine);
  return (
    <div className="flex gap-3 bg-charcoal/40 border border-white/5 rounded-3xl p-3">
      {/* Grande image */}
      <button onClick={onOpen} className="relative flex-shrink-0" aria-label={routine.title}>
        <Cover routine={routine} className="w-[90px] h-[90px] rounded-2xl" />
        {Badge && (
          <span className="absolute top-1.5 left-1.5 w-6 h-6 rounded-full flex items-center justify-center backdrop-blur"
            style={{ background: 'rgba(255,255,255,0.9)', color: '#6B5548' }}>
            <Badge size={13} />
          </span>
        )}
        <span onClick={e => { e.stopPropagation(); onToggleFav(); }} role="button" aria-label="Favori"
          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center backdrop-blur"
          style={{ background: 'rgba(0,0,0,0.28)' }}>
          <Heart size={12} style={fav ? { color: GOLD, fill: GOLD } : { color: '#fff' }} />
        </span>
      </button>

      {/* Titre + description + tags */}
      <button onClick={onOpen} className="flex-1 min-w-0 text-left flex flex-col">
        <h3 className="font-serif text-[15px] text-offwhite leading-[1.15]"
          style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {routine.title}
        </h3>
        {routine.description && (
          <p className="text-[12px] text-muted leading-snug mt-1"
            style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {routine.description}
          </p>
        )}
        <div className="flex flex-wrap gap-1.5 mt-2">
          {tags.map(t => {
            const c = dark ? TAG_PILL[t].dark : TAG_PILL[t].light;
            return (
              <span key={t} className="text-[10px] rounded-full px-2 py-0.5 whitespace-nowrap"
                style={{ background: c.bg, color: c.fg }}>
                {t}
              </span>
            );
          })}
        </div>
      </button>

      {/* Lecture lavande + durée */}
      <div className="flex flex-col items-center justify-center gap-1.5 flex-shrink-0">
        <button onClick={onPlay} aria-label="Démarrer"
          className="w-11 h-11 rounded-full flex items-center justify-center"
          style={{ background: dark ? 'rgba(155,142,196,0.28)' : '#E6DEF4' }}>
          <Play size={16} fill="#6B5B9E" style={{ color: '#6B5B9E' }} className="ml-0.5" />
        </button>
        <span className="text-[11px] text-muted whitespace-nowrap">{routine.durationMinutes} min</span>
      </div>
    </div>
  );
}

// ─── Fiche détail ─────────────────────────────────────────────────────────────
function RoutineDetail({ routine, onClose, onPlay, onToggleFav }: {
  routine: Routine; onClose: () => void; onPlay: () => void; onToggleFav: () => void;
}) {
  const fav = routine.favorite === true;
  return (
    <motion.div
      initial={{ opacity: 0, x: '100%' }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: '100%' }}
      transition={{ type: 'spring', damping: 28, stiffness: 260 }}
      className="absolute inset-0 z-[70] bg-midnight flex flex-col"
    >
      <div className="relative flex-shrink-0">
        <Cover routine={routine} className="w-full h-60" />
        {/* Léger voile blanc 15% */}
        <div className="absolute inset-0" style={{ background: 'rgba(255,255,255,0.15)' }} />
        {/* Scrim sombre en bas → titre blanc lisible en thème clair comme sombre */}
        <div className="absolute inset-0"
          style={{ background: 'linear-gradient(to top, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.18) 45%, rgba(0,0,0,0) 72%)' }} />
        <button onClick={onClose} aria-label="Retour"
          className="absolute top-12 left-4 w-9 h-9 rounded-full bg-black/40 backdrop-blur flex items-center justify-center"
          style={{ color: '#fff' }}>
          <ChevronLeft size={20} />
        </button>
        <button onClick={onToggleFav} aria-label="Favori"
          className="absolute top-12 right-4 w-9 h-9 rounded-full bg-black/40 backdrop-blur flex items-center justify-center">
          <Heart size={18} style={fav ? { color: GOLD, fill: GOLD } : { color: '#fff' }} />
        </button>
        <div className="absolute bottom-3 left-5 right-5" style={{ textShadow: '0 1px 3px rgba(0,0,0,0.45)' }}>
          <h2 className="font-serif text-2xl leading-tight" style={{ color: '#fff' }}>{routine.title}</h2>
          {routine.author && <p className="text-xs mt-1" style={{ color: 'rgba(255,255,255,0.75)' }}>Par {routine.author}</p>}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pt-4 pb-28">
        <div className="flex items-center gap-3 text-xs text-muted mb-3">
          <span className="flex items-center gap-1.5"><Clock size={13} />{routine.durationMinutes} min</span>
          <span className="w-1 h-1 rounded-full bg-white/20" />
          <span>{routine.exercises.length} étapes</span>
          <span className="w-1 h-1 rounded-full bg-white/20" />
          <span style={{ color: GOLD }}>{TEMPO_LABELS[tempoOf(routine)]}</span>
        </div>

        {/* Appartenance : moment ou rituels */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {routine.timeSlot && (
            <span className="text-[11px] rounded-full px-2.5 py-1 border border-white/10 text-offwhite/80 bg-charcoal/40">
              {MOMENT_LABELS[routine.timeSlot]}
            </span>
          )}
          {(routine.rituels || []).map(cat => (
            <span key={cat} className="text-[11px] rounded-full px-2.5 py-1 bg-lavender/15 text-lavender">
              {cat}
            </span>
          ))}
          <span className="text-[11px] rounded-full px-2.5 py-1 border border-white/10 text-offwhite/80 bg-charcoal/40">
            {typeChips(routine).join(' · ')}
          </span>
        </div>

        {routine.description && (
          <p className="text-offwhite/80 text-sm leading-relaxed mb-6">{routine.description}</p>
        )}

        <p className="text-[11px] uppercase tracking-widest text-muted mb-3">Les étapes</p>
        <div className="space-y-2">
          {routine.exercises.map((e, i) => (
            <div key={e.id || i} className="flex items-center gap-3 bg-charcoal/40 rounded-xl px-3 py-2.5">
              <span className="w-6 h-6 rounded-full bg-lavender/15 text-lavender text-xs flex items-center justify-center flex-shrink-0">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-offwhite truncate">{e.title}</p>
                {e.subtitle && <p className="text-xs text-muted truncate">{e.subtitle}</p>}
              </div>
              <span className="text-xs text-muted flex-shrink-0">{e.durationMinutes} min</span>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-midnight via-midnight to-transparent">
        <button onClick={onPlay}
          className="w-full py-4 rounded-full font-semibold flex items-center justify-center gap-2"
          style={{ background: '#DCCDF3', color: '#41356A' }}>
          <Play size={18} fill="#41356A" style={{ color: '#41356A' }} /> Démarrer la routine
        </button>
      </div>
    </motion.div>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────
function SectionHead({ icon: Icon, title, subtitle, large }: { icon: React.ElementType; title: string; subtitle?: string; large?: boolean }) {
  return (
    <div className="mb-3">
      <div className="flex items-center gap-2">
        <Icon size={large ? 22 : 17} style={{ color: GOLD }} />
        {large
          ? <span className="font-serif text-[26px] leading-tight text-offwhite">{title}</span>
          : <span className="text-[15px] font-medium text-offwhite">{title}</span>}
      </div>
      {subtitle && <p className={`text-muted ${large ? 'text-[13px] mt-1' : 'text-xs mt-0.5'}`}>{subtitle}</p>}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export function Explorer({ onPlayRoutine }: { onPlayRoutine: (id: string) => void }) {
  const { state, dispatch } = useApp();
  const all = getAllRoutines(state.routines);
  const catalogue = useMemo(() => all.filter(isCatalogue), [all]);

  const [scope, setScope] = useState<Scope | null>(null);
  const [activeTag, setActiveTag] = useState<Tag | null>(null);
  const [activeTempo, setActiveTempo] = useState<Tempo | null>(null);
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [detail, setDetail] = useState<Routine | null>(null);

  const now = getTimeSlot();

  const toggleFav = (id: string) => dispatch({ type: 'TOGGLE_ROUTINE_FAVORITE', payload: id });

  // ── Données des sections adaptatives du hub (ressenti du jour + heure) ──
  const { dailySession } = state;
  const checkinTag = dailySession.tag; // ressenti du jour (null tant qu'aucun check-in)

  // ① Reprendre : routine choisie aujourd'hui et non terminée.
  const resumeRoutine = useMemo(() => {
    if (!dailySession.routineId || dailySession.routineCompleted) return null;
    return all.find(r => r.id === dailySession.routineId) || null;
  }, [dailySession.routineId, dailySession.routineCompleted, all]);

  // ② Suggéré : routines du tag ressenti, priorité au moment courant, sans doublon avec ①.
  const suggested = useMemo(() => {
    if (!checkinTag) return [];
    return catalogue
      .filter(r => r.tag === checkinTag && r.id !== resumeRoutine?.id)
      .sort((a, b) => (a.timeSlot === now ? 0 : 1) - (b.timeSlot === now ? 0 : 1))
      .slice(0, 8);
  }, [checkinTag, catalogue, now, resumeRoutine]);

  // ③ Pour ce moment : toujours présent. On évite les doublons avec ② ; repli si ça vide tout.
  const forMoment = useMemo(() => {
    const suggestedIds = new Set(suggested.map(r => r.id));
    const base = catalogue.filter(r => r.timeSlot === now);
    const deduped = base.filter(r => !suggestedIds.has(r.id) && r.id !== resumeRoutine?.id);
    return (deduped.length > 0 ? deduped : base).slice(0, 8);
  }, [catalogue, now, suggested, resumeRoutine]);

  // ── Ouverture / fermeture des deux entrées ──
  const openScope = (s: Scope) => {
    setScope(s);
    setActiveTag(s.kind === 'collection' ? s.tag ?? null : null);
    setActiveTempo(s.kind === 'collection' ? s.tempo ?? null : null);
    setDetail(null);
  };
  const closeScope = () => {
    setScope(null);
    setActiveTag(null);
    setActiveTempo(null);
  };

  // ── Compteurs (hub) ──
  const momentCount = (slot: TimeSlot) => catalogue.filter(r => r.timeSlot === slot).length;
  const ritualCount = (cat: RitualCategory) => catalogue.filter(r => r.rituels?.includes(cat)).length;

  // ── Routines du scope courant ──
  const inScope = useMemo(() => {
    if (!scope) return [];
    if (scope.kind === 'moment') return catalogue.filter(r => r.timeSlot === scope.slot);
    if (scope.kind === 'rituel') return catalogue.filter(r => r.rituels?.includes(scope.cat));
    return scope.moment ? catalogue.filter(r => r.timeSlot === scope.moment) : catalogue;
  }, [catalogue, scope]);

  const filtering = !!(activeTag || activeTempo);
  const scopedResults = useMemo(() =>
    inScope.filter(r =>
      (activeTag ? r.tag === activeTag : true) &&
      (activeTempo ? tempoOf(r) === activeTempo : true)),
    [inScope, activeTag, activeTempo]);

  // ── Recherche (globale sur tout le catalogue, moments + rituels) ──
  const q = query.trim();
  const searching = q.length > 0;
  const searchResults = useMemo(() => {
    if (!searching) return [];
    const nq = norm(q);
    return catalogue.filter(r =>
      norm(r.title).includes(nq) ||
      (r.description ? norm(r.description).includes(nq) : false) ||
      (r.rituels ? r.rituels.some(c => norm(c).includes(nq)) : false));
  }, [searching, q, catalogue]);

  // garder la fiche détail synchro avec l'état (favori mis à jour)
  const detailLive = detail ? all.find(r => r.id === detail.id) || detail : null;

  const play = (id: string) => { setDetail(null); onPlayRoutine(id); };

  const toggleSearch = () => { setSearchOpen(o => !o); if (searchOpen) setQuery(''); };

  // ── Titre / description du scope ──
  const scopeTitle = scope
    ? scope.kind === 'moment' ? MOMENT_LABELS[scope.slot]
      : scope.kind === 'rituel' ? scope.cat
        : scope.label
    : '';
  const scopeDesc = scope
    ? scope.kind === 'moment' ? MOMENT_META[scope.slot].desc
      : scope.kind === 'rituel' ? RITUELS_META.find(m => m.cat === scope.cat)?.desc
        : 'Une sélection thématique.'
    : '';
  const ScopeIcon: React.ElementType = scope
    ? scope.kind === 'moment' ? MOMENT_META[scope.slot].icon
      : scope.kind === 'rituel' ? (RITUELS_META.find(m => m.cat === scope.cat)?.icon || Sparkles)
        : Sparkles
    : Sparkles;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-5 pb-4 flex-shrink-0">
        {scope ? (
          <div className="flex items-center justify-between">
            <button onClick={closeScope} aria-label="Retour"
              className="w-9 h-9 rounded-full bg-charcoal border border-white/10 flex items-center justify-center text-offwhite">
              <ChevronLeft size={18} />
            </button>
            <button onClick={toggleSearch} aria-label="Rechercher"
              className="w-9 h-9 rounded-full bg-charcoal border border-white/10 flex items-center justify-center"
              style={{ color: GOLD }}>
              {searchOpen ? <X size={18} /> : <Search size={18} />}
            </button>
          </div>
        ) : (
          <div className="flex items-start justify-between">
            <div>
              <h1 className="font-serif text-3xl text-white">Explorer</h1>
              <p className="text-muted text-xs mt-0.5">Trouvez la routine parfaite pour chaque moment, chaque intention.</p>
            </div>
            <button onClick={toggleSearch} aria-label="Rechercher"
              className="w-9 h-9 rounded-full bg-charcoal border border-white/10 flex items-center justify-center flex-shrink-0"
              style={{ color: GOLD }}>
              {searchOpen ? <X size={18} /> : <Search size={18} />}
            </button>
          </div>
        )}
        {searchOpen && (
          <input autoFocus value={query} onChange={e => setQuery(e.target.value)}
            placeholder="Rechercher une routine ou un rituel…"
            className="mt-3 w-full bg-charcoal border border-white/10 rounded-xl px-4 py-2.5 text-sm text-offwhite placeholder:text-muted/60 focus:outline-none focus:border-lavender/40" />
        )}
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-24">

        {searching ? (
          /* ── Résultats de recherche (globaux) ── */
          <>
            <p className="text-xs text-muted mb-3">{searchResults.length} résultat{searchResults.length > 1 ? 's' : ''}</p>
            <div className="space-y-2">
              {searchResults.map(r => (
                <RoutineRow key={r.id} routine={r} onOpen={() => setDetail(r)} onPlay={() => play(r.id)} onToggleFav={() => toggleFav(r.id)} />
              ))}
              {searchResults.length === 0 && <p className="text-sm text-muted/70 py-8 text-center">Aucune routine trouvée.</p>}
            </div>
          </>
        ) : scope ? (
          /* ── Vue liste d'un Moment, d'un Rituel ou d'une collection ── */
          <>
            <div className="flex items-start gap-3 mb-5">
              <span className="w-12 h-12 rounded-full bg-charcoal border border-white/10 flex items-center justify-center flex-shrink-0"
                style={{ color: scope.kind === 'rituel' ? undefined : '#f0d9b0' }}>
                <ScopeIcon size={22} className={scope.kind === 'rituel' ? 'text-lavender' : ''} />
              </span>
              <div>
                <h1 className="font-serif text-2xl text-white leading-tight">{scopeTitle}</h1>
                <p className="text-xs text-muted mt-0.5">{scopeDesc}</p>
              </div>
            </div>

            {/* Filtres : intentions — pertinents seulement pour les Moments, pas les Rituels */}
            {scope.kind === 'moment' && (
              <div className="flex flex-wrap gap-2 mb-5">
                {INTENTIONS.map(({ label, tag, icon: Icon }) => {
                  const on = activeTag === tag;
                  return (
                    <button key={tag} onClick={() => setActiveTag(on ? null : tag)}
                      className={`flex items-center gap-1 rounded-full px-3 py-1.5 text-[12px] border transition-colors ${on ? 'border-transparent' : 'text-offwhite border-white/10 bg-charcoal/60'}`}
                      style={on ? { background: GOLD, color: '#2E2410' } : undefined}>
                      <Icon size={13} /> {label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between mb-3">
              <p className="text-xs text-muted">
                {scopedResults.length} routine{scopedResults.length > 1 ? 's' : ''} disponible{scopedResults.length > 1 ? 's' : ''}
              </p>
              {filtering && (
                <button onClick={() => { setActiveTag(null); setActiveTempo(null); }} className="text-xs" style={{ color: GOLD }}>
                  Effacer les filtres
                </button>
              )}
            </div>
            <div className="space-y-3">
              {scopedResults.map(r => (
                <RoutineCardLarge key={r.id} routine={r} badgeIcon={ScopeIcon}
                  onOpen={() => setDetail(r)} onPlay={() => play(r.id)} onToggleFav={() => toggleFav(r.id)} />
              ))}
              {scopedResults.length === 0 && (
                <p className="text-sm text-muted/70 py-8 text-center">
                  {filtering ? 'Aucune routine pour ces filtres.' : 'Aucune routine ici pour l\'instant.'}
                </p>
              )}
            </div>
          </>
        ) : (
          /* ── Hub : les deux entrées ── */
          <>
            {/* 1. Moments */}
            <SectionHead icon={Sunrise} title="Moments" subtitle="Des routines adaptées à votre moment de vie." large />
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-5 px-5 mb-6">
              {MOMENT_ORDER.map(slot => (
                <MomentCard key={slot} slot={slot} count={momentCount(slot)}
                  isNow={slot === now}
                  onOpen={() => openScope({ kind: 'moment', slot })} />
              ))}
            </div>

            {/* 2. Rituels */}
            <SectionHead icon={Sparkles} title="Rituels" subtitle="Des routines pour cultiver ce qui compte pour vous." large />
            <div className="grid grid-cols-2 gap-3 mb-6">
              {RITUELS_META.map(({ cat, icon }) => (
                <RituelCard key={cat} cat={cat} icon={icon} count={ritualCount(cat)}
                  onOpen={() => openScope({ kind: 'rituel', cat })} />
              ))}
            </div>

            {/* ① Reprendre — routine du jour non terminée (lance directement) */}
            {resumeRoutine && (
              <>
                <SectionHead icon={RotateCcw} title="Reprendre" subtitle="Votre routine du jour n'est pas terminée." />
                <div className="mb-6">
                  <ResumeCard routine={resumeRoutine} onResume={() => play(resumeRoutine.id)} />
                </div>
              </>
            )}

            {/* ② Suggéré pour vous — d'après le ressenti du jour */}
            {checkinTag && suggested.length > 0 && (
              <>
                <SectionHead icon={Sparkles} title="Suggéré pour vous"
                  subtitle={`${SUGGEST_LABEL[checkinTag]}, ${MOMENT_CTX[now]}.`} large />
                <div className="flex gap-3 overflow-x-auto pb-2 -mx-5 px-5 mb-6">
                  {suggested.map(r => (
                    <SuggestCard key={r.id} routine={r} onOpen={() => setDetail(r)} />
                  ))}
                </div>
              </>
            )}

            {/* ③ Pour ce moment — toujours présent (basé sur l'heure) */}
            <SectionHead icon={MOMENT_META[now].icon} title={`Pour ${MOMENT_CTX[now]}`} subtitle={FORMOMENT_SUB[now]} large />
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-5 px-5">
              {forMoment.map(r => (
                <SuggestCard key={r.id} routine={r} onOpen={() => setDetail(r)} />
              ))}
              {forMoment.length === 0 && (
                <p className="text-sm text-muted/70 py-4">Aucune routine pour ce moment.</p>
              )}
            </div>
          </>
        )}
      </div>

      <AnimatePresence>
        {detailLive && (
          <RoutineDetail routine={detailLive} onClose={() => setDetail(null)}
            onPlay={() => play(detailLive.id)} onToggleFav={() => toggleFav(detailLive.id)} />
        )}
      </AnimatePresence>
    </div>
  );
}
