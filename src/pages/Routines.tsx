import React, { useState, useRef } from 'react';
import {
  DndContext, closestCenter, PointerSensor, TouchSensor,
  useSensor, useSensors, DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext, verticalListSortingStrategy,
  useSortable, arrayMove,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Clock, MoreHorizontal, Plus, X, Trash2, Pencil, Copy, GripVertical, ChevronUp, ChevronDown, ArrowLeft, Sunrise, Sun, Moon, Heart } from 'lucide-react';
import { useApp, getAllRoutines } from '../context/AppContext';
import { Routine, Tag, Exercise, TimeSlot } from '../types';
import { DEFAULT_ROUTINES } from '../data/routines';
import { ROUTINE_SOUNDS, soundPath } from '../data/sounds';
import { TIME_SLOT_SHORT_LABELS } from '../data/timeSlots';

const TIME_SLOT_ICONS: Record<TimeSlot, React.ElementType> = {
  matin: Sunrise,
  pause: Sun,
  soir: Moon,
};

const EXERCISE_TYPES = ['meditation', 'breathing', 'movement', 'shower', 'mantra', 'journal', 'visualization', 'autre'];
const EXERCISE_TYPE_LABELS: Record<string, string> = {
  meditation: 'Méditation', breathing: 'Respiration', movement: 'Mouvement',
  shower: 'Douche', mantra: 'Mantra', journal: 'Journal', visualization: 'Visualisation', autre: 'Autre',
};
const EXERCISE_TYPE_ICONS: Record<string, string> = {
  meditation: '🧘', breathing: '🌬', movement: '🏃', shower: '🚿',
  mantra: '🌸', journal: '📖', visualization: '✨', autre: '⭐',
};

