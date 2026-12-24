import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { emptyPicks, isFormation, LINES, setPick, type Formation, type Line, type Picks } from '../lib/lineup';

interface LineupState {
  formation: Formation;
  picks: Picks;
  setFormation: (f: Formation) => void;
  pick: (line: Line, index: number, id: string | null) => void;
  setPicks: (picks: Picks) => void;
  clear: () => void;
}

const readPicks = (v: unknown): Picks => {
  const out = emptyPicks();
  for (const line of LINES) {
    const list = (v as Partial<Picks> | undefined)?.[line];
    if (Array.isArray(list)) out[line] = list.map((id) => (typeof id === 'string' ? id : null));
  }
  return out;
};

/** Onze de légende, gardé sur l'appareil. Il ne modifie jamais la collection. */
export const useLineupStore = create<LineupState>()(
  persist(
    (set) => ({
      formation: '4-3-3',
      picks: emptyPicks(),
      setFormation: (formation) => set({ formation }),
      pick: (line, index, id) => set((s) => ({ picks: setPick(s.picks, line, index, id) })),
      setPicks: (picks) => set({ picks }),
      clear: () => set({ picks: emptyPicks() }),
    }),
    {
      name: 'paninibase-lineup-v1',
      partialize: (s) => ({ formation: s.formation, picks: s.picks }),
      merge: (saved, current) => {
        const s = (saved ?? {}) as { formation?: unknown; picks?: unknown };
        return { ...current, formation: isFormation(s.formation) ? s.formation : current.formation, picks: readPicks(s.picks) };
      },
    },
  ),
);
