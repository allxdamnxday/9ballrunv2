import type { BallState, Vector2, Vector3 } from '../types/physics';
import { BALL_RADIUS as R } from './constants';
import { normalize, scale } from './vector';

/**
 * Apply a cue strike to the cue ball.
 *
 * Returns a new BallState with initial velocity and angular velocity set.
 */
export function applyCueStrike(
  cueBall: BallState,
  aimDirection: Vector2,
  power: number,
  tipOffset: Vector2,
): BallState {
  const dir = normalize(aimDirection);
  // Power → speed: 0..1 → 0.5..5.0 m/s
  const speed = 0.5 + power * 4.5;

  const vel = scale(dir, speed);

  // Angular velocity from tip offset
  // Follow/draw: rotation around axis perpendicular to aim direction
  // If aiming in direction (dx, dy), the perpendicular axis is (-dy, dx, 0)
  // Backspin/topspin angVel component: around that perpendicular axis
  const followFactor = tipOffset.y * speed / R * 1.5;
  const angVel: Vector3 = {
    // Roll axis perpendicular to travel direction
    // For travel in (dx, dy): rolling angVel = (dy, -dx, 0) * speed/R
    // Follow adds to this, draw subtracts
    x: dir.y * followFactor,
    y: -dir.x * followFactor,
    z: tipOffset.x * speed / R * 0.8,
  };

  return {
    ...cueBall,
    vel,
    angVel,
    motionState: 'sliding',
    pocketed: false,
  };
}
