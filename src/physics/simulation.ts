import type { SimState, BallState } from '../types/physics';
import { MAX_SIM_TIME, MAX_EVENTS, MIN_VELOCITY, MIN_ANGULAR_VELOCITY } from './constants';
import { evolveBall } from './equations';
import { findNextEvent } from './events';
import { resolveEvent } from './collisions';
import { mag } from './vector';

function cloneState(state: SimState): SimState {
  return {
    time: state.time,
    events: [...state.events],
    balls: state.balls.map(b => ({
      ...b,
      pos: { ...b.pos },
      vel: { ...b.vel },
      angVel: { ...b.angVel },
    })),
  };
}

function allStationary(balls: BallState[]): boolean {
  return balls.every(b =>
    b.pocketed ||
    (b.motionState === 'stationary') ||
    (b.motionState === 'spinning' && Math.abs(b.angVel.z) < MIN_ANGULAR_VELOCITY) ||
    (mag(b.vel) < MIN_VELOCITY && Math.abs(b.angVel.z) < MIN_ANGULAR_VELOCITY)
  );
}

/**
 * Snap near-stationary balls to fully stationary to prevent infinite micro-events.
 */
function snapStationary(balls: BallState[]): void {
  for (const ball of balls) {
    if (ball.pocketed) continue;
    if (mag(ball.vel) < MIN_VELOCITY && ball.motionState !== 'spinning') {
      ball.vel = { x: 0, y: 0 };
      if (Math.abs(ball.angVel.z) < MIN_ANGULAR_VELOCITY) {
        ball.angVel = { x: 0, y: 0, z: 0 };
        ball.motionState = 'stationary';
      } else {
        ball.angVel = { x: 0, y: 0, z: ball.angVel.z };
        ball.motionState = 'spinning';
      }
    }
  }
}

/**
 * Run the event-based simulation from an initial state.
 *
 * Returns an array of snapshots (state at each event boundary).
 * Use getStateAtTime() to interpolate for animation.
 */
export function simulateShot(initialState: SimState): SimState[] {
  const snapshots: SimState[] = [cloneState(initialState)];
  const state = cloneState(initialState);

  let eventCount = 0;

  while (state.time < MAX_SIM_TIME && eventCount < MAX_EVENTS) {
    if (allStationary(state.balls)) break;

    const event = findNextEvent(state);
    if (!event) break;

    const dt = event.time - state.time;
    if (dt < 0) break;
    if (dt > MAX_SIM_TIME) break;

    // Evolve all active balls to event time
    for (let i = 0; i < state.balls.length; i++) {
      const ball = state.balls[i];
      if (!ball.pocketed && ball.motionState !== 'stationary') {
        state.balls[i] = evolveBall(ball, dt);
      }
    }
    state.time = event.time;

    // Resolve the event
    resolveEvent(state, event);

    // Snap near-stationary balls
    snapStationary(state.balls);

    // Store snapshot
    state.events.push(event);
    snapshots.push(cloneState(state));

    eventCount++;
  }

  // Final snapshot: evolve any remaining motion to stationary
  for (const ball of state.balls) {
    if (!ball.pocketed && ball.motionState !== 'stationary') {
      ball.vel = { x: 0, y: 0 };
      ball.angVel = { x: 0, y: 0, z: 0 };
      ball.motionState = 'stationary';
    }
  }
  snapshots.push(cloneState(state));

  return snapshots;
}

/**
 * Get the total duration of a simulation.
 */
export function getSimDuration(snapshots: SimState[]): number {
  if (snapshots.length === 0) return 0;
  return snapshots[snapshots.length - 1].time - snapshots[0].time;
}
