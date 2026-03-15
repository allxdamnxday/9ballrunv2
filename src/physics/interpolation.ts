import type { BallState, SimState } from '../types/physics';
import { evolveBall } from './equations';

/**
 * Get the state of all balls at a specific time by finding the bracketing
 * snapshots and evolving from the earlier one using analytical equations.
 */
export function getStateAtTime(snapshots: SimState[], t: number): BallState[] {
  if (snapshots.length === 0) return [];
  if (snapshots.length === 1) return snapshots[0].balls.map(b => ({ ...b, pos: { ...b.pos }, vel: { ...b.vel }, angVel: { ...b.angVel } }));

  // Clamp to simulation range
  const tStart = snapshots[0].time;
  const tEnd = snapshots[snapshots.length - 1].time;
  const clamped = Math.max(tStart, Math.min(tEnd, t));

  // Find the snapshot just before time t
  let idx = 0;
  for (let i = snapshots.length - 1; i >= 0; i--) {
    if (snapshots[i].time <= clamped + 1e-10) {
      idx = i;
      break;
    }
  }

  const snapshot = snapshots[idx];
  const dt = clamped - snapshot.time;

  if (dt < 1e-10) {
    return snapshot.balls.map(b => ({
      ...b,
      pos: { ...b.pos },
      vel: { ...b.vel },
      angVel: { ...b.angVel },
    }));
  }

  // Evolve each ball from the snapshot by dt
  return snapshot.balls.map(ball => {
    if (ball.pocketed || ball.motionState === 'stationary') {
      return { ...ball, pos: { ...ball.pos }, vel: { ...ball.vel }, angVel: { ...ball.angVel } };
    }
    return evolveBall(ball, dt);
  });
}
