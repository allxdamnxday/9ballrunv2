import { create } from 'zustand';
import type { BallState, Vector2 } from '../types/physics';
import { BALL_RADIUS, TABLE_WIDTH, TABLE_HEIGHT } from '../physics/constants';

interface TableStore {
  balls: BallState[];

  addBall: (id: number, pos: Vector2) => void;
  removeBall: (id: number) => void;
  setBallPosition: (id: number, pos: Vector2) => void;
  setBalls: (balls: BallState[]) => void;
  clearTable: () => void;
  randomRack: () => void;
}

function makeBall(id: number, pos: Vector2): BallState {
  return {
    id,
    pos,
    vel: { x: 0, y: 0 },
    angVel: { x: 0, y: 0, z: 0 },
    motionState: 'stationary',
    pocketed: false,
  };
}

function generate9BallRack(): BallState[] {
  const cx = TABLE_WIDTH * 0.75;
  const cy = TABLE_HEIGHT / 2;
  const d = BALL_RADIUS * 2 + 0.001;
  const rowH = d * Math.sin(Math.PI / 3);

  // 9-ball diamond rack:
  //     1
  //    2 3
  //   4 9 5
  //    6 7
  //     8
  const rackOrder = [1, 2, 3, 4, 9, 5, 6, 7, 8];
  const positions: Vector2[] = [
    { x: cx, y: cy },                           // row 0: 1 ball
    { x: cx + rowH, y: cy - d / 2 },            // row 1
    { x: cx + rowH, y: cy + d / 2 },
    { x: cx + 2 * rowH, y: cy - d },            // row 2
    { x: cx + 2 * rowH, y: cy },                // 9-ball in center
    { x: cx + 2 * rowH, y: cy + d },
    { x: cx + 3 * rowH, y: cy - d / 2 },       // row 3
    { x: cx + 3 * rowH, y: cy + d / 2 },
    { x: cx + 4 * rowH, y: cy },                // row 4
  ];

  const balls: BallState[] = [
    makeBall(0, { x: TABLE_WIDTH * 0.25, y: cy }),
  ];

  for (let i = 0; i < rackOrder.length; i++) {
    balls.push(makeBall(rackOrder[i], positions[i]));
  }

  return balls;
}

export const useTableStore = create<TableStore>((set) => ({
  balls: [],

  addBall: (id, pos) =>
    set((state) => {
      if (state.balls.find(b => b.id === id)) return state;
      return { balls: [...state.balls, makeBall(id, pos)] };
    }),

  removeBall: (id) =>
    set((state) => ({
      balls: state.balls.filter(b => b.id !== id),
    })),

  setBallPosition: (id, pos) =>
    set((state) => ({
      balls: state.balls.map(b =>
        b.id === id ? { ...b, pos } : b,
      ),
    })),

  setBalls: (balls) => set({ balls }),

  clearTable: () => set({ balls: [] }),

  randomRack: () => set({ balls: generate9BallRack() }),
}));
