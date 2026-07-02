import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Quote, Star, Pencil, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Mantra, Tag } from '../types';

const TAGS: Tag[] = ['Présence', 'Sérénité', 'Focus', 'Énergie', 'Émotions'];

// ─── Add/Edit Modal ────────────────────────────────────────────────────────────
function MantraModal({ initial, onSave, onClose }: {
  initial?: { text: string; tag: Tag };
  onSave: (text: string, tag: Tag) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState(initial?.text || '');
  const [tag, setTag] = useState<Tag>(initial?.tag || 'Présence');

  // Repositionne le modal au-dessus du clavier virtuel
  const [offsetBottom, setOffsetBottom] = useState(0);
  useEffect(() => {
    const vv = (window as any).visualViewport;
    if (!vv) return;
    const onResize = () => {
      const keyboardHeight = window.innerHeight - vv.height - vv.offsetTop;
      setOffsetBottom(Math.max(0, keyboardHeight));
    };
    vv.addEventListener('resize', onResize);
    vv.addEventListener('scroll', onResize);
    return () => {
      vv.removeEventListener('resize', onResize);
      vv.removeEventListener('scroll', onResize);
    };
  }, []);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm px-5"
      style={{ paddingBottom: offsetBottom }}>
      <motion.div
        initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
        className="w-full bg-midnight border border-white/10 rounded-3xl overflow-hidden flex flex-col shadow-2xl mt-12"
        style={{ maxHeight: offsetBottom > 0 ? `calc(100vh - ${offsetBottom + 48}px)` : '80vh' }}>
        {/* Header */}
        <div className="flex justify-between items-center px-6 pt-5 pb-4 border-b border-white/5 flex-shrink-0">
          <button onClick={onClose} className="p-2 text-muted hover:text-offwhite rounded-full"><X size={20} /></button>
          <h3 className="text-lg font-serif text-white">{initial ? 'Modifier' : 'Ajouter un mantra'}</h3>
          <button onClick={() => { if (text.trim()) { onSave(text.trim(), tag); onClose(); } }}
            className={`text-sm font-medium transition-all px-3 py-1 rounded-full ${text.trim() ? 'text-lavender hover:bg-lavender/10' : 'text-muted/30 pointer-events-none'}`}>
            {initial ? 'Modifier' : 'Ajouter'}
          </button>
        </div>
        {/* Contenu scrollable */}
        <div className="flex-1 overflow-y-auto px-6 pt-5 pb-6">
          <textarea value={text} onChange={e => setText(e.target.value)} rows={4} autoFocus
            placeholder="Ex: Je suis en paix avec moi-même..."
            className="w-full bg-charcoal border border-lavender/30 rounded-xl p-4 text-offwhite text-sm resize-none focus:outline-none focus:border-lavender/60 mb-6" />
          <label className="text-xs text-muted uppercase tracking-widest mb-3 block">Tag (catégorie)</label>
          <div className="flex flex-wrap gap-2 mb-6">
            {TAGS.map(t => (
              <button key={t} onClick={() => setTag(t)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${tag === t ? 'bg-lavender text-midnight' : 'bg-charcoal border border-white/10 text-muted hover:border-lavender/30'}`}>
                {t}
              </button>
            ))}
          </div>
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-3 rounded-full bg-white/5 text-muted font-medium hover:bg-white/10">Annuler</button>
            <button onClick={() => { if (text.trim()) { onSave(text.trim(), tag); onClose(); } }}
              className={`flex-1 py-3 rounded-full font-medium transition-colors ${text.trim() ? 'bg-lavender text-midnight hover:bg-white' : 'bg-lavender/30 text-midnight/50 cursor-not-allowed'}`}>
              {initial ? 'Modifier' : 'Ajouter'}
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Mantra Card ───────────────────────────────────────────────────────────────
function MantraCard({ item, onToggleFav, onEdit, onDelete }: {
  item: Mantra; onToggleFav: () => void; onEdit: () => void; onDelete: () => void;
}) {
  return (
    <motion.div layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
      className="bg-charcoal border border-white/5 rounded-3xl p-6 relative group">
      <Quote className="absolute top-5 left-5 text-lavender/10" size={36} />
      <p className="text-lg font-serif italic text-offwhite leading-relaxed mb-5 text-center relative z-10">"{item.text}"</p>
      <div className="flex gap-3 justify-center">
        <button onClick={onToggleFav} className={`p-2.5 rounded-full transition-colors ${item.favorite ? 'bg-yellow-400/15 text-yellow-400' : 'bg-white/5 text-muted hover:text-yellow-400 hover:bg-yellow-400/10'}`}>
          <Star size={17} fill={item.favorite ? 'currentColor' : 'none'} />
        </button>
        <button onClick={onEdit} className="p-2.5 rounded-full bg-white/5 text-muted hover:text-lavender hover:bg-lavender/10 transition-colors"><Pencil size={17} /></button>
        <button onClick={onDelete} className="p-2.5 rounded-full bg-white/5 text-muted hover:text-rose-400 hover:bg-rose-400/10 transition-colors"><Trash2 size={17} /></button>
      </div>
    </motion.div>
  );
}

// ─── Section partagée (liste + ajout/édition) ───────────────────────────────────
// Utilisée par l'onglet Mantra et par l'onglet Mantras du Journal.
// Le bouton "+" est piloté depuis la page parente via showAdd/onCloseAdd.
export function MantraSection({ showAdd, onCloseAdd }: { showAdd: boolean; onCloseAdd: () => void }) {
  const { state, dispatch } = useApp();
  const [editItem, setEditItem] = useState<Mantra | null>(null);

  const handleAdd = (text: string, tag: Tag) => {
    dispatch({ type: 'ADD_MANTRA', payload: { id: `m-${Date.now()}`, text, tag, favorite: false, isCustom: true } });
  };

  const handleEdit = (id: string, text: string, tag: Tag) => {
    dispatch({ type: 'EDIT_MANTRA', payload: { id, text, tag } });
  };

  const handleDelete = (id: string) => {
    dispatch({ type: 'DELETE_MANTRA', payload: id });
  };

  const handleToggleFav = (id: string) => {
    dispatch({ type: 'TOGGLE_MANTRA_FAVORITE', payload: id });
  };

  return (
    <>
      <AnimatePresence mode="popLayout">
        <div className="space-y-4">
          {state.mantras.map(item => (
            <MantraCard key={item.id} item={item}
              onToggleFav={() => handleToggleFav(item.id)}
              onEdit={() => setEditItem(item)}
              onDelete={() => handleDelete(item.id)} />
          ))}
        </div>
      </AnimatePresence>

      <AnimatePresence>
        {showAdd && <MantraModal onSave={handleAdd} onClose={onCloseAdd} />}
        {editItem && (
          <MantraModal initial={{ text: editItem.text, tag: editItem.tag }}
            onSave={(text, tag) => { handleEdit(editItem.id, text, tag); setEditItem(null); }}
            onClose={() => setEditItem(null)} />
        )}
      </AnimatePresence>
    </>
  );
}
