import { create } from 'zustand';
import type { AppMode, ShotPlan } from '../types/app';

interface AppStore {
  mode: AppMode;
  selectedBall: number | null;
  runOrder: number[];
  shotPlans: ShotPlan[];
  activeShotIndex: number;

  // Animation state
  isPlaying: boolean;
  playbackSpeed: number;
  animationTime: number;

  // Actions
  setMode: (mode: AppMode) => void;
  selectBall: (id: number | null) => void;

  // Sequence
  addToSequence: (ballId: number) => void;
  removeFromSequence: (ballId: number) => void;
  clearSequence: () => void;
  autoSequence: () => void;

  // Shot planning
  setShotPlans: (plans: ShotPlan[]) => void;
  updateShotPlan: (index: number, plan: Partial<ShotPlan>) => void;
  setActiveShotIndex: (index: number) => void;

  // Animation
  setPlaying: (playing: boolean) => void;
  setPlaybackSpeed: (speed: number) => void;
  setAnimationTime: (time: number) => void;
}

export const useAppStore = create<AppStore>((set) => ({
  mode: 'place',
  selectedBall: null,
  runOrder: [],
  shotPlans: [],
  activeShotIndex: 0,
  isPlaying: false,
  playbackSpeed: 1,
  animationTime: 0,

  setMode: (mode) => set({ mode }),
  selectBall: (id) => set({ selectedBall: id }),

  addToSequence: (ballId) =>
    set((state) => {
      if (state.runOrder.includes(ballId)) return state;
      return { runOrder: [...state.runOrder, ballId] };
    }),

  removeFromSequence: (ballId) =>
    set((state) => ({
      runOrder: state.runOrder.filter(id => id !== ballId),
    })),

  clearSequence: () => set({ runOrder: [], shotPlans: [] }),

  autoSequence: () =>
    set(() => ({
      runOrder: [1, 2, 3, 4, 5, 6, 7, 8, 9],
    })),

  setShotPlans: (plans) => set({ shotPlans: plans }),

  updateShotPlan: (index, plan) =>
    set((state) => {
      const plans = [...state.shotPlans];
      if (plans[index]) {
        plans[index] = { ...plans[index], ...plan };
      }
      return { shotPlans: plans };
    }),

  setActiveShotIndex: (index) => set({ activeShotIndex: index }),

  setPlaying: (playing) => set({ isPlaying: playing }),
  setPlaybackSpeed: (speed) => set({ playbackSpeed: speed }),
  setAnimationTime: (time) => set({ animationTime: time }),
}));