// ─── Routine Card ─────────────────────────────────────────────────────────────
function RoutineCard({ routine, onPlay, onEdit, onDuplicate, onDelete, onToggleFavorite }: {
  routine: Routine; onPlay: () => void; onEdit: () => void; onDuplicate: () => void; onDelete: () => void; onToggleFavorite: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isOverride = routine.isCustom && routine.id.startsWith('routine-');
  const fav = routine.favorite === true;

  return (
    <div className="bg-charcoal/60 border border-white/5 rounded-3xl p-5 hover:border-lavender/30 transition-all relative">
      <div className="flex justify-between items-start mb-4">
        <button onClick={onPlay} className="w-10 h-10 rounded-2xl bg-lavender/15 flex items-center justify-center hover:bg-lavender/30 transition-all">
          <Play size={18} fill="currentColor" className="ml-0.5 text-lavender" />
        </button>
        <div className="flex items-center gap-1">
          <button onClick={onToggleFavorite} aria-label={fav ? 'Retirer des favoris' : 'Ajouter aux favoris'} className="p-1.5">
            <Heart size={19} style={fav ? { color: '#C9A86A', fill: '#C9A86A' } : undefined} className={fav ? '' : 'text-muted/50 hover:text-offwhite'} />
          </button>
          <button onClick={() => setMenuOpen(o => !o)} className="text-muted/50 hover:text-offwhite p-1"><MoreHorizontal size={20} /></button>
        </div>
      </div>
      <h3 className="text-lg font-medium text-offwhite mb-1">{routine.title}</h3>
      <div className="flex items-center gap-4 text-xs text-muted">
        <div className="flex items-center gap-1.5"><Clock size={12} /><span>{routine.durationMinutes} min</span></div>
        <div className="w-1 h-1 rounded-full bg-white/20" />
        <span>{routine.exercises.length} étapes</span>
        {isOverride
          ? <span className="px-2 py-0.5 rounded-full bg-lavender/10 text-lavender border border-lavender/20">Modifiée</span>
          : routine.isCustom
            ? <span className="px-2 py-0.5 rounded-full bg-lavender/10 text-lavender">Perso</span>
            : null
        }
      </div>
      <AnimatePresence>
        {menuOpen && (
          <motion.div initial={{ opacity: 0, scale: 0.95, y: -10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
            className="absolute right-4 top-14 z-50 bg-charcoal border border-white/10 rounded-2xl shadow-xl overflow-hidden min-w-[170px]">
            <button onClick={() => { onPlay(); setMenuOpen(false); }} className="w-full text-left px-4 py-3 text-sm text-offwhite hover:bg-lavender/10 flex items-center gap-3"><Play size={15} /><span>Démarrer</span></button>
            <button onClick={() => { onEdit(); setMenuOpen(false); }} className="w-full text-left px-4 py-3 text-sm text-offwhite hover:bg-lavender/10 flex items-center gap-3"><Pencil size={15} /><span>Modifier</span></button>
            <button onClick={() => { onDuplicate(); setMenuOpen(false); }} className="w-full text-left px-4 py-3 text-sm text-offwhite hover:bg-lavender/10 flex items-center gap-3"><Copy size={15} /><span>Dupliquer</span></button>
            <button onClick={() => { onDelete(); setMenuOpen(false); }} className="w-full text-left px-4 py-3 text-sm text-rose-400 hover:bg-rose-400/10 flex items-center gap-3"><Trash2 size={15} /><span>Supprimer</span></button>
          </motion.div>
        )}
      </AnimatePresence>
      {menuOpen && <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} />}
    </div>
  );
}

// ─── Musiques disponibles (tag 'routine') ───────────────────────────────────
const MUSIC_OPTIONS = [
  { label: 'Aucune', value: null },
  ...ROUTINE_SOUNDS.map(s => ({ label: s.label, value: soundPath(s.file) })),
];

// ─── Page plein écran — édition d'un exercice ─────────────────────────────────
function StepEditPage({ step, onSave, onClose }: {
  step: Partial<Exercise>;
  onSave: (s: Partial<Exercise>) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Partial<Exercise>>({ ...step });
  const canSave = !!(draft.title?.trim() || draft.type);

  return (
    <motion.div
      initial={{ opacity: 0, x: '100%' }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: '100%' }}
      transition={{ type: 'spring', damping: 28, stiffness: 260 }}
      className="fixed inset-0 z-[60] flex flex-col bg-midnight"
    >
      {/* Nav bar */}
      <div className="flex items-center justify-between px-4 pt-14 pb-4 border-b border-white/5 flex-shrink-0">
        <button onClick={onClose} className="flex items-center gap-1.5 text-muted hover:text-offwhite transition-colors p-1">
          <ArrowLeft size={18} />
          <span className="text-sm">Retour</span>
        </button>
        <h4 className="text-base font-serif text-white">
          {step.title ? 'Modifier l\'exercice' : 'Nouvel exercice'}
        </h4>
        <button
          onClick={() => { if (canSave) { onSave(draft); onClose(); } }}
          className={`text-sm font-medium px-4 py-1.5 rounded-full transition-all ${
            canSave
              ? 'text-midnight bg-lavender hover:bg-white'
              : 'text-muted/30 pointer-events-none'
          }`}
        >
          Enregistrer
        </button>
      </div>

      {/* Corps scrollable */}
      <div className="flex-1 overflow-y-auto px-5 py-5 pb-44 space-y-5">

        {/* Type */}
        <div>
          <label className="text-[10px] text-muted uppercase tracking-widest mb-2 block">Type d'activité</label>
          <div className="grid grid-cols-4 gap-2">
            {EXERCISE_TYPES.map(t => (
              <button key={t} onClick={() => setDraft(d => ({ ...d, type: t as any }))}
                className={`flex flex-col items-center gap-1 py-3 rounded-2xl border text-xs transition-all ${
                  draft.type === t
                    ? 'bg-lavender/15 border-lavender/50 text-lavender'
                    : 'bg-charcoal/40 border-white/5 text-muted hover:border-lavender/20'
                }`}>
                <span className="text-lg">{EXERCISE_TYPE_ICONS[t]}</span>
                <span className="text-[9px] leading-tight text-center">{EXERCISE_TYPE_LABELS[t]}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Titre */}
        <div>
          <label className="text-[10px] text-muted uppercase tracking-widest mb-2 block">Titre</label>
          <input
            type="text"
            value={draft.title || ''}
            onChange={e => setDraft(d => ({ ...d, title: e.target.value }))}
            placeholder="Ex: Méditation d'ancrage"
            className="w-full bg-charcoal border border-lavender/20 rounded-xl px-4 py-3 text-offwhite text-sm placeholder:text-muted/50 focus:outline-none focus:border-lavender/50"
          />
        </div>

        {/* Sous-titre + Durée */}
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="text-[10px] text-muted uppercase tracking-widest mb-2 block">Sous-titre</label>
            <input
              type="text"
              value={draft.subtitle || ''}
              onChange={e => setDraft(d => ({ ...d, subtitle: e.target.value }))}
              placeholder="Optionnel"
              className="w-full bg-charcoal border border-lavender/20 rounded-xl px-4 py-3 text-offwhite text-sm placeholder:text-muted/50 focus:outline-none focus:border-lavender/50"
            />
          </div>
          <div className="w-28">
            <label className="text-[10px] text-muted uppercase tracking-widest mb-2 block">Durée (min)</label>
            <input
              type="number" min="1"
              value={draft.durationMinutes ?? ''}
              onChange={e => setDraft(d => ({ ...d, durationMinutes: e.target.value ? parseInt(e.target.value) : undefined }))}
              placeholder="—"
              className="w-full bg-charcoal border border-lavender/20 rounded-xl px-4 py-3 text-offwhite text-sm placeholder:text-muted/50 focus:outline-none focus:border-lavender/50"
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="text-[10px] text-muted uppercase tracking-widest mb-2 block">Description & guidage</label>
          <textarea
            value={draft.description || ''}
            onChange={e => setDraft(d => ({ ...d, description: e.target.value }))}
            placeholder="Instructions, consignes, guidage…"
            rows={5}
            className="w-full bg-charcoal border border-lavender/20 rounded-xl px-4 py-3 text-offwhite text-sm placeholder:text-muted/50 focus:outline-none focus:border-lavender/50 resize-none"
          />
        </div>

        {/* Musique */}
        <div>
          <label className="text-[10px] text-muted uppercase tracking-widest mb-2 block">🎵 Musique de fond</label>
          <select
            value={draft.music ?? ''}
            onChange={e => setDraft(d => ({ ...d, music: e.target.value || null }))}
            className="w-full bg-charcoal border border-lavender/20 rounded-xl px-4 py-3 text-offwhite text-sm focus:outline-none focus:border-lavender/50 appearance-none cursor-pointer"
          >
            {MUSIC_OPTIONS.map(opt => (
              <option key={String(opt.value)} value={opt.value ?? ''}>{opt.label}</option>
            ))}
          </select>
        </div>

      </div>
    </motion.div>
  );
}

// ─── Ligne d'étape ────────────────────────────────────────────────────────────
function StepRow({ step, index, total, onMoveUp, onMoveDown, onEdit, onRemove }: {
  step: Partial<Exercise>;
  index: number;
  total: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const icon = step.type ? EXERCISE_TYPE_ICONS[step.type] || '⭐' : '⭐';
  const typeLabel = step.type ? EXERCISE_TYPE_LABELS[step.type] : 'À définir';
  const sortableId = step.id || `step-${index}`;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: sortableId });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-2 bg-midnight/60 border rounded-2xl px-3 py-4 transition-colors ${
        isDragging ? 'border-lavender/50 bg-lavender/5 opacity-70 shadow-xl' : 'border-white/5'
      }`}
    >
      {/* Drag handle */}
      <div
        {...attributes}
        {...listeners}
        className="cursor-grab active:cursor-grabbing text-muted/30 hover:text-muted/60 flex-shrink-0 touch-none"
      >
        <GripVertical size={18} />
      </div>

      {/* Icon */}
      <div className="w-8 h-8 rounded-xl bg-lavender/10 flex items-center justify-center text-sm flex-shrink-0">
        {icon}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="text-base text-offwhite truncate">
          {step.title || typeLabel}
        </p>
        <p className="text-xs text-muted">
          {typeLabel}{step.durationMinutes ? ` · ${step.durationMinutes} min` : ''}
        </p>
      </div>

      {/* Flèches */}
      <div className="flex flex-col gap-0.5 flex-shrink-0">
        <button
          onClick={onMoveUp}
          disabled={index === 0}
          className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${
            index === 0 ? 'text-muted/20' : 'text-muted/60 hover:text-offwhite hover:bg-white/10'
          }`}
        >
          <ChevronUp size={14} />
        </button>
        <button
          onClick={onMoveDown}
          disabled={index === total - 1}
          className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${
            index === total - 1 ? 'text-muted/20' : 'text-muted/60 hover:text-offwhite hover:bg-white/10'
          }`}
        >
          <ChevronDown size={14} />
        </button>
      </div>

      {/* Crayon */}
      <button
        onClick={onEdit}
        className="w-7 h-7 rounded-xl bg-lavender/10 border border-lavender/20 flex items-center justify-center text-lavender hover:bg-lavender/20 flex-shrink-0"
      >
        <Pencil size={12} />
      </button>

      {/* Croix */}
      <button
        onClick={onRemove}
        className="w-7 h-7 rounded-xl bg-rose-400/10 border border-rose-400/20 flex items-center justify-center text-rose-400 hover:bg-rose-400/20 flex-shrink-0"
      >
        <X size={12} />
      </button>
    </div>
  );
}

// ─── Modal routine ────────────────────────────────────────────────────────────
function RoutineModal({ routine, onSave, onClose }: {
  routine?: Partial<Routine>; onSave: (r: Partial<Routine>) => void; onClose: () => void;
}) {
  const [title, setTitle] = useState(routine?.title || '');
  const [steps, setSteps] = useState<Partial<Exercise>[]>(
    routine?.exercises?.length ? routine.exercises : []
  );
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [tag, setTag] = useState<Tag>(routine?.tag || 'Présence');
  const [defaultSlot, setDefaultSlot] = useState<TimeSlot>(routine?.defaultTimeSlot || 'matin');
  const [isDefault, setIsDefault] = useState<boolean>(!!routine?.defaultTimeSlot);


  const totalDuration = steps.reduce((acc, s) => acc + (s.durationMinutes || 0), 0);

  const addStep = () => {
    setSteps(s => [...s, { type: undefined, title: '', durationMinutes: undefined, description: '', subtitle: '' }]);
    setEditingIndex(steps.length); // ouvre directement la modale sur la nouvelle étape
  };

  const updateStep = (i: number, s: Partial<Exercise>) =>
    setSteps(prev => prev.map((p, idx) => idx === i ? s : p));

  const removeStep = (i: number) =>
    setSteps(prev => prev.filter((_, idx) => idx !== i));

  const moveStep = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= steps.length) return;
    setSteps(prev => {
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  };

  // Drag & drop dnd-kit
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  );
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setSteps(prev => {
      const ids = prev.map((s, i) => s.id || `step-${i}`);
      const oldIndex = ids.indexOf(active.id as string);
      const newIndex = ids.indexOf(over.id as string);
      return arrayMove(prev, oldIndex, newIndex);
    });
  };

  const handleSave = () => {
    if (!title.trim()) return;
    const exercises: Exercise[] = steps.map((s, i) => ({
      id: s.id || `custom-ex-${Date.now()}-${i}`,
      type: (s.type || 'autre') as any,
      title: s.title || (s.type ? EXERCISE_TYPE_LABELS[s.type] : 'Étape'),
      subtitle: s.subtitle || '',
      durationMinutes: s.durationMinutes ?? 1,
      description: s.description || '',
      music: s.music ?? null,
    }));
    onSave({
      title: title.trim(),
      exercises,
      durationMinutes: totalDuration,
      tag,
      defaultTimeSlot: isDefault ? defaultSlot : null,
      favorite: routine?.favorite,
    });
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex flex-col bg-midnight overflow-y-auto"
    >
      {/* Header */}
      <div className="flex justify-between items-center px-6 pt-14 pb-4 border-b border-white/5 flex-shrink-0 bg-midnight sticky top-0 z-10">
        <button onClick={onClose} className="text-muted hover:text-offwhite p-1"><X size={22} /></button>
        <h3 className="text-xl font-serif text-white">{routine?.id ? 'Modifier' : 'Nouvelle routine'}</h3>
        <button
          onClick={handleSave}
          className={`text-sm font-medium transition-all ${title.trim() ? 'text-lavender hover:text-white' : 'text-muted/30 pointer-events-none'}`}
        >
          {routine?.id ? 'Enregistrer' : 'Créer'}
        </button>
      </div>

      <div className="px-6 pt-5 pb-40 relative">
        {/* Titre */}
        <label className="text-xs text-muted uppercase tracking-widest mb-2 block">Titre de la routine</label>
        <input
          type="text"
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Ex: Routine du matin"
          className="w-full bg-charcoal border border-lavender/20 rounded-xl px-4 py-3 text-offwhite placeholder:text-muted/50 mb-6 focus:outline-none focus:border-lavender/50"
        />

        {/* Tag (objectif) */}
        <label className="text-xs text-muted uppercase tracking-widest mb-2 block">Tag</label>
        <div className="grid grid-cols-3 gap-2 mb-6">
          {(['Présence', 'Sérénité', 'Focus', 'Énergie', 'Émotions'] as Tag[]).map(t => (
            <button key={t} onClick={() => setTag(t)}
              className={`py-3 rounded-2xl border text-xs font-medium transition-all ${
                tag === t
                  ? 'bg-lavender/15 border-lavender/50 text-lavender'
                  : 'bg-charcoal/40 border-white/5 text-muted hover:border-lavender/20'
              }`}>
              {t}
            </button>
          ))}
        </div>

        {/* Moment de la journée */}
        <label className="text-xs text-muted uppercase tracking-widest mb-2 block">Moment de la journée</label>
        <div className="grid grid-cols-3 gap-2 mb-6">
          {(['matin', 'pause', 'soir'] as TimeSlot[]).map(s => {
            const Icon = TIME_SLOT_ICONS[s];
            return (
              <button key={s} onClick={() => setDefaultSlot(s)}
                className={`flex flex-col items-center gap-1.5 py-3 rounded-2xl border text-xs transition-all ${
                  defaultSlot === s
                    ? 'bg-lavender/15 border-lavender/50 text-lavender'
                    : 'bg-charcoal/40 border-white/5 text-muted hover:border-lavender/20'
                }`}>
                <Icon size={18} />
                <span>{TIME_SLOT_SHORT_LABELS[s]}</span>
              </button>
            );
          })}
        </div>

        {/* Routine par défaut */}
        <div className="flex items-center justify-between gap-4 bg-charcoal/40 border border-white/5 rounded-2xl px-4 py-3.5 mb-6">
          <div>
            <p className="text-sm font-medium text-offwhite">Routine par défaut</p>
            <p className="text-xs text-muted mt-0.5">Proposée en priorité pour ce moment</p>
          </div>
          <button onClick={() => setIsDefault(v => !v)}
            className={`relative w-12 h-7 rounded-full transition-colors duration-300 flex-shrink-0 ${isDefault ? 'bg-lavender' : 'bg-white/10'}`}>
            <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform duration-300 ${isDefault ? 'translate-x-5' : 'translate-x-0'}`} />
          </button>
        </div>

        {/* Étapes header */}
        <div className="flex justify-between items-center mb-3">
          <p className="text-sm font-medium text-offwhite">
            Étapes <span className="text-muted ml-2">{totalDuration} min au total</span>
          </p>
          <button
            onClick={addStep}
            className="flex items-center gap-1.5 text-xs text-lavender hover:text-white transition-colors px-3 py-1.5 rounded-full border border-lavender/30 hover:bg-lavender/10"
          >
            <Plus size={14} />Ajouter
          </button>
        </div>

        {/* Liste des étapes */}
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext
            items={steps.map((s, i) => s.id || `step-${i}`)}
            strategy={verticalListSortingStrategy}
          >
            <div className="space-y-2">
              {steps.map((step, i) => (
                <StepRow
                  key={step.id || i}
                  step={step}
                  index={i}
                  total={steps.length}
                  onMoveUp={() => moveStep(i, -1)}
                  onMoveDown={() => moveStep(i, 1)}
                  onEdit={() => setEditingIndex(i)}
                  onRemove={() => removeStep(i)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>

        {steps.length === 0 && (
          <div className="text-center py-8 text-muted text-sm">Ajoutez au moins une étape</div>
        )}

        {/* Page plein écran édition étape */}
        <AnimatePresence>
          {editingIndex !== null && (
            <StepEditPage
              step={steps[editingIndex]}
              onSave={s => updateStep(editingIndex, s)}
              onClose={() => setEditingIndex(null)}
            />
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}



// ─── Main ─────────────────────────────────────────────────────────────────────
export function Routines({ onPlayRoutine }: { onPlayRoutine: (routineId: string) => void }) {
  const { state, dispatch } = useApp();
  const [showAdd, setShowAdd] = useState(false);
  const [editRoutine, setEditRoutine] = useState<Routine | null>(null);

  const isDefaultRoutine = (id: string) => DEFAULT_ROUTINES.some(r => r.id === id);

  const handleAdd = (data: Partial<Routine>) => {
    dispatch({ type: 'ADD_ROUTINE', payload: {
      id: `custom-${Date.now()}`, title: data.title!, tag: data.tag || 'Présence',
      durationMinutes: data.durationMinutes || 0, exercises: data.exercises || [], isCustom: true,
      defaultTimeSlot: data.defaultTimeSlot ?? null, favorite: data.favorite ?? false,
    }});
  };

  const handleEditSave = (r: Routine, data: Partial<Routine>) => {
    const updated = { ...r, ...data, isCustom: true };
    if (isDefaultRoutine(r.id) && !state.routines.find(sr => sr.id === r.id)) {
      // Première modification d'une routine de base → ADD avec même ID
      dispatch({ type: 'ADD_ROUTINE', payload: updated });
    } else {
      dispatch({ type: 'EDIT_ROUTINE', payload: updated });
    }
  };

  const handleDuplicate = (routine: Routine) => {
    dispatch({ type: 'ADD_ROUTINE', payload: {
      ...routine,
      id: `custom-${Date.now()}`,
      title: `${routine.title} (copie)`,
      isCustom: true,
    }});
  };

  const handleDelete = (routine: Routine) => {
    if (!window.confirm('Supprimer cette routine ?')) return;
    if (isDefaultRoutine(routine.id)) {
      // Routine de base : stocker un tombstone pour la masquer localement
      const tombstone = { ...routine, isCustom: true, title: '__DELETED__' } as Routine;
      if (state.routines.find(r => r.id === routine.id)) {
        dispatch({ type: 'EDIT_ROUTINE', payload: tombstone });
      } else {
        dispatch({ type: 'ADD_ROUTINE', payload: tombstone });
      }
    } else {
      dispatch({ type: 'DELETE_ROUTINE', payload: routine.id });
    }
  };

  return (
    <div className="flex flex-col h-full pt-0">
      {/* Header figé */}
      <div className="flex justify-between items-end px-6 pb-6 flex-shrink-0">
        <div>
          <h1 className="text-3xl font-serif text-white mb-1">Mes Routines</h1>
          <p className="text-muted text-sm">Organisez votre journée</p>
        </div>
        <button onClick={() => setShowAdd(true)} className="w-10 h-10 rounded-full bg-charcoal border border-white/10 flex items-center justify-center text-offwhite hover:bg-lavender/20 transition-colors">
          <Plus size={20} />
        </button>
      </div>

      {/* Liste scrollable — créées par l'utilisateur ∪ favoris */}
      <div className="flex-1 overflow-y-auto px-6 pb-24">
        <div className="space-y-4">
          {getAllRoutines(state.routines)
            .filter(r => r.favorite === true || r.id.startsWith('custom-'))
            .map(routine => (
              <motion.div key={routine.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <RoutineCard
                  routine={routine}
                  onPlay={() => onPlayRoutine(routine.id)}
                  onEdit={() => setEditRoutine(routine)}
                  onDuplicate={() => handleDuplicate(routine)}
                  onDelete={() => handleDelete(routine)}
                  onToggleFavorite={() => dispatch({ type: 'TOGGLE_ROUTINE_FAVORITE', payload: routine.id })}
                />
              </motion.div>
            ))}
          {getAllRoutines(state.routines).filter(r => r.favorite === true || r.id.startsWith('custom-')).length === 0 && (
            <div className="text-center text-muted text-sm py-16">
              Aucune routine pour l'instant.<br />Créez-en une, ou ajoutez un favori depuis l'Explorer.
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showAdd && <RoutineModal onSave={data => { handleAdd(data); setShowAdd(false); }} onClose={() => setShowAdd(false)} />}
        {editRoutine && (
          <RoutineModal routine={editRoutine}
            onSave={data => { handleEditSave(editRoutine, data); setEditRoutine(null); }}
            onClose={() => setEditRoutine(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
