import type { BallState, Vector2, Vector3 } from '../types/physics';
import { g, BALL_RADIUS as R, MU_SLIDE, MU_ROLL, MU_SPIN, MIN_VELOCITY, MIN_ANGULAR_VELOCITY } from './constants';
import { mag, normalize, scale, zero2, zero3 } from './vector';

/**
 * Compute surface velocity: u = v + R * (ẑ × ω)
 * where ẑ × ω gives the tangential velocity from angular velocity at the contact point.
 * ẑ × (ωx, ωy, ωz) = (-ωy, ωx, 0) in 2D projection
 */
export function surfaceVelocity(vel: Vector2, angVel: Vector3): Vector2 {
  return {
    x: vel.x - R * angVel.y,
    y: vel.y + R * angVel.x,
  };
}

/**
 * Compute time until a sliding ball transitions to rolling.
 * Transition when |u| = 0 where u is surface velocity.
 * Approximate: Δt = 2|u₀| / (7·μs·g)
 */
export function slidingToRollingTime(vel: Vector2, angVel: Vector3): number {
  const u = surfaceVelocity(vel, angVel);
  const uMag = mag(u);
  if (uMag < 1e-10) return 0;
  return (2 * uMag) / (7 * MU_SLIDE * g);
}

/**
 * Compute time until a rolling ball transitions to stationary (or spinning).
 * Rolling deceleration: a = μr·g
 * Δt = |v| / (μr·g)
 */
export function rollingToStationaryTime(vel: Vector2): number {
  const speed = mag(vel);
  if (speed < MIN_VELOCITY) return 0;
  return speed / (MU_ROLL * g);
}

/**
 * Compute time until a spinning ball transitions to stationary.
 * ωz decays: Δt = 2R·|ωz| / (5·μsp·g)
 */
export function spinningToStationaryTime(angVelZ: number): number {
  if (Math.abs(angVelZ) < MIN_ANGULAR_VELOCITY) return 0;
  return (2 * R * Math.abs(angVelZ)) / (5 * MU_SPIN * g);
}

/**
 * Evolve a stationary ball (no change).
 */
export function evolveStationary(ball: BallState, _dt: number): BallState {
  return { ...ball };
}

/**
 * Evolve a spinning ball (only ωz decays).
 */
export function evolveSpinning(ball: BallState, dt: number): BallState {
  const wz = ball.angVel.z;
  const decay = (5 * MU_SPIN * g) / (2 * R);
  const sign = Math.sign(wz);
  let newWz = wz - sign * decay * dt;

  // Check if crossed zero
  if (sign !== 0 && Math.sign(newWz) !== sign) {
    newWz = 0;
  }

  const motionState = Math.abs(newWz) < MIN_ANGULAR_VELOCITY ? 'stationary' as const : 'spinning' as const;

  return {
    ...ball,
    angVel: { x: 0, y: 0, z: motionState === 'stationary' ? 0 : newWz },
    motionState,
  };
}

/**
 * Evolve a rolling ball analytically.
 * Deceleration = μr·g in direction opposite to velocity.
 * Angular velocity synchronized: ω = v/R around perpendicular axis.
 */
export function evolveRolling(ball: BallState, dt: number): BallState {
  const speed = mag(ball.vel);
  if (speed < MIN_VELOCITY) {
    const hasSpinZ = Math.abs(ball.angVel.z) > MIN_ANGULAR_VELOCITY;
    return {
      ...ball,
      vel: zero2,
      angVel: hasSpinZ ? { x: 0, y: 0, z: ball.angVel.z } : zero3,
      motionState: hasSpinZ ? 'spinning' : 'stationary',
    };
  }

  const decel = MU_ROLL * g;
  const dir = normalize(ball.vel);
  const newSpeed = Math.max(0, speed - decel * dt);

  const newVel = scale(dir, newSpeed);
  const newPos = {
    x: ball.pos.x + dir.x * (speed * dt - 0.5 * decel * dt * dt),
    y: ball.pos.y + dir.y * (speed * dt - 0.5 * decel * dt * dt),
  };

  // Correct position if ball decelerated to zero mid-interval
  const stopTime = speed / decel;
  const actualDt = Math.min(dt, stopTime);
  const correctedPos = {
    x: ball.pos.x + dir.x * (speed * actualDt - 0.5 * decel * actualDt * actualDt),
    y: ball.pos.y + dir.y * (speed * actualDt - 0.5 * decel * actualDt * actualDt),
  };

  // Rolling: angular velocity synced with linear velocity
  // ω_x = vy/R, ω_y = -vx/R (rolling contact constraint)
  const rollingAngVel: Vector3 = {
    x: newVel.y / R,
    y: -newVel.x / R,
    z: ball.angVel.z,
  };

  // Decay sidespin independently
  const spinDecay = (5 * MU_SPIN * g) / (2 * R);
  const wzSign = Math.sign(ball.angVel.z);
  let newWz = ball.angVel.z - wzSign * spinDecay * dt;
  if (wzSign !== 0 && Math.sign(newWz) !== wzSign) newWz = 0;
  rollingAngVel.z = newWz;

  const stopped = newSpeed < MIN_VELOCITY;
  const hasSpinZ = Math.abs(newWz) > MIN_ANGULAR_VELOCITY;

  return {
    ...ball,
    pos: stopped ? correctedPos : newPos,
    vel: stopped ? zero2 : newVel,
    angVel: stopped ? (hasSpinZ ? { x: 0, y: 0, z: newWz } : zero3) : rollingAngVel,
    motionState: stopped ? (hasSpinZ ? 'spinning' : 'stationary') : 'rolling',
  };
}

