import type { BallState, SimState, SimEvent } from '../types/physics';
import { BALL_RADIUS as R, TABLE_WIDTH, TABLE_HEIGHT, EVENT_EPSILON } from './constants';
import { transitionTime } from './equations';
import { sub, dot } from './vector';
import { pockets } from '../lib/tableGeometry';

/**
 * Solve quadratic at² + bt + c = 0, returning smallest positive root or Infinity.
 */
function smallestPositiveRoot(a: number, b: number, c: number): number {
  if (Math.abs(a) < 1e-12) {
    // Linear: bt + c = 0
    if (Math.abs(b) < 1e-12) return Infinity;
    const t = -c / b;
    return t > EVENT_EPSILON ? t : Infinity;
  }
  const disc = b * b - 4 * a * c;
  if (disc < 0) return Infinity;
  const sqrtDisc = Math.sqrt(disc);
  const t1 = (-b - sqrtDisc) / (2 * a);
  const t2 = (-b + sqrtDisc) / (2 * a);
  let result = Infinity;
  if (t1 > EVENT_EPSILON) result = t1;
  if (t2 > EVENT_EPSILON && t2 < result) result = t2;
  return result;
}

/**
 * Find time of collision between two balls.
 * Solve |p1(t) - p2(t)|² = (2R)²
 * Using linear approximation: p(t) = p₀ + v·t
 * This gives: a·t² + b·t + c = 0
 */
function ballBallCollisionTime(b1: BallState, b2: BallState): number {
  if (b1.pocketed || b2.pocketed) return Infinity;
  if ((b1.motionState === 'stationary' || b1.motionState === 'spinning') &&
      (b2.motionState === 'stationary' || b2.motionState === 'spinning')) {
    return Infinity;
  }

  const dp = sub(b1.pos, b2.pos);
  const dv = sub(b1.vel, b2.vel);

  const a = dot(dv, dv);
  const b = 2 * dot(dp, dv);
  const c = dot(dp, dp) - (2 * R) * (2 * R);

  // If balls are already overlapping (within tolerance), skip
  if (c < -R * R * 0.01) return Infinity;

  return smallestPositiveRoot(a, b, c);
}

/**
 * Find time of collision between a ball and the nearest cushion.
 * Four cushions: left (x=R), right (x=W-R), bottom (y=R), top (y=H-R).
 */
function ballCushionCollisionTime(ball: BallState): { time: number; cushionId: number } {
  if (ball.pocketed || ball.motionState === 'stationary' || ball.motionState === 'spinning') {
    return { time: Infinity, cushionId: -1 };
  }

  let minTime = Infinity;
  let minCushion = -1;

  // For rolling/sliding: approximate as linear motion p(t) = p₀ + v·t
  // Left cushion: x = R → t = (R - p₀.x) / v.x
  if (ball.vel.x < -1e-10) {
    const t = (R - ball.pos.x) / ball.vel.x;
    if (t > EVENT_EPSILON && t < minTime) { minTime = t; minCushion = 0; }
  }
  // Right cushion: x = W - R → t = (W - R - p₀.x) / v.x
  if (ball.vel.x > 1e-10) {
    const t = (TABLE_WIDTH - R - ball.pos.x) / ball.vel.x;
    if (t > EVENT_EPSILON && t < minTime) { minTime = t; minCushion = 1; }
  }
  // Bottom cushion: y = R → t = (R - p₀.y) / v.y
  if (ball.vel.y < -1e-10) {
    const t = (R - ball.pos.y) / ball.vel.y;
    if (t > EVENT_EPSILON && t < minTime) { minTime = t; minCushion = 2; }
  }
  // Top cushion: y = H - R → t = (H - R - p₀.y) / v.y
  if (ball.vel.y > 1e-10) {
    const t = (TABLE_HEIGHT - R - ball.pos.y) / ball.vel.y;
    if (t > EVENT_EPSILON && t < minTime) { minTime = t; minCushion = 3; }
  }

  return { time: minTime, cushionId: minCushion };
}

/**
 * Find time of ball entering a pocket.
 * Solve |p(t) - pocket_center|² = pocket_radius²
 */
function ballPocketTime(ball: BallState): { time: number; pocketId: number } {
  if (ball.pocketed || ball.motionState === 'stationary' || ball.motionState === 'spinning') {
    return { time: Infinity, pocketId: -1 };
  }

  let minTime = Infinity;
  let minPocket = -1;

  for (const pocket of pockets) {
    const dp = sub(ball.pos, pocket.pos);
    const dv = ball.vel;

    const a = dot(dv, dv);
    const b = 2 * dot(dp, dv);
    const c = dot(dp, dp) - pocket.radius * pocket.radius;

    // If already inside pocket
    if (c <= 0) {
      minTime = 0;
      minPocket = pocket.id;
      break;
    }

    const t = smallestPositiveRoot(a, b, c);
    if (t < minTime) {
      minTime = t;
      minPocket = pocket.id;
    }
  }

  return { time: minTime, pocketId: minPocket };
}

/**
 * Find the next event across all balls.
 * Returns the earliest event, or null if all balls are at rest.
 */
export function findNextEvent(state: SimState): SimEvent | null {
  let best: SimEvent | null = null;
  let bestTime = Infinity;

  const activeBalls = state.balls.filter(b => !b.pocketed);

  // State transitions
  for (const ball of activeBalls) {
    const tt = transitionTime(ball);
    if (tt < bestTime && tt < Infinity) {
      bestTime = tt;
      const fromState = ball.motionState;
      let eventType: SimEvent['type'];
      if (fromState === 'sliding') eventType = 'sliding-rolling';
      else if (fromState === 'rolling') eventType = 'rolling-stationary';
      else if (fromState === 'spinning') eventType = 'spinning-stationary';
      else continue;

      best = {
        type: eventType,
        time: state.time + tt,
        ballIds: [ball.id],
      };
    }
  }

  // Ball-ball collisions
  for (let i = 0; i < activeBalls.length; i++) {
    for (let j = i + 1; j < activeBalls.length; j++) {
      const t = ballBallCollisionTime(activeBalls[i], activeBalls[j]);
      if (t < bestTime) {
        bestTime = t;
        best = {
          type: 'ball-ball',
          time: state.time + t,
          ballIds: [activeBalls[i].id, activeBalls[j].id],
        };
      }
    }
  }

  // Ball-cushion collisions (lower priority than ball-ball at same time)
  for (const ball of activeBalls) {
    const { time: t, cushionId } = ballCushionCollisionTime(ball);
    if (t < bestTime - EVENT_EPSILON) {
      bestTime = t;
      best = {
        type: 'ball-cushion',
        time: state.time + t,
        ballIds: [ball.id],
        data: { cushionId },
      };
    }
  }

  // Ball-pocket (highest priority at same time)
  for (const ball of activeBalls) {
    const { time: t, pocketId } = ballPocketTime(ball);
    if (t < bestTime - EVENT_EPSILON) {
      bestTime = t;
      best = {
        type: 'ball-pocket',
        time: state.time + t,
        ballIds: [ball.id],
        data: { pocketId },
      };
    }
  }

  return best;
}
