import { create } from 'zustand';
import type { SimState, Vector2 } from '../types/physics';

interface SimulationStore {
  snapshots: SimState[] | null;
  previewSnapshots: SimState[] | null;
  ghostBallPos: Vector2 | null;
  aimDirection: Vector2 | null;

  setSnapshots: (snapshots: SimState[] | null) => void;
  setPreviewSnapshots: (snapshots: SimState[] | null) => void;
  setGhostBallPos: (pos: Vector2 | null) => void;
  setAimDirection: (dir: Vector2 | null) => void;
  clear: () => void;
}

export const useSimulationStore = create<SimulationStore>((set) => ({
  snapshots: null,
  previewSnapshots: null,
  ghostBallPos: null,
  aimDirection: null,

  setSnapshots: (snapshots) => set({ snapshots }),
  setPreviewSnapshots: (snapshots) => set({ previewSnapshots: snapshots }),
  setGhostBallPos: (pos) => set({ ghostBallPos: pos }),
  setAimDirection: (dir) => set({ aimDirection: dir }),

  clear: () =>
    set({
      snapshots: null,
      previewSnapshots: null,
      ghostBallPos: null,
      aimDirection: null,
    }),
}));