/**
 * Evolve a sliding ball using quasi-analytical approach.
 * Subdivides into small intervals where friction direction is approximately constant.
 */
export function evolveSliding(ball: BallState, dt: number): BallState {
  const SUB_STEP = 0.005; // 5ms sub-intervals
  let current = { ...ball, pos: { ...ball.pos }, vel: { ...ball.vel }, angVel: { ...ball.angVel } };
  let remaining = dt;

  while (remaining > 1e-10) {
    const step = Math.min(remaining, SUB_STEP);
    const u = surfaceVelocity(current.vel, current.angVel);
    const uMag = mag(u);

    // Check transition to rolling
    if (uMag < 1e-8) {
      const speed = mag(current.vel);
      if (speed < MIN_VELOCITY) {
        const hasSpinZ = Math.abs(current.angVel.z) > MIN_ANGULAR_VELOCITY;
        return {
          ...current,
          vel: zero2,
          angVel: hasSpinZ ? { x: 0, y: 0, z: current.angVel.z } : zero3,
          motionState: hasSpinZ ? 'spinning' : 'stationary',
        };
      }
      return {
        ...current,
        angVel: {
          x: current.vel.y / R,
          y: -current.vel.x / R,
          z: current.angVel.z,
        },
        motionState: 'rolling',
      };
    }

    // Check if transition happens within this sub-step
    const transTime = slidingToRollingTime(current.vel, current.angVel);
    const actualStep = Math.min(step, transTime);

    // Friction direction (constant for this sub-step)
    const uDir = normalize(u);

    // Linear velocity: v(t) = v₀ - μs·g·(u/|u|)·t
    const slidingDecel = MU_SLIDE * g;
    const newVel: Vector2 = {
      x: current.vel.x - uDir.x * slidingDecel * actualStep,
      y: current.vel.y - uDir.y * slidingDecel * actualStep,
    };

    // Position: p(t) = p₀ + v₀·t - 0.5·μs·g·(u/|u|)·t²
    const newPos: Vector2 = {
      x: current.pos.x + current.vel.x * actualStep - 0.5 * uDir.x * slidingDecel * actualStep * actualStep,
      y: current.pos.y + current.vel.y * actualStep - 0.5 * uDir.y * slidingDecel * actualStep * actualStep,
    };

    // Angular velocity: ω(t) = ω₀ + (5μs·g)/(2R)·(u/|u|)·t
    // The surface velocity decreases, so angular velocity adjusts to reduce slip
    const angAccel = (5 * MU_SLIDE * g) / (2 * R);
    const newAngVel: Vector3 = {
      x: current.angVel.x + uDir.y * angAccel * actualStep,
      y: current.angVel.y - uDir.x * angAccel * actualStep,
      z: current.angVel.z, // sidespin unchanged by sliding friction (decays separately)
    };

    // Decay sidespin independently
    const spinDecay = (5 * MU_SPIN * g) / (2 * R);
    const wzSign = Math.sign(current.angVel.z);
    let newWz = current.angVel.z - wzSign * spinDecay * actualStep;
    if (wzSign !== 0 && Math.sign(newWz) !== wzSign) newWz = 0;
    newAngVel.z = newWz;

    current.pos = newPos;
    current.vel = newVel;
    current.angVel = newAngVel;
    remaining -= actualStep;

    // If we hit the transition, switch to rolling
    if (actualStep >= transTime - 1e-10 && transTime < step) {
      const speed = mag(current.vel);
      if (speed < MIN_VELOCITY) {
        const hasSpinZ = Math.abs(newWz) > MIN_ANGULAR_VELOCITY;
        current.vel = zero2;
        current.angVel = hasSpinZ ? { x: 0, y: 0, z: newWz } : zero3;
        current.motionState = hasSpinZ ? 'spinning' : 'stationary';
      } else {
        current.angVel = {
          x: current.vel.y / R,
          y: -current.vel.x / R,
          z: newWz,
        };
        current.motionState = 'rolling';
      }
      // Continue evolving as rolling for the remainder
      if (remaining > 1e-10) {
        return evolveBall(current, remaining);
      }
      return current;
    }
  }

  return current;
}

/**
 * Evolve any ball by dt, dispatching to the appropriate motion handler.
 */
export function evolveBall(ball: BallState, dt: number): BallState {
  if (dt <= 0 || ball.pocketed) return { ...ball };

  switch (ball.motionState) {
    case 'stationary': return evolveStationary(ball, dt);
    case 'spinning': return evolveSpinning(ball, dt);
    case 'rolling': return evolveRolling(ball, dt);
    case 'sliding': return evolveSliding(ball, dt);
    default: return { ...ball };
  }
}

/**
 * Get time until next state transition for a ball.
 */
export function transitionTime(ball: BallState): number {
  switch (ball.motionState) {
    case 'stationary': return Infinity;
    case 'spinning': return spinningToStationaryTime(ball.angVel.z);
    case 'rolling': return rollingToStationaryTime(ball.vel);
    case 'sliding': return slidingToRollingTime(ball.vel, ball.angVel);
    default: return Infinity;
  }
}
