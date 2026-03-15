import type { Vector2 } from './physics';

export type AppMode = 'place' | 'sequence' | 'plan' | 'animate';

export interface ShotPlan {
  targetBall: number;
  targetPocket: number;
  tipOffset: Vector2;
  power: number;
  aimAngle: number;
}
