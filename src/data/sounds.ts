// ─── Catalogue des sons ────────────────────────────────────────────────────────
// tag: 'réveil'  → sonneries de réveil (WakeUp)
// tag: 'routine' → musiques de fond pour les exercices (Routines)

export type SoundTag = 'réveil' | 'routine';

export interface Sound {
  label: string;
  file: string;     // nom du fichier dans /sounds/
  tag: SoundTag;
}

export const ALL_SOUNDS: Sound[] = [
  // ── Réveil ────────────────────────────────────────────────────────────────
  { label: 'Douceur Matinale',  file: 'douceur-matinale.mp3',  tag: 'réveil'  },
  { label: 'Bol Tibétain',      file: 'bol-tibetain.mp3',       tag: 'réveil'  },
  { label: 'Carillon',          file: 'carillon.mp3',           tag: 'réveil'  },
  { label: 'Rivière Calme',     file: 'riviere-calme.mp3',      tag: 'réveil'  },
  { label: 'Zen',               file: 'zen.mp3',                tag: 'réveil'  },
  { label: 'Souffle',           file: 'souffle.mp3',            tag: 'réveil'  },
  { label: 'Sons Naturels',     file: 'sons-naturels.mp3',      tag: 'réveil'  },

  // ── Routines ──────────────────────────────────────────────────────────────
  { label: 'Sons Binauraux',    file: 'son-bineural.mp3',       tag: 'routine' },
  { label: 'Douce',             file: 'douce.mp3',              tag: 'routine' },
  { label: 'Sons Binauraux 2',  file: 'son-bineural2.mp3',      tag: 'routine' },
  { label: 'Ancrage',           file: 'ancrage.mp3',            tag: 'routine' },
  { label: 'Enracinement',      file: 'enracinement.mp3',       tag: 'routine' },
  { label: 'Rivière Calme',     file: 'riviere-calme.mp3',      tag: 'routine' },
  { label: 'Dynamique',         file: 'dynamique.mp3',          tag: 'routine'  },
];

// Helpers
export const ROUTINE_SOUNDS = ALL_SOUNDS.filter(s => s.tag === 'routine');
export const WAKEUP_SOUNDS  = ALL_SOUNDS.filter(s => s.tag === 'réveil');

// Chemin complet
export const soundPath = (file: string) => `/sounds/${file}`;
