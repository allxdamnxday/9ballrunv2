import type { SimState, SimEvent, Vector2 } from '../types/physics';
import { BALL_MASS, BALL_RADIUS as R, COR_BALL, COR_RAIL, MU_BALL, MU_RAIL } from './constants';
import { sub, dot, scale, add, normalize, mag } from './vector';

/**
 * Resolve a ball-ball collision with friction-based throw.
 * Modifies the SimState in place.
 */
export function resolveBallBall(state: SimState, event: SimEvent): void {
  const [id1, id2] = event.ballIds;
  const b1 = state.balls.find(b => b.id === id1)!;
  const b2 = state.balls.find(b => b.id === id2)!;

  // Normal direction: from b1 to b2
  const n = normalize(sub(b2.pos, b1.pos));
  const t: Vector2 = { x: -n.y, y: n.x }; // tangent

  // Relative velocity along normal
  const vRel = sub(b1.vel, b2.vel);
  const vRelN = dot(vRel, n);

  // Only resolve if balls are approaching
  if (vRelN <= 0) return;

  // Normal impulse (equal masses)
  const jN = -(1 + COR_BALL) * vRelN / (1 / BALL_MASS + 1 / BALL_MASS);

  // Apply normal impulse
  b1.vel = add(b1.vel, scale(n, jN / BALL_MASS));
  b2.vel = sub(b2.vel, scale(n, jN / BALL_MASS));

  // Tangential impulse (throw) - friction limited
  const vRelT = dot(vRel, t);
  // Include angular velocity contribution to relative surface velocity
  const surfRelT = vRelT + R * (b1.angVel.z + b2.angVel.z);

  if (Math.abs(surfRelT) > 1e-8) {
    const jTMax = MU_BALL * Math.abs(jN);
    const jT = -Math.sign(surfRelT) * Math.min(jTMax, Math.abs(surfRelT) * BALL_MASS / 2);

    b1.vel = add(b1.vel, scale(t, jT / BALL_MASS));
    b2.vel = sub(b2.vel, scale(t, jT / BALL_MASS));

    // Transfer some angular velocity via tangential impulse
    const angImpulse = (5 * jT) / (2 * BALL_MASS * R);
    b1.angVel = { ...b1.angVel, z: b1.angVel.z - angImpulse };
    b2.angVel = { ...b2.angVel, z: b2.angVel.z - angImpulse };
  }

  // Both balls enter sliding state after collision
  b1.motionState = 'sliding';
  b2.motionState = 'sliding';
}

/**
 * Resolve a ball-cushion collision (simplified Han 2005).
 */
export function resolveBallCushion(state: SimState, event: SimEvent): void {
  const ball = state.balls.find(b => b.id === event.ballIds[0])!;
  const cushionId = event.data?.cushionId ?? 0;

  // Cushion normals: 0=left(+x), 1=right(-x), 2=bottom(+y), 3=top(-y)
  let nx = 0, ny = 0;
  switch (cushionId) {
    case 0: nx = 1; break;  // left wall, normal points right
    case 1: nx = -1; break; // right wall, normal points left
    case 2: ny = 1; break;  // bottom wall, normal points up
    case 3: ny = -1; break; // top wall, normal points down
  }

  const n: Vector2 = { x: nx, y: ny };
  const t: Vector2 = { x: -ny, y: nx }; // tangent

  const vN = dot(ball.vel, n);
  const vT = dot(ball.vel, t);

  // Reflect normal component with COR
  const newVN = -COR_RAIL * vN;
  // Apply cushion friction to tangential component
  const newVT = vT * (1 - MU_RAIL * (1 + COR_RAIL) * Math.abs(vN / (Math.abs(vT) + 1e-10)));
  // Clamp so friction doesn't reverse tangential direction
  const clampedVT = Math.sign(vT) === Math.sign(newVT) ? newVT : 0;

  ball.vel = add(scale(n, newVN), scale(t, clampedVT));

  // Cushion contact affects angular velocity
  // Sidespin causes the ball to rebound at a different angle
  if (Math.abs(ball.angVel.z) > 0.01) {
    // Sidespin transfers to tangential velocity (simplified)
    const spinTransfer = R * ball.angVel.z * 0.3;
    if (cushionId <= 1) {
      // Left/right cushion: spin affects y velocity
      ball.vel.y += spinTransfer;
    } else {
      // Top/bottom cushion: spin affects x velocity
      ball.vel.x += spinTransfer;
    }
    ball.angVel = { ...ball.angVel, z: ball.angVel.z * 0.6 };
  }

  // Clamp position to within table
  switch (cushionId) {
    case 0: ball.pos.x = Math.max(R, ball.pos.x); break;
    case 1: ball.pos.x = Math.min(2.24 - R, ball.pos.x); break;
    case 2: ball.pos.y = Math.max(R, ball.pos.y); break;
    case 3: ball.pos.y = Math.min(1.12 - R, ball.pos.y); break;
  }

  ball.motionState = 'sliding';
}

/**
 * Resolve a ball entering a pocket.
 */
export function resolveBallPocket(state: SimState, event: SimEvent): void {
  const ball = state.balls.find(b => b.id === event.ballIds[0])!;
  ball.pocketed = true;
  ball.vel = { x: 0, y: 0 };
  ball.angVel = { x: 0, y: 0, z: 0 };
  ball.motionState = 'stationary';
}

/**
 * Resolve a state transition event.
 */
export function resolveStateTransition(state: SimState, event: SimEvent): void {
  const ball = state.balls.find(b => b.id === event.ballIds[0])!;

  switch (event.type) {
    case 'sliding-rolling': {
      const speed = mag(ball.vel);
      if (speed > 0.001) {
        ball.motionState = 'rolling';
        // Synchronize angular velocity for rolling
        ball.angVel = {
          x: ball.vel.y / R,
          y: -ball.vel.x / R,
          z: ball.angVel.z,
        };
      } else {
        ball.motionState = Math.abs(ball.angVel.z) > 0.01 ? 'spinning' : 'stationary';
        ball.vel = { x: 0, y: 0 };
      }
      break;
    }
    case 'rolling-stationary': {
      ball.vel = { x: 0, y: 0 };
      if (Math.abs(ball.angVel.z) > 0.01) {
        ball.motionState = 'spinning';
        ball.angVel = { x: 0, y: 0, z: ball.angVel.z };
      } else {
        ball.motionState = 'stationary';
        ball.angVel = { x: 0, y: 0, z: 0 };
      }
      break;
    }
    case 'spinning-stationary': {
      ball.motionState = 'stationary';
      ball.angVel = { x: 0, y: 0, z: 0 };
      break;
    }
  }
}

/**
 * Resolve any event on the simulation state.
 */
export function resolveEvent(state: SimState, event: SimEvent): void {
  switch (event.type) {
    case 'ball-ball':
      resolveBallBall(state, event);
      break;
    case 'ball-cushion':
      resolveBallCushion(state, event);
      break;
    case 'ball-pocket':
      resolveBallPocket(state, event);
      break;
    case 'sliding-rolling':
    case 'rolling-stationary':
    case 'spinning-stationary':
      resolveStateTransition(state, event);
      break;
  }
}
