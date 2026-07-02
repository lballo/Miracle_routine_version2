import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { PenLine, ChevronLeft, ChevronRight, X, ArrowLeft, Check, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MORNING_QUESTIONS, EVENING_QUESTIONS } from '../data/questions';
import { JournalEntry, Tag } from '../types';
import { MantraSection } from '../components/MantraSection';

function formatDate(isoStr: string) {
  const d = new Date(isoStr);
  const now = new Date();
  const diff = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  if (diff === 0) return `Aujourd'hui, ${h}:${m}`;
  if (diff === 1) return `Hier, ${h}:${m}`;
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}, ${h}:${m}`;
}

// ─── Page d'écriture plein écran — style Sanctuaire ──────────────────────────
function WritingPage({ question, type, onSave, onClose }: {
  question: string; type: 'morning' | 'evening'; onSave: (text: string) => void; onClose: () => void;
}) {
  const [text, setText] = useState('');
  const isMorning = type === 'morning';
  const canSave = text.trim().length > 0;

  // Formatage de la date
  const now = new Date();
  const days = ['Dimanche','Lundi','Mardi','Mercredi','Jeudi','Vendredi','Samedi'];
  const months = ['jan.','fév.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
  const dateLabel = `${days[now.getDay()]} ${now.getDate()} ${months[now.getMonth()]}`;

  return (
    <motion.div
      initial={{ opacity: 0, x: '100%' }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: '100%' }}
      transition={{ type: 'spring', damping: 28, stiffness: 260 }}
      className="fixed inset-0 z-[100] flex flex-col bg-midnight overflow-hidden"
    >
      {/* Cercles décoratifs — coin haut droit */}
      <div className="absolute top-0 right-0 pointer-events-none">
        <div className="w-48 h-48 rounded-full border border-lavender/10 absolute -top-16 -right-16" />
        <div className="w-28 h-28 rounded-full border border-lavender/10 absolute -top-6 -right-6" />
      </div>

      {/* Nav bar */}
      <div className="flex items-center justify-between px-5 pt-14 pb-3 flex-shrink-0 relative z-10">
        <button onClick={onClose} className="flex items-center gap-1.5 text-muted hover:text-offwhite transition-colors">
          <ArrowLeft size={17} />
          <span className="text-sm">Retour</span>
        </button>
        <button
          onClick={() => { if (canSave) { onSave(text.trim()); onClose(); } }}
          className={`flex items-center gap-1.5 text-sm font-medium px-4 py-1.5 rounded-full transition-all ${
            canSave
              ? 'bg-lavender text-midnight hover:bg-white'
              : 'bg-lavender/10 text-lavender/30 pointer-events-none'
          }`}
        >
          <Check size={13} />
          Sauvegarder
        </button>
      </div>

      {/* Meta — date + moment */}
      <div className="flex items-center gap-2 px-5 pb-3 flex-shrink-0 relative z-10">
        <span className="text-xs text-muted/60">{dateLabel}</span>
        <div className="w-1 h-1 rounded-full bg-lavender/30" />
        <span className={`text-xs font-medium ${isMorning ? 'text-lavender' : 'text-indigo-300/80'}`}>
          {isMorning ? '🌅 Matin' : '🌙 Soir'}
        </span>
      </div>

      {/* Bloc question avec bordure gauche */}
      <div className={`mx-5 mb-5 flex-shrink-0 border-l-2 pl-4 pr-4 py-3 rounded-r-2xl relative z-10 ${
        isMorning
          ? 'border-lavender bg-lavender/5'
          : 'border-indigo-400/60 bg-indigo-400/5'
      }`}>
        <p className={`text-[10px] font-medium uppercase tracking-widest mb-1.5 ${
          isMorning ? 'text-lavender' : 'text-indigo-300/80'
        }`}>
          {isMorning ? 'Question matinale' : 'Question du soir'}
        </p>
        <h2 className="text-xl font-serif text-offwhite leading-snug font-medium">
          {question}
        </h2>
      </div>

      {/* Zone d'écriture avec lignes fines */}
      <div
        className="flex-1 px-5 pb-6 min-h-0 relative z-10"
        style={{
          backgroundImage: 'repeating-linear-gradient(to bottom, transparent 0px, transparent 27px, rgba(155,142,196,0.07) 27px, rgba(155,142,196,0.07) 28px)',
        }}
      >
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          autoFocus
          placeholder={isMorning ? 'Laisse venir ce qui est vrai pour toi ce matin…' : 'Ce soir, je reviens à moi…'}
          className="w-full h-full bg-transparent text-offwhite placeholder:text-muted/25 text-base leading-[27px] resize-none focus:outline-none"
        />
      </div>
    </motion.div>
  );
}

// ─── Modal de lecture ─────────────────────────────────────────────────────────
function ReadEntryModal({ entry, onClose }: { entry: JournalEntry; onClose: () => void }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 backdrop-blur-sm px-5">
      <motion.div initial={{ scale: 0.95, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 20 }}
        className="w-full bg-midnight border border-white/10 rounded-3xl overflow-hidden max-h-[75vh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-white/5">
          <button onClick={onClose} className="p-2 rounded-full text-muted hover:text-offwhite"><X size={20} /></button>
          <p className="text-xs text-lavender/70 uppercase tracking-widest font-medium">
            {entry.type === 'morning' ? '🌅 Question matinale' : '🌙 Question du soir'}
          </p>
          <div className="w-9" />
        </div>
        {entry.question && (
          <div className="px-6 py-4 border-b border-white/5 bg-lavender/5">
            <p className="text-base font-serif text-offwhite leading-relaxed italic">"{entry.question}"</p>
          </div>
        )}
        <div className="flex-1 overflow-y-auto px-6 pt-5 pb-6">
          <p className="text-xs text-muted mb-4">{formatDate(entry.date)}</p>
          <p className="text-offwhite text-base leading-relaxed whitespace-pre-line">{entry.text}</p>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Question Card ─────────────────────────────────────────────────────────────
function QuestionCard({ type, tag, onWrite }: { type: 'morning' | 'evening'; tag: Tag | null; onWrite: (q: string) => void }) {
  const questions = type === 'morning' ? (tag ? MORNING_QUESTIONS[tag] : MORNING_QUESTIONS['Présence']) : EVENING_QUESTIONS;
  const [qIdx, setQIdx] = useState(0);
  const question = questions[qIdx % questions.length];
  const isMorning = type === 'morning';
  return (
    <div className={`${isMorning ? 'bg-gradient-to-br from-lavender/20 to-violet-deep/10 border-lavender/10' : 'bg-gradient-to-br from-indigo-500/10 to-violet-deep/10 border-indigo-400/10'} rounded-3xl p-6 border relative overflow-hidden`}>
      <div className="absolute top-0 right-0 p-4 pointer-events-none opacity-[0.06]"><PenLine size={80} /></div>
      <div className="flex items-center justify-between mb-2">
        <p className={`text-xs font-medium ${isMorning ? 'text-lavender' : 'text-indigo-300/80'} uppercase tracking-widest`}>
          {isMorning ? '🌅 Question matinale' : '🌙 Question du soir'}
        </p>
        {questions.length > 1 && (
          <div className="flex gap-1">
            <button onClick={() => setQIdx(i => (i - 1 + questions.length) % questions.length)} className="p-1 text-muted/50 hover:text-muted"><ChevronLeft size={14} /></button>
            <button onClick={() => setQIdx(i => (i + 1) % questions.length)} className="p-1 text-muted/50 hover:text-muted"><ChevronRight size={14} /></button>
          </div>
        )}
      </div>
      <h3 className="text-xl font-serif text-white mb-5 leading-relaxed">{question}</h3>
      <button onClick={() => onWrite(question)}
        className={`px-5 py-2 rounded-full text-sm font-medium transition-colors ${isMorning ? 'bg-lavender text-midnight hover:bg-white' : 'bg-indigo-400/20 border border-indigo-400/30 text-indigo-200 hover:bg-indigo-400/30'}`}>
        Commencer à écrire
      </button>
    </div>
  );
}

// ─── Toast de confirmation ───────────────────────────────────────────────────
function SavedToast({ onDone }: { onDone: () => void }) {
  React.useEffect(() => { const t = setTimeout(onDone, 2500); return () => clearTimeout(t); }, [onDone]);
  return (
    <motion.div
      initial={{ opacity: 0, y: 40, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.95 }}
      transition={{ type: 'spring', damping: 25, stiffness: 300 }}
      className="fixed bottom-28 left-4 right-4 z-[90] flex justify-center pointer-events-none"
    >
      <div className="bg-charcoal border border-lavender/30 rounded-2xl px-6 py-4 shadow-glow-strong flex items-center gap-3">
        <span className="text-xl">✦</span>
        <p className="text-offwhite text-sm font-medium">Bravo, ton écriture est sauvegardée</p>
      </div>
    </motion.div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────
export function Journal() {
  const { state, dispatch } = useApp();
  const { dailySession, journalEntries } = state;
  const tag = dailySession.tag;
  const [activeTab, setActiveTab] = useState<'journal' | 'mantras'>('journal');
  const [writingFor, setWritingFor] = useState<{ question: string; type: 'morning' | 'evening' } | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);
  const [showSaved, setShowSaved] = useState(false);
  const [showAddMantra, setShowAddMantra] = useState(false);

  const handleSave = (text: string, type: 'morning' | 'evening', question: string) => {
    dispatch({ type: 'ADD_JOURNAL_ENTRY', payload: { id: `j-${Date.now()}`, date: new Date().toISOString(), text, type, tag: tag || undefined, question } });
    setShowSaved(true);
  };

  return (
    <div className="flex flex-col h-full pt-0">
      {/* Header */}
      <div className="px-6 pb-6 flex-shrink-0">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-3xl font-serif text-white">Journal</h1>
          {activeTab === 'mantras' && (
            <button onClick={() => setShowAddMantra(true)}
              className="w-10 h-10 rounded-full bg-charcoal border border-white/10 flex items-center justify-center text-offwhite hover:bg-lavender/20 hover:border-lavender/30 transition-colors">
              <Plus size={20} />
            </button>
          )}
        </div>
        {/* Tabs */}
        <div className="flex gap-3">
          {(['journal', 'mantras'] as const).map(t => (
            <button key={t} onClick={() => setActiveTab(t)}
              className={`px-5 py-2 rounded-full text-sm font-medium transition-colors border ${activeTab === t ? 'bg-lavender/10 border-lavender/60 text-lavender' : 'bg-charcoal border-white/10 text-muted hover:border-lavender/20'}`}>
              {t === 'journal' ? 'Journal' : 'Mantras'}
            </button>
          ))}
        </div>
      </div>

      {/* Contenu scrollable */}
      <div className="flex-1 overflow-y-auto px-6 pb-24">
        {activeTab === 'journal' ? (
          <>
            <div className="space-y-4 mb-8">
              <QuestionCard type="morning" tag={tag} onWrite={q => setWritingFor({ question: q, type: 'morning' })} />
              <QuestionCard type="evening" tag={null} onWrite={q => setWritingFor({ question: q, type: 'evening' })} />
            </div>

            {journalEntries.length > 0 ? (
              <div>
                <h4 className="text-xs font-medium text-muted mb-4 uppercase tracking-wider">Récemment</h4>
                <div className="space-y-4">
                  {journalEntries.slice(0, 10).map(entry => (
                    <div key={entry.id} onClick={() => setSelectedEntry(entry)}
                      className="bg-charcoal/40 border border-white/5 rounded-2xl p-5 cursor-pointer hover:border-lavender/20 transition-all">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-xs text-lavender/80 font-medium">{formatDate(entry.date)}</span>
                        <div className={`w-2 h-2 rounded-full ${entry.type === 'morning' ? 'bg-lavender/50' : 'bg-indigo-400/50'}`} />
                      </div>
                      <p className="text-sm text-muted line-clamp-2 leading-relaxed">{entry.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-4xl mb-4">📖</p>
                <p className="text-muted text-sm">Vos entrées de journal apparaîtront ici</p>
              </div>
            )}
          </>
        ) : (
          <MantraSection showAdd={showAddMantra} onCloseAdd={() => setShowAddMantra(false)} />
        )}
      </div>

      {/* Page d'écriture + modal de lecture + toast */}
      <AnimatePresence>
        {writingFor && (
          <WritingPage
            key="writing"
            question={writingFor.question}
            type={writingFor.type}
            onSave={text => handleSave(text, writingFor.type, writingFor.question)}
            onClose={() => setWritingFor(null)}
          />
        )}
        {selectedEntry && (
          <ReadEntryModal key="read" entry={selectedEntry} onClose={() => setSelectedEntry(null)} />
        )}
        {showSaved && (
          <SavedToast key="toast" onDone={() => setShowSaved(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
